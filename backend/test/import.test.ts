import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';

test('CSV imports are idempotent and rollback failed rows', async (t) => {
  const tempDirectory = fs.mkdtempSync(path.join(os.tmpdir(), 'curelink-import-'));
  process.env.DATABASE_PATH = path.join(tempDirectory, 'pharmacy.db');

  const { default: db } = await import('../db/setup');
  const { importCSVMedicines } = await import('../db/importCSV');
  t.after(() => {
    db.close();
    fs.rmSync(tempDirectory, { recursive: true, force: true });
  });

  const csvPath = path.join(tempDirectory, 'medicines.csv');
  fs.writeFileSync(csvPath, [
    'id,name,price,Is_discontinued,manufacturer_name,type,pack_size_label,short_composition1,short_composition2,salt_composition,medicine_desc,side_effects,drug_interactions',
    '1,Dolo 650 Tablet,30,FALSE,Fixture Lab,allopathy,strip of 10 tablets,Paracetamol (650mg),,Paracetamol (650mg),Fixture description,Fixture side effect,',
  ].join('\n'));

  const first = importCSVMedicines({
    database: db,
    csvPath,
    failOnInvalidRows: true,
  });
  assert.equal(first.status, 'completed');
  assert.equal(first.rowsUpdated, 1);

  const second = importCSVMedicines({
    database: db,
    csvPath,
    failOnInvalidRows: true,
  });
  assert.equal(second.status, 'already-completed');

  const updated = db.prepare(`
    SELECT description, strength, formulation, package_quantity, package_unit
    FROM medicines WHERE name = 'Dolo 650'
  `).get() as {
    description: string;
    strength: string;
    formulation: string;
    package_quantity: number;
    package_unit: string;
  };
  assert.equal(updated.description, 'Fixture description');
  assert.equal(updated.strength, '650mg');
  assert.equal(updated.formulation, 'tablet');
  assert.equal(updated.package_quantity, 10);
  assert.equal(updated.package_unit, 'tablet');

  (await import('../db/setup')).setupDB();
  assert.equal(db.prepare("SELECT package_quantity FROM medicines WHERE name='Dolo 650'").pluck().get(),10);

  db.prepare("INSERT INTO medicines(name,generic_name) VALUES ('Dolo 650','Paracetamol 650mg')").run();
  const ambiguous = path.join(tempDirectory,'ambiguous.csv');
  fs.writeFileSync(ambiguous, fs.readFileSync(csvPath,'utf8').replace('Fixture description','Ambiguous'));
  assert.equal(importCSVMedicines({ database:db, csvPath:ambiguous }).rowsUpdated,0);
  db.prepare("UPDATE medicines SET name='Other' WHERE name='Dolo 650' AND description IS NULL").run();

  const failedCsvPath = path.join(tempDirectory, 'failed.csv');
  fs.writeFileSync(failedCsvPath, [
    'id,name,price,Is_discontinued,manufacturer_name,type,pack_size_label,short_composition1,short_composition2,salt_composition,medicine_desc,side_effects,drug_interactions',
    '2,Dolo 650 Tablet,30,FALSE,Fixture Lab,allopathy,strip of 12 tablets,Paracetamol (650mg),,Paracetamol (650mg),Rollback me,Fixture side effect,',
    'bad,row',
  ].join('\n'));

  assert.throws(() =>
    importCSVMedicines({
      database: db,
      csvPath: failedCsvPath,
      failOnInvalidRows: true,
    })
  );

  const afterFailure = db.prepare(`
    SELECT description FROM medicines WHERE name = 'Dolo 650'
  `).get() as { description: string };
  assert.equal(afterFailure.description, 'Fixture description');

  const failedRun = db.prepare(`
    SELECT status FROM csv_import_runs
    WHERE content_hash = ?
  `).get(crypto.createHash('sha256')
    .update(fs.readFileSync(failedCsvPath, 'utf-8'))
    .digest('hex')) as { status: string };
  assert.equal(failedRun.status, 'failed');
});
