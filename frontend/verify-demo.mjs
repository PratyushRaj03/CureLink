import {chromium} from 'playwright-core';
import {mkdirSync} from 'node:fs';
import assert from 'node:assert/strict';

const site='https://curelink-pratyushraj03.vercel.app';
const data='https://curelink-data-pratyushraj03.vercel.app';
const destination=process.env.SHOTS || '../release-artifacts/current';
mkdirSync(destination,{recursive:true});
const browser=await chromium.launch({channel:'chrome'});
try {
  for(const width of [1366,390]) {
    const page=await browser.newPage({viewport:{width,height:844},permissions:[]});
    const requests=[],errors=[];
    page.setDefaultTimeout(14000);
    page.on('pageerror',err=>errors.push(err.message));
    page.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text().slice(0,180))});
    page.on('request',r=>requests.push(r.url()));
    const home=await page.goto(site,{waitUntil:'domcontentloaded'});
    assert.equal(home.status(),200);
    assert.ok(home.headers()['content-security-policy'].includes(data));
    assert.equal(home.headers()['x-content-type-options'],'nosniff');
    assert.match(await page.title(),/CureLink/);
    async function shot(view){
      await page.evaluate(()=>document.fonts.ready);
      await page.waitForTimeout(1100);
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth),0,view);
      await page.screenshot({animations:'disabled',path:destination+'/'+width+'-'+view+'.png'});
    }
    await shot('home');
    await page.locator('.nav-cta').click();
    await page.getByText('18 pharmacies nearby',{exact:true}).waitFor();
    await page.locator('.map-sidebar-item').first().click();
    await page.locator('.map-sidebar-item.active').waitFor({state:'attached'});
    assert.ok(await page.locator('.leaflet-marker-icon').count()>=18);
    const input=page.getByLabel('Search medicines');
    await input.fill('Dolo');
    await page.getByText('Dolo 650',{exact:true}).first().waitFor();
    await page.locator('.medicine-card-main').first().click();
    await page.getByText('3 pharmacies nearby',{exact:true}).waitFor();
    await page.locator('.medicine-card button').first().click();
    await page.locator('.comparison-price').first().waitFor();
    assert.deepEqual(await page.locator('.comparison-price').allTextContents(),['₹23','₹27','₹31']);
    await page.getByText('Simulated prices',{exact:true}).waitFor();
    assert.equal(await page.locator('.comparison-pharmacy-info strong').evaluateAll(
      nodes=>nodes.filter(n=>n.scrollWidth>n.clientWidth).length),0);
    await input.evaluate(e=>window.scrollTo({top:e.getBoundingClientRect().top+scrollY-110,behavior:'instant'}));
    await shot('comparison');
    await input.fill('Brufen');
    await page.getByText('No verified stock',{exact:true}).waitFor();
    await input.fill('ZZZZZZ');
    await page.getByText('No matching medicines',{exact:true}).waitFor();
    await page.locator('.tab').last().click();
    assert.ok(await page.locator('#fileUpload').isDisabled());
    await page.getByText('Uploads disabled in this demo.',{exact:true}).waitFor();
    await page.locator('.tab').first().evaluate(e=>window.scrollTo({top:e.getBoundingClientRect().top+scrollY-110,behavior:'instant'}));
    await shot('upload');
    const urls=requests.filter(url=>url.startsWith('http')).map(url=>new URL(url));
    assert.ok(urls.some(u=>u.origin===data));
    for(const u of urls){
      if(u.origin===data) assert.equal(u.href,data+'/catalogue.json');
      else assert.ok(u.origin===site || ['fonts.googleapis.com','fonts.gstatic.com','a.basemaps.cartocdn.com','b.basemaps.cartocdn.com','c.basemaps.cartocdn.com'].includes(u.hostname),u.hostname);
      assert.ok(!u.pathname.includes('prescriptions'));
    }
    console.log(width,'requests',urls.length,'catalogue',urls.filter(u=>u.origin===data).length,'errors',errors.slice(0,3));
    assert.equal(errors.length,0);
    await page.close();
  }
}finally{await browser.close()}
