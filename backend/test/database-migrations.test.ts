import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

test('versioned migrations are idempotent and normalize existing medicines', async (t) => {
  const tempDirectory = fs.mkdtempSync(path.join(os.tmpdir(), 'curelink-migrations-'));
  process.env.DATABASE_PATH = path.join(tempDirectory, 'pharmacy.db');

  const { default: db, setupDB } = await import('../db/setup');
  t.after(() => {
    db.close();
    fs.rmSync(tempDirectory, { recursive: true, force: true });
  });

  setupDB();
  setupDB();

  const version = db.prepare('PRAGMA user_version').get() as { user_version: number };
  assert.equal(version.user_version, 4);

  const applied = db.prepare(`
    SELECT version FROM schema_migrations ORDER BY version
  `).all() as { version: number }[];
  assert.deepEqual(applied.map((row) => row.version), [1, 2, 3, 4]);

  const normalized = db.prepare(`
    SELECT normalized_identifier, strength, formulation, identity_key
    FROM medicines
    WHERE name = 'Dolo 650'
  `).get() as {
    normalized_identifier: string;
    strength: string;
    formulation: string;
    identity_key: string;
  };

  assert.equal(normalized.normalized_identifier, 'dolo650');
  assert.equal(normalized.strength, '650mg');
  assert.equal(normalized.formulation, 'tablet');
  assert.match(normalized.identity_key, /^paracetamol/);
});
