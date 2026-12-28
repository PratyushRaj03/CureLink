import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import {
  buildMedicineIdentityKey,
  normalizeIdentifier,
  parseFormulation,
  parsePackage,
  parseStrength,
} from './normalize';

type ImportOptions = {
  csvPath?: string;
  databasePath?: string;
  database?: Database.Database;
  failOnInvalidRows?: boolean;
};

type ImportResult = {
  status: 'completed' | 'already-completed' | 'missing';
  rowsSeen: number;
  rowsUpdated: number;
};

const parseCSVRows = (raw: string) => {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;

  for (let index = 0; index < raw.length; index += 1) {
    const char = raw[index];
    const next = raw[index + 1];

    if (char === '"' && inQuotes && next === '"') {
      field += '"';
      index += 1;
    } else if (char === '"') {
      inQuotes = !inQuotes;
    } else if (char === ',' && !inQuotes) {
      row.push(field.trim());
      field = '';
    } else if ((char === '\n' || char === '\r') && !inQuotes) {
      if (char === '\r' && next === '\n') index += 1;
      row.push(field.trim());
      if (row.some((item) => item.length > 0)) rows.push(row);
      row = [];
      field = '';
    } else {
      field += char;
    }
  }

  if (inQuotes) throw new Error("Unclosed quoted CSV field");
  if (field.length > 0 || row.length > 0) {
    row.push(field.trim());
    if (row.some((item) => item.length > 0)) rows.push(row);
  }

  return rows;
};

const getColumnMap = (header: string[]) => {
  const map = new Map<string, number>();
  header.forEach((name, index) => map.set(name.trim().toLowerCase(), index));
  return map;
};

const getField = (fields: string[], map: Map<string, number>, name: string) => {
  const index = map.get(name);
  return index === undefined ? '' : fields[index] || '';
};

export function importCSVMedicines(options: ImportOptions = {}): ImportResult {
  const csvPath = options.csvPath
    ? path.resolve(options.csvPath)
    : path.resolve(__dirname, '..', '..', 'updated_indian_medicine_data.csv');

  if (!fs.existsSync(csvPath)) {
    return { status: 'missing', rowsSeen: 0, rowsUpdated: 0 };
  }

  const raw = fs.readFileSync(csvPath, 'utf-8');
  const contentHash = crypto.createHash('sha256').update(raw).digest('hex');
  const ownsDatabase = !options.database;
  const db = options.database || new Database(
    options.databasePath
      ? path.resolve(options.databasePath)
      : process.env.DATABASE_PATH
        ? path.resolve(process.env.DATABASE_PATH)
        : path.resolve(__dirname, 'pharmacy.db')
  );

  try {
    const previous = db.prepare(`
      SELECT status FROM csv_import_runs WHERE content_hash = ?
    `).get(contentHash) as { status: string } | undefined;

    if (previous?.status === 'completed') {
      return { status: 'already-completed', rowsSeen: 0, rowsUpdated: 0 };
    }

    const rows = parseCSVRows(raw);
    if (rows.length < 2) {
      throw new Error('CSV has no medicine rows.');
    }

    const header = getColumnMap(rows[0]);
    const required = [
      'name',
      'is_discontinued',
      'manufacturer_name',
      'pack_size_label',
      'short_composition1',
      'medicine_desc',
      'side_effects',
    ];
    const missingColumns = required.filter((column) => !header.has(column));
    if (missingColumns.length > 0) {
      throw new Error(`CSV missing required columns: ${missingColumns.join(', ')}`);
    }

    const existingMedicines = db.prepare(`
      SELECT id, name, normalized_identifier, generic_name
      FROM medicines
    `).all() as {
      id: number;
      name: string;
      normalized_identifier: string | null;
      generic_name: string | null;
    }[];
    const existingByIdentifier = new Map<string, typeof existingMedicines[number] | null>();
    for (const item of existingMedicines) {
      const key = normalizeIdentifier(item.name);
      existingByIdentifier.set(key, existingByIdentifier.has(key) ? null : item);
    }

    const updateMedicine = db.prepare(`
      UPDATE medicines
      SET side_effects = ?,
          description = ?,
          strength = ?,
          formulation = ?,
          package_quantity = ?,
          package_unit = ?,
          identity_key = ?,
          source_type = CASE WHEN source_type = 'unknown' THEN 'csv' ELSE source_type END
      WHERE id = ? AND verification_state <> 'verified'
    `);

    const insertRun = db.prepare(`
      INSERT INTO csv_import_runs (
        content_hash, status, rows_seen, rows_updated, started_at
      ) VALUES (?, 'running', 0, 0, CURRENT_TIMESTAMP)
      ON CONFLICT(content_hash) DO UPDATE SET
        status = 'running',
        error = NULL,
        started_at = CURRENT_TIMESTAMP,
        completed_at = NULL
    `);

    const completeRun = db.prepare(`
      UPDATE csv_import_runs
      SET status = 'completed',
          rows_seen = ?,
          rows_updated = ?,
          completed_at = CURRENT_TIMESTAMP
      WHERE content_hash = ?
    `);

    const failRun = db.prepare(`
      UPDATE csv_import_runs
      SET status = 'failed',
          error = ?,
          completed_at = CURRENT_TIMESTAMP
      WHERE content_hash = ?
    `);

    insertRun.run(contentHash);

    let rowsSeen = 0;
    let rowsUpdated = 0;

    try {
      const importTransaction = db.transaction(() => {
        for (let index = 1; index < rows.length; index += 1) {
          const fields = rows[index];
          rowsSeen += 1;
          if (fields.length !== rows[0].length) {
            if (options.failOnInvalidRows) {
              throw new Error(`Malformed CSV row ${index + 1}.`);
            }
            continue;
          }

          const csvName = getField(fields, header, 'name').trim();
          const discontinued = getField(fields, header, 'is_discontinued')
            .trim()
            .toUpperCase() === 'TRUE';
          if (!csvName || discontinued) continue;

          const identifier = normalizeIdentifier(csvName);
          const base = normalizeIdentifier(csvName.replace(/\s+(tablet|capsule|syrup|injection)s?$/i, ''));
          const existing = existingByIdentifier.get(existingByIdentifier.has(identifier) ? identifier : base);
          if (!existing) continue;

          const combined = `${csvName} ${getField(fields, header, 'short_composition1')}`;
          const strength = parseStrength(combined);
          if (getField(fields, header, 'short_composition2').trim()) continue;
          const ingredient = (existing.generic_name || '').split(/\d/)[0].trim();
          if (!ingredient || !normalizeIdentifier(getField(fields, header, 'short_composition1'))
              .startsWith(normalizeIdentifier(ingredient))) continue;
          const expected = parseStrength(existing.generic_name || '');
          if (expected && strength !== expected) continue;
          const formulation = parseFormulation(combined);
          if (formulation !== parseFormulation(existing.name + ' ' + existing.generic_name)) continue;
          const packageInfo = parsePackage(
            getField(fields, header, 'pack_size_label')
          );
          const identityKey = buildMedicineIdentityKey(
            existing.generic_name,
            strength,
            formulation,
            packageInfo.quantity,
            packageInfo.unit
          );
          const description = getField(fields, header, 'medicine_desc').slice(0, 400);
          const sideEffects = getField(fields, header, 'side_effects');

          const changed = updateMedicine.run(
            sideEffects,
            description,
            strength,
            formulation,
            packageInfo.quantity,
            packageInfo.unit,
            identityKey,
            existing.id
          );
          rowsUpdated += changed.changes;
        }

        completeRun.run(rowsSeen, rowsUpdated, contentHash);
      });

      importTransaction();
    } catch (error) {
      failRun.run(
        error instanceof Error ? error.message.slice(0, 500) : 'Unknown import error',
        contentHash
      );
      throw error;
    }

    return { status: 'completed', rowsSeen, rowsUpdated };
  } finally {
    if (ownsDatabase) db.close();
  }
}
