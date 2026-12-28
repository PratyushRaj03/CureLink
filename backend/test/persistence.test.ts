import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

test('startup preserves existing medicines across repeated initialization', async (t) => {
  const tempDirectory = fs.mkdtempSync(path.join(os.tmpdir(), 'curelink-db-'));
  process.env.DATABASE_PATH = path.join(tempDirectory, 'pharmacy.db');

  const { default: db, setupDB } = await import('../db/setup');
  t.after(() => {
    db.close();
    fs.rmSync(tempDirectory, { recursive: true, force: true });
  });

  const insert = db.prepare(
    'INSERT INTO medicines (name, generic_name, manufacturer, category) VALUES (?, ?, ?, ?)'
  );
  insert.run('Persistence Fixture', 'Fixture 1mg', 'Fixture Lab', 'Test');

  setupDB();
  setupDB();

  const preserved = db.prepare(
    'SELECT name FROM medicines WHERE name = ?'
  ).get('Persistence Fixture') as { name: string } | undefined;
  assert.equal(preserved?.name, 'Persistence Fixture');

  const demoInventory = db.prepare(
    "SELECT source_type, availability_state FROM inventory LIMIT 1"
  ).get() as { source_type: string; availability_state: string };
  assert.equal(demoInventory.source_type, 'demo');
  assert.ok(['available', 'unavailable'].includes(demoInventory.availability_state));
});
