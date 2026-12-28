import 'dotenv/config';
import Database from 'better-sqlite3';
import fs from 'fs';
import path from 'path';

const sourcePath = process.env.DATABASE_PATH
  ? path.resolve(process.env.DATABASE_PATH)
  : path.resolve(__dirname, '..', 'db', 'pharmacy.db');
const targetPath = process.argv[2]
  ? path.resolve(process.argv[2])
  : path.resolve(
      path.dirname(sourcePath),
      `pharmacy-backup-${new Date().toISOString().replace(/[:.]/g, '-')}.db`
    );

async function backup() {
  fs.mkdirSync(path.dirname(targetPath), { recursive: true });
  const source = new Database(sourcePath, { readonly: true });
  try {
    source.prepare('SELECT id, name FROM medicines LIMIT 1').get();
    fs.closeSync(fs.openSync(targetPath, 'wx'));
    await source.backup(targetPath);
    const check = new Database(targetPath, { readonly: true });
    try {
      if (check.pragma('integrity_check', { simple: true }) !== 'ok' ||
          check.prepare('PRAGMA foreign_key_check').get()) throw new Error('Invalid backup');
    } finally { check.close(); }
    console.log('Backup verified', targetPath);
  } finally { source.close(); }
}
void backup().catch(error => { console.error(error); process.exitCode = 1; });
