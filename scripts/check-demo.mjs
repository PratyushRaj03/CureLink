import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';

const catalogue=JSON.parse(readFileSync('demo-api/catalogue.json','utf8'));
assert.equal(catalogue.demo,true);
assert.deepEqual([catalogue.medicines.length,catalogue.pharmacies.length,catalogue.offers.length],[12,18,33]);
for (const m of catalogue.medicines) {
  const prices=catalogue.offers.filter(o=>o.medicine_id===m.id).map(o=>o.price);
  assert.equal(m.lowest_price,prices.length?Math.min(...prices):null);
}
for (const offer of catalogue.offers) {
  assert.equal(offer.source_type,'demo');
  assert.ok(catalogue.pharmacies.some(p=>p.id===offer.pharmacy_id && p.source_type==='demo'));
}
const dir='frontend/dist/assets/';
const bundle=readdirSync(dir).filter(f=>f.endsWith('.js')).map(f=>readFileSync(dir+f,'utf8')).join('');
assert.ok(bundle.includes('https://curelink-data-pratyushraj03.vercel.app'));
assert.doesNotMatch(bundle,/onrender\.com|localhost:4000|127\.0\.0\.1:4000/);
console.log('Demo fixture and API pin verified');
