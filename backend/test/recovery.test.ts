import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import Database from 'better-sqlite3';
import { recognizePrescription, capacity } from '../services/ocrWorker';

test('v1 upgrade, offline backup, corruption recovery and future version refusal', t => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'curelink-recovery-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const file = path.join(dir,'data.db');
  const backup = path.join(dir,'backup.db');
  const run = (...args: string[]) => spawnSync(process.execPath, ['--import','tsx', ...args], {
    env: { ...process.env, DATABASE_PATH: file }, encoding: 'utf8',
  }).status;
  let db = new Database(file);
  db.exec("CREATE TABLE medicines(id INTEGER PRIMARY KEY,name TEXT,generic_name TEXT,manufacturer TEXT,category TEXT); INSERT INTO medicines VALUES(777,'Fixture','sample',NULL,NULL); PRAGMA user_version=1");
  db.close();
  assert.equal(run('db/setup.ts'),0);
  assert.equal(run('scripts/backup-db.ts',backup),0);
  assert.notEqual(run('scripts/backup-db.ts',backup),0);
  fs.writeFileSync(file,'corrupt database');
  assert.notEqual(run('db/setup.ts'),0);
  assert.equal(fs.readFileSync(file,'utf8'),'corrupt database');
  assert.equal(run('scripts/restore-db.ts',backup),0);
  db = new Database(file);
  assert.equal(db.prepare('SELECT name FROM medicines WHERE id=777').pluck().get(),'Fixture');
  assert.equal(db.pragma('user_version',{simple:true}),4);
  db.pragma('user_version=99');
  db.close();
  assert.notEqual(run('db/setup.ts'),0);
  db = new Database(file);
  assert.equal(db.pragma('user_version',{simple:true}),99);
  db.close();
});

test('worker cap, hard deadline and recovery after timeout', async () => {
  const jobs = Array.from({length:capacity}, () => recognizePrescription(Buffer.alloc(1), true, 30));
  await assert.rejects(recognizePrescription(Buffer.alloc(1),true), /Capacity/);
  for (const result of await Promise.allSettled(jobs)) assert.equal(result.status,'rejected');
  await assert.rejects(recognizePrescription(Buffer.from('bad pdf'),true,2000), /Extraction failed/);
});

test('partial v2 and v3 upgrades repair missing columns and rollback incompatible tables', t => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'curelink-upgrade-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  for (const version of [2,3,4]) {
    const file = path.join(dir, version+'.db');
    let db = new Database(file);
    db.exec(`CREATE TABLE medicines(id INTEGER PRIMARY KEY,name TEXT,strength TEXT);
      INSERT INTO medicines VALUES(9,'Keep','0.25mg');
      PRAGMA user_version=${version};
      CREATE TABLE schema_migrations(version INTEGER PRIMARY KEY,description TEXT);
      INSERT INTO schema_migrations VALUES(${version},'partial')`);
    if (version===4) db.exec('CREATE TABLE inventory(unrelated TEXT)');
    db.close();
    const result = spawnSync(process.execPath,['--import','tsx','db/setup.ts'],{
      env:{...process.env,DATABASE_PATH:file},
    });
    db = new Database(file);
    assert.equal(result.status===0,version!==4);
    assert.equal(db.prepare('SELECT strength FROM medicines WHERE id=9').pluck().get(),'0.25mg');
    assert.equal(db.prepare("SELECT count(*) FROM pragma_table_info('medicines') WHERE name='formulation'").pluck().get(),version===4?0:1);
    db.close();
  }
});
