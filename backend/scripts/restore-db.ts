import 'dotenv/config';
import Database from 'better-sqlite3';
import fs from 'fs';
import path from 'path';

const backupPath = process.argv[2];
if (!backupPath) {
  throw new Error('Usage: npm run db:restore -- <backup-file>');
}

const sourcePath = path.resolve(backupPath);
const targetPath = process.env.DATABASE_PATH
  ? path.resolve(process.env.DATABASE_PATH)
  : path.resolve(__dirname, '..', 'db', 'pharmacy.db');

if (!fs.existsSync(sourcePath)) {
  throw new Error(`Backup file not found: ${sourcePath}`);
}

async function restore() {
  fs.mkdirSync(path.dirname(targetPath), { recursive: true });
  const stage = fs.mkdtempSync(targetPath + '.restore-');
  const candidate = path.join(stage, 'candidate.db');
  const source = new Database(sourcePath, { readonly: true });
  try { await source.backup(candidate); } finally { source.close(); }
  const check = new Database(candidate, { readonly: true });
  try {
    check.prepare('SELECT id,name,generic_name,manufacturer,category FROM medicines').get();
    check.prepare('SELECT id,name,lat,lng,address FROM pharmacies').get();
    check.prepare('SELECT pharmacy_id,medicine_id,price,in_stock FROM inventory').get();
    if (Number(check.pragma('user_version', { simple: true })) > 4 ||
        check.pragma('integrity_check', { simple: true }) !== 'ok' ||
        check.prepare('PRAGMA foreign_key_check').get()) throw new Error('Invalid backup');
  } finally { check.close(); }
  const previous = path.join(stage, 'previous.db');
  const marker = targetPath + '.restoring';
  fs.writeFileSync(marker, stage, { flag: 'wx' });
  const moved: string[] = [];
  try {
    for (const suffix of ['', '-wal', '-shm', '-journal']) {
      if (!fs.existsSync(targetPath + suffix)) continue;
      fs.renameSync(targetPath + suffix, previous + suffix);
      moved.push(suffix);
    }
    fs.renameSync(candidate, targetPath);
  } catch (error) {
    for (const suffix of moved.reverse()) fs.renameSync(previous + suffix, targetPath + suffix);
    fs.unlinkSync(marker);
    throw error;
  }
  fs.unlinkSync(marker);
  console.log('Restored. Previous files retained in', stage);
}
void restore().catch(error => { console.error(error); process.exitCode = 1; });
