// Synthetic ground truth defined before rendering, independent of OCR output.
// No human/clinical adjudication. Run from backend using tsx.
import { chromium } from '../../frontend/node_modules/playwright-core';
import { recognizePrescription } from '../services/ocrWorker';
import { rankMedicineMatch, normalizePrescriptionText, downgradeAmbiguousMatches } from '../services/prescriptionMatcher';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';

const fixtures: [string, string[], string[]][] = [
  ['Dolo 650 mg tablet',['Dolo 650'],['Dolo 650']],
  ['Dolo 500 mg tablet',['Dolo 650'],[]],
  ['Dolo 650 mg syrup',['Dolo 650'],[]],
  ['Dolo 650 mcg tablet',['Dolo 650'],[]],
  ['Dolo 650 mg tablet 1-0-1',['Dolo 650'],[]],
  ['Dolo 650 mg tablet SR',['Dolo 650'],[]],
  ['Dolo 650 mg + Crocin 500 mg tablet',['Dolo 650','Crocin Advance'],[]],
  ['Thyronorm 50 mcg tablet',['Thyronorm 50'],['Thyronorm 50']],
  ['Thyronorm 100 mcg tablet',['Thyronorm 100'],['Thyronorm 100']],
  ['Combiflam tablet',['Combiflam'],[]],
  ['Augmentin 625 tablet',['Augmentin 625'],[]],
  ['Azithral 500 mg tablet',['Azithral 500'],['Azithral 500']],
  ['Dolo 650 tablet\nAzithral 500 tablet',['Dolo 650','Azithral 500'],['Dolo 650','Azithral 500']],
  ['Paracetamol 650 mg tablet',['Dolo 650'],[]],
  ['Review next week',[],[]],
  ['',[],[]],
];
async function run() {
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'curelink-labels-'));
  process.env.DATABASE_PATH=path.join(dir,'labels.db');
  const {default:db}=await import('../db/setup');
  const catalogue=db.prepare('SELECT name,generic_name FROM medicines').all() as {name:string,generic_name:string}[];
  db.close();
  const browser=await chromium.launch({channel:'chrome'});
  try {
    const page=await browser.newPage();
    let detected=0, unexpectedExact=0, rejected=0, extra=0;
    for(const [index,[source,expected,allowedExact]] of fixtures.entries()) {
      const png=await page.evaluate(({source,index})=>{
        const c=document.createElement('canvas');
        c.width=1200;c.height=200;
        const ctx=c.getContext('2d')!;
        ctx.fillStyle='white';ctx.fillRect(0,0,c.width,c.height);
        ctx.fillStyle=index%4===2?'#777':'#111';
        ctx.font=['42px Arial','36px Georgia','34px Courier New'][index%3];
        if(index%4===1)ctx.rotate(0.012);
        source.split('\n').forEach((line,i)=>ctx.fillText(line,25,64+i*65));
        return c.toDataURL().split(',')[1];
      },{source,index});
      let text='';
      try { text=await recognizePrescription(Buffer.from(png,'base64'),false); }
      catch(error) { if(source)throw error; rejected++; }
      const matches=catalogue.flatMap(m=>{
        const match=rankMedicineMatch(m,normalizePrescriptionText(text),new Set());
        return match?[{name:m.name,matchedLine:match.matchedLine,matchStatus:match.status,matchConfidence:match.confidence}]:[];
      });
      downgradeAmbiguousMatches(matches);
      const names=matches.map(m=>m.name);
      if(expected.every(name=>names.includes(name)))detected++;
      else console.log('Missing expected candidate(s) in fixture',index+1);
      extra+=names.filter(name=>!expected.includes(name)).length;
      unexpectedExact+=matches.filter(m=>m.matchStatus==='exact'&&!allowedExact.includes(m.name)).length;
      if(!expected.length)assert.equal(names.length,0);
    }
    console.log({fixtures:fixtures.length,detected,extra,unexpectedExact,rejected});
    assert.equal(unexpectedExact,0);
  } finally { await browser.close(); }
}
void run();
