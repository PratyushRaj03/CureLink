// Run from frontend. Serve both source revisions in memory against an isolated API.
import { chromium } from 'playwright-core';
import { createServer } from 'vite';
import { spawn, execFileSync } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import assert from 'node:assert/strict';

const baseline = '500dd6e0f650ef775f02f670cde010a842401ded';
const temp = mkdtempSync(path.join(os.tmpdir(), 'curelink-e2e-'));
const api = 'http://127.0.0.1:43821';
const start = performance.now();
const child = spawn(process.execPath, ['--import','tsx','server.ts'], {
  cwd: '../backend', stdio: ['ignore','pipe','inherit'],
  env: { ...process.env, DATABASE_PATH: path.join(temp,'qa.db'), PORT:'43821',
    OCR_MAX_CONCURRENT:'2', CORS_ALLOWED_ORIGINS:'http://127.0.0.1:43822,http://127.0.0.1:43823' }
});
let browser;
const servers = [];
try {
  await new Promise((resolve,reject) => {
    child.stdout.on('data', chunk => {
      console.log(String(chunk));
      if (String(chunk).includes('server running')) resolve();
    });
    child.on('exit', () => reject(Error('API startup failed')));
  });
  console.log('cold start with CSV ms', performance.now()-start, temp);
  for (const [url, status] of [
    ['/medicines/search?q=x&q=y',400], ['/medicines/search?q=d&limit=101',400],
    ['/medicines/-1/price-comparison',400], ['/pharmacies/nearby?lat=91&lng=0',400],
    ['/medicines/1/price-comparison?lat=1',400],
  ]) assert.equal((await fetch(api+'/api'+url)).status,status);
  assert.equal((await fetch(api+'/api/medicines/search?q=x',{headers:{origin:'https://invalid.example'}})).status,403);
  const upload = async (buffer, type='image/png', name='test.png') => {
    const form = new FormData();
    form.append('prescription', new Blob([buffer],{type}),name);
    return fetch(api+'/api/prescriptions/upload',{method:'POST',body:form});
  };
  assert.equal((await upload('bad signature')).status,400);
  assert.equal((await upload(Buffer.alloc(12*1024*1024+1))).status,413);
  assert.equal((await upload('%PDF-1.7','image/png')).status,400);
  const malformed = await fetch(api+'/api/prescriptions/upload',{method:'POST',headers:{'content-type':'multipart/form-data'},body:'bad'});
  assert.equal(malformed.status,400);
  console.log('10 HTTP negative checks passed');
  browser = await chromium.launch({channel:'chrome', headless:true});
  const fixture = await browser.newPage();
  await fixture.setContent('<p>Dolo 650 mg tablet</p>');
  const pdf = await upload(await fixture.pdf(),'application/pdf','sample.pdf');
  assert.equal(pdf.status,200);
  assert.ok((await pdf.json()).matchedMedicines.some(m => m.name === 'Dolo 650' && m.requiresConfirmation));
  const pdfBytes = await fixture.pdf();
  const burstStart = performance.now();
  const burst = await Promise.all(Array.from({length:3}, () => upload(pdfBytes,'application/pdf','sample.pdf')));
  const statuses = burst.map(response=>response.status).sort();
  console.log('PDF burst',statuses,'ms',performance.now()-burstStart);
  assert.deepEqual(statuses,[200,200,429]);
  await fixture.close();
  console.log('PDF extraction passed');
  const shots = new Map();
  for (const original of [true,false]) {
    const port = original ? 43822 : 43823;
    const server = await createServer({
      server:{host:'127.0.0.1',port,strictPort:true,hmr:false},
      define:{'import.meta.env.VITE_API_BASE_URL':JSON.stringify(api)},
      plugins: original ? [{
        name:'original', enforce:'pre',
        load(id) {
          const file = path.relative(process.cwd(),id).replaceAll('\\','/');
          if (/^src\/.*\.tsx?$/.test(file)) return execFileSync('git',['show',baseline+':frontend/'+file],{encoding:'utf8'});
        }
      }] : []
    });
    servers.push(server);
    await server.listen();
    for (const width of [1366,390]) {
      const page = await browser.newPage({viewport:{width,height:844}});
      page.setDefaultTimeout(8000);
      page.on('pageerror',e=>console.log('page error',e.message));
      await page.route('**/*', route => route.request().url().startsWith('http://127.0.0.1:') ? route.continue() : route.abort());
      await page.addInitScript(() => {
        navigator.geolocation.getCurrentPosition = (_,fail) => setTimeout(()=>fail({message:'Denied',code:1}),10);
        navigator.geolocation.watchPosition = () => 1;
      });
      await page.goto('http://127.0.0.1:'+port);
      const capture = async label => {
        await page.waitForTimeout(700);
        if (label !== 'home') {
          await page.locator('.tab').first().evaluate(el=>window.scrollTo({top:Math.round(el.getBoundingClientRect().top+scrollY)-100,behavior:'instant'}));
          await page.waitForTimeout(350);
        }
        const key = width+'-'+label;
        const boxes = await page.locator('.nav-cta,.tab,.search-input,.upload-zone,.map-section').evaluateAll(els=>els.map(el=>{
          const {x,y,width,height}=el.getBoundingClientRect();
          return [x,el.matches('.nav-cta')?y:y+scrollY,width,height].map(Math.round);
        }));
        if (original) shots.set(key+'-boxes',JSON.stringify(boxes));
        else console.log(key,'layout equal',shots.get(key+'-boxes')===JSON.stringify(boxes),JSON.stringify(boxes),shots.get(key+'-boxes'));
        const bytes = await page.screenshot({animations:'disabled',path:path.join(temp,key+(original?'-base':'-new')+'.png')});
        if (original) shots.set(key,bytes);
        else console.log(key,'identical PNG',bytes.equals(shots.get(key)), 'overflow px',
          await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth));
      };
      await page.locator('.nav-cta').waitFor({state:'attached'});
      await capture('home');
      await page.locator('.nav-cta').evaluate(el=>el.click());
      await page.locator('.search-input').waitFor();
      await capture('search');
      await page.locator('.tab').last().click();
      await capture('upload');
      if (!original) {
        await page.locator('.tab').first().click();
        await page.evaluate(()=>{
          navigator.geolocation.getCurrentPosition = success => setTimeout(()=>success({coords:{latitude:1,longitude:2}}),400);
        });
        await page.getByText('Refresh location',{exact:true}).click();
        await page.getByText('Use Delhi',{exact:true}).click();
        await page.waitForTimeout(550);
        await page.getByText('Using Delhi fallback location',{exact:true}).waitFor();
        const input = page.locator('.search-input');
        await page.route('**/search?q=Dolo&*',async route=>{
          await new Promise(r=>setTimeout(r,900));
          await route.continue().catch(()=>{});
        });
        await input.fill('Dolo');
        await page.waitForTimeout(500);
        await input.fill('Crocin');
        await page.locator('.medicine-card h3').first().waitFor();
        await page.waitForTimeout(700);
        assert.match(await page.locator('.medicine-card h3').first().innerText(),/Crocin/i);
        await input.fill('');
        await page.locator('.medicine-card').first().waitFor({state:'detached'});
        await page.locator('.tab').last().click();
        const png = await page.evaluate(()=>{
          const canvas=document.createElement('canvas');
          canvas.width=900; canvas.height=140;
          const c=canvas.getContext('2d');
          c.fillStyle='white'; c.fillRect(0,0,900,140);
          c.fillStyle='black'; c.font='54px Arial'; c.fillText('Dolo 650 mg tablet',50,90);
          return canvas.toDataURL().split(',')[1];
        });
        const started=performance.now();
        await page.locator('#fileUpload').setInputFiles({name:'test.png',mimeType:'image/png',buffer:Buffer.from(png,'base64')});
        const confirm=page.getByText('Confirm match',{exact:true}).first();
        await confirm.waitFor({timeout:30000});
        console.log(width,'PNG OCR to confirmation ms',performance.now()-started);
        const compare=page.locator('.prescription-med-item').first().getByText('Compare',{exact:true});
        assert.ok(await compare.isDisabled());
        await confirm.click();
        await compare.click();
        await page.locator('.comparison-panel-frame').waitFor();
        await page.getByText('Confirmed',{exact:true}).first().click();
        assert.ok(await compare.isDisabled());
        await page.getByText('Confirm match',{exact:true}).first().click();
        await page.locator('.find-btn').first().click();
        await page.locator('.medicine-card h3').first().waitFor();
        assert.equal(await input.inputValue(),'Dolo 650');
        console.log(width,'search race, clear, OCR, confirm and revoke passed');
      }
      await page.close();
    }
  }
} finally {
  child.kill();
  await browser?.close();
  for (const server of servers) await server.close();
}
