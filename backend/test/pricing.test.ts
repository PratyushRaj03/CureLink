import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import express from 'express';

test('price comparison uses equivalent identities and excludes stale offers', async (t) => {
  const tempDirectory = fs.mkdtempSync(path.join(os.tmpdir(), 'curelink-pricing-'));
  process.env.DATABASE_PATH = path.join(tempDirectory, 'pharmacy.db');
  process.env.PRICE_OFFER_MAX_AGE_MS = '86400000';

  const { default: db } = await import('../db/setup');
  const { default: apiRoutes } = await import('../routes/api');
  t.after(() => {
    db.close();
    fs.rmSync(tempDirectory, { recursive: true, force: true });
  });

  const insertMedicine = db.prepare(`
    INSERT INTO medicines (
      name, generic_name, manufacturer, category, identity_key,
      strength, formulation, package_quantity, package_unit
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const medA = insertMedicine.run(
    'Fixture A', 'Fixture 100mg', 'Fixture Lab', 'Test',
    'fixture|100mg|tablet|unknown', '100mg', 'tablet', null, null
  ).lastInsertRowid;
  const medB = insertMedicine.run(
    'Fixture B', 'Fixture 100mg', 'Fixture Lab', 'Test',
    'fixture|100mg|tablet|unknown', '100mg', 'tablet', null, null
  ).lastInsertRowid;
  const staleMed = insertMedicine.run(
    'Fixture Stale', 'Fixture 100mg', 'Fixture Lab', 'Test',
    'fixture|100mg|tablet|unknown', '100mg', 'tablet', null, null
  ).lastInsertRowid;
  const demoMed = insertMedicine.run(
    'Fixture Demo', 'Fixture 100mg', 'Fixture Lab', 'Test',
    'fixture|100mg|tablet|unknown', '100mg', 'tablet', null, null
  ).lastInsertRowid;

  const pharmacyId = (db.prepare('SELECT id FROM pharmacies LIMIT 1').get() as {
    id: number;
  }).id;
  const insertOffer = db.prepare(`
    INSERT INTO inventory (
      pharmacy_id, medicine_id, price, in_stock, availability_state,
      source_type, verification_state, verified_at, price_verified_at
    ) VALUES (?, ?, ?, 1, 'available', ?, 'verified', CURRENT_TIMESTAMP, ?)
  `);
  const now = new Date().toISOString();
  const stale = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString();
  insertOffer.run(pharmacyId, medA, 50, 'verified', now);
  insertOffer.run(pharmacyId, medB, 40, 'verified', now);
  insertOffer.run(pharmacyId, staleMed, 10, 'verified', stale);
  db.prepare(`
    INSERT INTO inventory (
      pharmacy_id, medicine_id, price, in_stock, availability_state,
      source_type, verification_state, verified_at, price_verified_at
    ) VALUES (?, ?, 60, 1, 'available', 'demo', 'simulated', NULL, NULL)
  `).run(pharmacyId, demoMed);

  db.exec(`UPDATE medicines SET verification_state='verified', package_quantity=10, package_unit='tablet'
    WHERE manufacturer='Fixture Lab';
    INSERT INTO reviewed_products SELECT id,'fixture','oral','immediate','fixture reviewer'
    FROM medicines WHERE manufacturer='Fixture Lab'`);
  const app = express();
  app.use('/api', apiRoutes);
  const server = app.listen(0);
  await new Promise<void>((resolve) => server.once('listening', resolve));
  t.after(() => server.close());

  const address = server.address();
  if (!address || typeof address === 'string') throw new Error('Test server failed');
  const response = await fetch(
    `http://127.0.0.1:${address.port}/api/medicines/${medA}/price-comparison` +
      '?lat=28.6139&lng=77.2090'
  );
  assert.equal(response.ok, true);
  const payload = await response.json() as {
    localPrices: { price: number; unit_price: number; source_type: string }[];
  };
  assert.deepEqual(
    payload.localPrices.map((offer) => offer.price).sort((a, b) => a - b),
    [40, 50]
  );
  assert.ok(payload.localPrices.every((offer) =>
    offer.source_type === 'verified'
  ));
  assert.equal(payload.localPrices[0].unit_price, 4);
  db.prepare("UPDATE medicines SET strength='200mg' WHERE id=?").run(medB);
  const changed = await (await fetch(response.url)).json() as typeof payload;
  assert.deepEqual(changed.localPrices.map(row => row.price), [50]);
  db.prepare("UPDATE medicines SET strength='100mg', formulation='syrup' WHERE id=?").run(medB);
  const mismatch = await (await fetch(response.url)).json() as typeof payload;
  assert.deepEqual(mismatch.localPrices.map(row => row.price), [50]);
  db.prepare("UPDATE medicines SET formulation='tablet', generic_name='Another 100mg' WHERE id=?").run(medB);
  const ingredient = await (await fetch(response.url)).json() as typeof payload;
  assert.deepEqual(ingredient.localPrices.map(row => row.price), [50]);
  db.prepare("UPDATE inventory SET source_timestamp='2099-01-01' WHERE medicine_id=?").run(medA);
  assert.deepEqual(((await (await fetch(response.url)).json()) as typeof payload).localPrices, []);
});
