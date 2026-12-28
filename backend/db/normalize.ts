import type Database from 'better-sqlite3';

const collapse = (value: string) =>
  value.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim().replace(/\s+/g, ' ');

export const normalizeIdentifier = (value: string) =>
  collapse(value).replace(/\s+/g, '');

export const parseStrength = (value: string): string | null => {
  const normalized = value.toLowerCase().replace(/µg|μg/g, 'mcg').replace(/ug/g, 'mcg');
  const match = normalized.match(/(\d+(?:\.\d+)?)\s*(mcg|mg|ml|g|iu)\b/);
  if (!match) return null;
  return `${match[1]}${match[2]}`;
};

export const parseFormulation = (value: string): string => {
  const normalized = collapse(value);
  const formulations = [
    'inhaler',
    'suspension',
    'syrup',
    'injection',
    'ointment',
    'cream',
    'gel',
    'drops',
    'powder',
    'capsule',
    'tablet',
  ];
  return formulations.find((item) => normalized.includes(item)) || 'tablet';
};

export const parsePackage = (value: string): {
  quantity: number | null;
  unit: string | null;
} => {
  const match = value
    .toLowerCase()
    .match(/(\d+(?:\.\d+)?)\s*(tablets?|capsules?|ml|gm|g|sachets?|units?|puffs?)\b/);
  if (!match) return { quantity: null, unit: null };
  const quantity = Number(match[1]);
  const unit = match[2]
    ? match[2].replace(/s$/, '').replace(/^gm$/, 'g')
    : null;
  return {
    quantity: quantity > 0 && Number.isFinite(quantity) ? quantity : null,
    unit,
  };
};

export const buildMedicineIdentityKey = (
  genericName: string | null,
  strength: string | null,
  formulation: string,
  packageQuantity: number | null,
  packageUnit: string | null
) => {
  const genericKey = normalizeIdentifier(genericName || '');
  const packageKey = packageQuantity !== null && packageUnit
    ? `${packageQuantity}${packageUnit}`
    : 'unknown';
  return [genericKey, strength || 'unknown', formulation, packageKey].join('|');
};

export const normalizeExistingMedicines = (db: Database.Database) => {
  const medicines = db.prepare(`
    SELECT id, name, generic_name, manufacturer
    FROM medicines WHERE normalized_identifier IS NULL AND identity_key IS NULL AND strength IS NULL AND formulation IS NULL AND package_quantity IS NULL
  `).all() as {
    id: number;
    name: string;
    generic_name: string | null;
    manufacturer: string | null;
  }[];

  const update = db.prepare(`
    UPDATE medicines
    SET normalized_identifier = ?,
        strength = ?,
        formulation = ?,
        identity_key = ?,
        verification_state = CASE
          WHEN verification_state = 'unknown' THEN 'unverified'
          ELSE verification_state
        END
    WHERE id = ?
  `);

  const normalizeTransaction = db.transaction(() => {
    for (const medicine of medicines) {
      const combined = `${medicine.name} ${medicine.generic_name || ''}`;
      const strength = parseStrength(combined);
      const formulation = parseFormulation(combined);
      const identityKey = buildMedicineIdentityKey(
        medicine.generic_name,
        strength,
        formulation,
        null,
        null
      );
      update.run(
        normalizeIdentifier(medicine.name),
        strength,
        formulation,
        identityKey,
        medicine.id
      );
    }
  });

  normalizeTransaction();
};
