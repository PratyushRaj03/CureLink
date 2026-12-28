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

test('process loss during replacement blocks seeding and permits offline recovery', t => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(),'curelink-interrupt-'));
  t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
  const file = path.join(dir,'target.db');
  const backup = path.join(dir,'snapshot.db');
  const hook = path.join(dir,'interrupt.cjs');
  fs.writeFileSync(hook, "const fs=require('node:fs'),rename=fs.renameSync;fs.renameSync=(a,b)=>{rename(a,b);if(b.endsWith('previous.db'))process.exit(77)}");
  const run = (mode:string, ...args:string[]) => spawnSync(process.execPath,['--import','tsx',...args],{
    env:{...process.env,DATABASE_PATH:file,NODE_ENV:mode},
  }).status;
  assert.equal(run('development','db/setup.ts'),0);
  const db = new Database(file);
  assert.equal(db.prepare('SELECT count(*) FROM reviewed_products').pluck().get(),0);
  db.prepare("UPDATE medicines SET name='Sentinel' WHERE id=1").run();
  db.close();
  assert.equal(run('test','scripts/backup-db.ts',backup),0);
  assert.equal(run('test','--require',hook,'scripts/restore-db.ts',backup),77);
  assert.notEqual(run('production','db/setup.ts'),0);
  assert.equal(fs.existsSync(file),false);
  const stage=fs.readFileSync(file+'.restoring','utf8');
  assert.ok(fs.existsSync(path.join(stage,'previous.db')));
  fs.renameSync(file+'.restoring',path.join(stage,'interruption-record'));
  assert.equal(run('test','scripts/restore-db.ts',backup),0);
  for (const mode of ['test','production']) {
    assert.equal(run(mode,'db/setup.ts'),0);
    const check = new Database(file,{readonly:true});
    assert.equal(check.prepare('SELECT name FROM medicines WHERE id=1').pluck().get(),'Sentinel');
    assert.equal(check.pragma('integrity_check',{simple:true}),'ok');
    check.close();
  }
});
