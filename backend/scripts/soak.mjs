// Local staging only. Run from backend with Chrome and frontend dependencies installed.
import {chromium} from '../../frontend/node_modules/playwright-core/index.mjs';
import {fork, spawn} from 'node:child_process';
import {mkdtempSync,readFileSync} from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {setTimeout as sleep} from 'node:timers/promises';
import assert from 'node:assert/strict';

const dir=mkdtempSync(path.join(os.tmpdir(),'curelink-load-'));
const browser=await chromium.launch({channel:'chrome'});
const page=await browser.newPage();
await page.setContent('<body style="font:44px Arial">Dolo 650 mg tablet</body>');
const buffer=await page.screenshot({clip:{x:0,y:0,width:650,height:100}});
await browser.close();
const env={...process.env,PORT:'43825',DATABASE_PATH:path.join(dir,'stage.db'),NODE_ENV:'production',CURELINK_SYNTHETIC_OCR:'1'};
const server=spawn(process.execPath,['--import','tsx','server.ts'],{env,stdio:['ignore','pipe','inherit']});
const api='http://127.0.0.1:43825/api';
const times=[], calls=[], counts={};
let mistakes=0;
const stats=a=>({count:a.length,p95:a.sort((x,y)=>x-y)[Math.floor(a.length*.95)],max:Math.max(...a)});
try {
  await new Promise((resolve,reject)=>{
    server.stdout.on('data',data=>{if(data.toString().includes('server running')) resolve()});
    server.once('exit',()=>reject(Error('server startup')));
  });
  assert.equal((await fetch(api+'/prescriptions/upload',{method:'POST'})).status,403);
  const start=performance.now();
  const live=()=>performance.now()-start<75000;
  async function search(){
    while(live()){
      const t=performance.now();
      const res=await fetch(api+'/medicines/search?q=Dolo',{headers:{'X-Forwarded-For':'192.0.2.1'}});
      const data=await res.json();
      if(res.ok) assert.ok(data.results.length);
      counts[res.status]=(counts[res.status]||0)+1;
      calls.push(performance.now()-t);
      await sleep(400);
    }
  }
  async function decode(slot){
    while(live()){
      const t=performance.now();
      const child=fork('services/extract.cjs',[],{serialization:'advanced',stdio:'ignore',
        env:{...env,SAMPLE_PATH:path.join(dir,slot+'.jsonl')},
        execArgv:['--max-old-space-size=256','--require','./scripts/sample-memory.cjs']});
      let ok=false;
      await new Promise(resolve=>{
        const timer=setTimeout(()=>child.kill(),25000);
        child.once('message',text=>{ok=/Dolo 650 mg tablet/i.test(text);child.kill()});
        child.once('close',()=>{clearTimeout(timer);resolve()});
        child.send({buffer,pdf:false});
      });
      if(!ok) mistakes++;
      times.push(performance.now()-t);
    }
  }
  await Promise.all([search(),decode(0),decode(1)]);
  const samples=[0,1].flatMap(i=>readFileSync(path.join(dir,i+'.jsonl'),'utf8').trim().split('\n').map(s=>JSON.parse(s)));
  const maxima=Object.fromEntries(Object.keys(samples[0]).map(k=>[k,Math.max(...samples.map(s=>s[k]))]));
  console.log({elapsed:performance.now()-start,counts,http:stats(calls),ocr:stats(times),mistakes,maxima,samples:samples.length});
  assert.ok(counts[429] && counts[200]>120 && !mistakes);
} finally { server.kill(); }
