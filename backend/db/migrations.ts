import type Database from 'better-sqlite3';

type Migration = {
  version: number;
  description: string;
  up: (db: Database.Database) => void;
};

const ensureColumn = (
  db: Database.Database,
  table: string,
  column: string,
  definition: string
) => {
  const columns = db.prepare(`PRAGMA table_info(${table})`).all() as { name: string }[];
  if (!columns.some((item) => item.name === column)) {
    db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
  }
};

const migrations: Migration[] = [
  {
    version: 2,
    description: 'Add normalized medicine identity and import audit',
    up: (db) => {
      ensureColumn(db, 'medicines', 'normalized_identifier', 'TEXT');
      ensureColumn(db, 'medicines', 'strength', 'TEXT');
      ensureColumn(db, 'medicines', 'formulation', 'TEXT');
      ensureColumn(db, 'medicines', 'package_quantity', 'REAL');
      ensureColumn(db, 'medicines', 'package_unit', 'TEXT');
      ensureColumn(db, 'medicines', 'identity_key', 'TEXT');
      ensureColumn(db, 'medicines', 'verification_state', "TEXT NOT NULL DEFAULT 'unknown'");
      ensureColumn(db, 'medicines', 'source_type', "TEXT NOT NULL DEFAULT 'unknown'");
      ensureColumn(db, 'medicines', 'verified_at', 'DATETIME');

      db.exec(`
        CREATE TABLE IF NOT EXISTS csv_import_runs (
          content_hash TEXT PRIMARY KEY,
          status TEXT NOT NULL,
          rows_seen INTEGER NOT NULL DEFAULT 0,
          rows_updated INTEGER NOT NULL DEFAULT 0,
          error TEXT,
          started_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
          completed_at DATETIME
        );

        CREATE INDEX IF NOT EXISTS idx_medicines_identity_key
          ON medicines(identity_key);
        CREATE INDEX IF NOT EXISTS idx_medicines_normalized_identifier
          ON medicines(normalized_identifier);
      `);
    },
  },
  {
    version: 3,
    description: 'Add inventory verification provenance and aliases',
    up: (db) => {
      ensureColumn(db, 'inventory', 'verification_state', "TEXT NOT NULL DEFAULT 'unknown'");
      ensureColumn(db, 'inventory', 'source_url', 'TEXT');
      ensureColumn(db, 'inventory', 'source_timestamp', 'DATETIME');

      db.exec(`
        CREATE TABLE IF NOT EXISTS medicine_aliases (
          alias_key TEXT PRIMARY KEY,
          medicine_id INTEGER NOT NULL,
          alias_type TEXT NOT NULL,
          source_type TEXT NOT NULL DEFAULT 'unknown',
          created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY(medicine_id) REFERENCES medicines(id) ON DELETE CASCADE
        );

        CREATE TABLE IF NOT EXISTS data_provenance (
          entity_type TEXT NOT NULL,
          entity_id INTEGER NOT NULL,
          source_type TEXT NOT NULL,
          source_url TEXT,
          source_timestamp DATETIME,
          verified_at DATETIME,
          PRIMARY KEY(entity_type, entity_id)
        );

        CREATE INDEX IF NOT EXISTS idx_medicine_aliases_medicine
          ON medicine_aliases(medicine_id);
      `);
    },
  },
  {
    version: 4,
    description: 'Add search and inventory query indexes',
    up: (db) => {
      db.exec(`
        CREATE TABLE IF NOT EXISTS reviewed_products (
          medicine_id INTEGER PRIMARY KEY REFERENCES medicines(id),
          comparison_group TEXT NOT NULL,
          route TEXT NOT NULL,
          release_profile TEXT NOT NULL,
          reviewed_by TEXT NOT NULL
        );
        CREATE INDEX IF NOT EXISTS idx_medicines_name_nocase
          ON medicines(name COLLATE NOCASE);
        CREATE INDEX IF NOT EXISTS idx_medicines_generic_nocase
          ON medicines(generic_name COLLATE NOCASE);
        CREATE INDEX IF NOT EXISTS idx_inventory_medicine_available
          ON inventory(medicine_id, availability_state, in_stock, price);
      `);
    },
  },
];

export const applyMigrations = (db: Database.Database) => {
  db.exec(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      version INTEGER PRIMARY KEY,
      applied_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      description TEXT NOT NULL
    );
  `);

  const applied = new Set(
    (db.prepare('SELECT version FROM schema_migrations').all() as { version: number }[])
      .map((row) => row.version)
  );

  const applyTransaction = db.transaction(() => {
    for (const migration of migrations) {
      migration.up(db);
      if (applied.has(migration.version)) continue;
      db.prepare(`
        INSERT INTO schema_migrations (version, description)
        VALUES (?, ?)
      `).run(migration.version, migration.description);
      applied.add(migration.version);
    }
  });

  if ([...applied].some(version => version > 4)) throw new Error('Unsupported schema');
  applyTransaction();
  const latestVersion = migrations[migrations.length - 1]?.version ?? 1;
  db.pragma(`user_version = ${latestVersion}`);
};
