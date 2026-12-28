import { Router, type Request, type Response, type NextFunction } from 'express';
import multer from 'multer';

import db from '../db/setup';
import {
  validateGeoQuery,
  validateMedicineId,
  validateOptionalGeoQuery,
  validateSearchQuery,
} from '../middleware/validation';
import {
  createBoundedRateLimiter,
  createUploadConcurrencyLimiter,
} from '../middleware/requestControls';
import { validateFileSignature } from '../middleware/uploadValidation';
import {
  downgradeAmbiguousMatches,
  getNormalizedText,
  normalizePrescriptionText,
  rankMedicineMatch,
  toTokenSet,
} from '../services/prescriptionMatcher';
import { capacity, recognizePrescription } from '../services/ocrWorker';

const router = Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fields: 0, files: 1, parts: 2,
    fileSize: 12 * 1024 * 1024,
  },
  fileFilter: (_req, file, callback) => {
    const supportedMime = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];
    const supportedExtension = /\.(jpg|jpeg|png|webp|pdf)$/i.test(file.originalname);
    callback(null, supportedMime.includes(file.mimetype) && supportedExtension);
  },
});

const uploadRateLimit = createBoundedRateLimiter({
  windowMs: 15 * 60 * 1000,
  limit: 10,
});
const uploadConcurrencyLimit = createUploadConcurrencyLimiter(capacity);

const MEDICINE_BRIEF_USES: Record<string, string> = {
  'dolo 650': 'Fever and mild to moderate body pain relief.',
  'crocin advance': 'Reduces fever, headache, and common cold pain.',
  'combiflam': 'Relieves pain, inflammation, and fever.',
  'calpol 650': 'Relieves fever and pain.',
  'brufen 400': 'Pain and inflammation relief.',
  'volini gel': 'Topical pain relief for muscle and joint pain.',
  'saridon': 'Quick relief from headache, body ache, and cold.',
  'flexon mr': 'Pain relief with muscle relaxant action.',
  'nise': 'Anti-inflammatory for pain and swelling.',
  'voveran sr 100': 'Sustained-release pain and inflammation relief.',
  'azithral 500': 'Antibiotic for bacterial throat, chest, and skin infections.',
  'mox 500': 'Antibiotic used for common bacterial infections.',
  'augmentin 625': 'Broad-spectrum antibiotic for bacterial infections.',
  'oflox oz': 'Used for gut infections and mixed bacterial-parasitic diarrhea.',
  'doxy 100': 'Antibiotic for skin, chest, and other bacterial infections.',
  'cefix 200': 'Antibiotic for bacterial respiratory and urinary infections.',
  'levoflox 500': 'Antibiotic for bacterial respiratory and urinary infections.',
  'azicip 500': 'Antibiotic for bacterial infections.',
  'ciplox 500': 'Antibiotic for urinary, respiratory, and GI infections.',
  'metrogyl 400': 'Treats anaerobic bacterial and protozoal infections.',
  'norflox tz': 'Antibiotic for diarrhea and dysentery.',
  'monocef 200': 'Cephalosporin antibiotic for various infections.',
  'dalacin c 300': 'Antibiotic for serious bacterial infections.',
  'pan d': 'Helps acidity, reflux, and bloating symptoms.',
  'omez 20': 'Reduces stomach acid and reflux symptoms.',
  'rantac 150': 'Used for acidity and heartburn relief.',
  'digene': 'Antacid for acidity and indigestion.',
  'eno fruit salt': 'Fast relief from acidity and gas.',
  'dulcoflex': 'Relief from constipation.',
  'gelusil mps': 'Antacid with anti-gas combination.',
  'mucaine gel': 'Relieves acidity with local anaesthetic effect.',
  'pantocid dsr': 'Sustained relief from acid reflux and bloating.',
  'rablet d': 'Acid reducer with anti-nausea support.',
  'cremaffin plus': 'Relieves constipation with gentle laxative action.',
  'econorm': 'Probiotic for diarrhea and gut health support.',
  'ors powder': 'Rehydration support during dehydration/loose motions.',
  'glycomet gp 2': 'Helps control blood sugar in type 2 diabetes.',
  'amaryl 2': 'Helps lower blood sugar in type 2 diabetes.',
  'januvia 100': 'Improves blood sugar control in type 2 diabetes.',
  'insulatard': 'Intermediate-acting insulin for blood sugar control.',
  'galvus met 50/500': 'Dual-action blood sugar control for type 2 diabetes.',
  'jardiance 25': 'Controls blood sugar and protects kidneys.',
  'trajenta 5': 'DPP-4 inhibitor for type 2 diabetes management.',
  'glucophage 500': 'First-line medicine for type 2 diabetes.',
  'telma 40': 'Controls high blood pressure and protects heart health.',
  'amlong 5': 'Helps lower blood pressure and reduce heart strain.',
  'losar 50': 'Treats high blood pressure and kidney protection in diabetes.',
  'cardace 5': 'ACE inhibitor for blood pressure and heart failure.',
  'envas 5': 'Controls blood pressure and heart failure management.',
  'met xl 50': 'Beta blocker for blood pressure and heart rate control.',
  'aten 50': 'Beta blocker for blood pressure management.',
  'prazopress xl 5': 'Alpha blocker for blood pressure control.',
  'ecosprin 75': 'Low-dose aspirin for heart and stroke prevention.',
  'clopitab a': 'Prevents clot-related heart and stroke events.',
  'atorva 10': 'Lowers cholesterol and reduces heart risk.',
  'rosuvas 20': 'Lowers cholesterol and supports cardiovascular protection.',
  'lasix 40': 'Removes excess fluid in swelling and heart conditions.',
  'sorbitrate 5': 'Prevents and relieves angina (chest pain).',
  'dilzem 30': 'Calcium channel blocker for angina and hypertension.',
  'allegra 120': 'Relieves allergy symptoms like sneezing and runny nose.',
  'montek lc': 'Used in allergic rhinitis and cough due to allergy.',
  'montair 10': 'Prevents allergy symptoms and supports asthma control.',
  'cetcip': 'Antihistamine for sneezing, itching, and watery eyes.',
  'levocet m': 'Allergy relief with anti-inflammatory action.',
  'avil 25': 'Quick relief from allergy symptoms.',
  'asthalin inhaler': 'Quick relief for wheeze and breathlessness in asthma.',
  'budecort 200': 'Controller inhaler to reduce airway inflammation in asthma.',
  'foracort 200': 'Combination inhaler for asthma and COPD management.',
  'seroflo 250': 'Long-acting controller inhaler for asthma.',
  'deriphyllin retard': 'Bronchodilator for asthma and breathing difficulty.',
  'ambrodil s': 'Expectorant with bronchodilator for cough and congestion.',
  'thyronorm 50': 'Thyroid hormone replacement for hypothyroidism.',
  'thyronorm 100': 'Thyroid hormone replacement for hypothyroidism.',
  'eltroxin 50': 'Thyroid hormone replacement therapy.',
  'shelcal 500': 'Calcium and vitamin D supplement for bone health.',
  'zincovit': 'Multivitamin support for nutrition and immunity.',
  'becosules': 'Vitamin B-complex supplementation.',
  'supradyn': 'Daily multivitamin support.',
  'evion 400': 'Vitamin E supplement and antioxidant support.',
  'limcee 500': 'Vitamin C supplement for immunity and deficiency.',
  'calcimax p': 'Calcium citrate with vitamin D3 for bones.',
  'revital h': 'Daily energy and wellness multivitamin.',
  'autrin': 'Iron and folic acid supplement for anemia.',
  'neurobion forte': 'Nerve health support in vitamin B deficiency.',
  'pregaba 75': 'Used for neuropathic pain and nerve-related discomfort.',
  'syndopa plus': 'Helps control symptoms of Parkinsonism.',
  'gabapin nt 100': 'Nerve pain relief with antidepressant support.',
  'ativan 1': 'Short-term relief of severe anxiety symptoms.',
  'nexito 10': 'Used for depression and anxiety disorders.',
  'flunil 20': 'Antidepressant for depression and OCD.',
  'oleanz 5': 'Atypical antipsychotic for schizophrenia and bipolar.',
  'liv 52': 'Supportive care for liver function.',
  'ursocol 300': 'Dissolves gallstones and protects liver.',
  'hepamerz': 'Liver detox support in liver disease.',
  'betnovate c': 'Steroid cream for skin infections and eczema.',
  'candid b cream': 'Anti-fungal cream with steroid for skin infections.',
  'tenovate cream': 'Potent steroid for severe skin inflammation.',
  'ketomac shampoo': 'Anti-dandruff shampoo with ketoconazole.',
  'momate cream': 'Mild steroid for dermatitis and eczema.',
  'soframycin': 'Antibiotic cream for cuts and wounds.',
  'panderm plus': 'Multi-action cream for skin infections.',
  'moxiflox eye drops': 'Antibiotic eye drops for bacterial conjunctivitis.',
  'i-tone eye drops': 'Herbal eye drops for eye strain and dryness.',
  'ciplox eye drops': 'Antibiotic eye drops for eye infections.',
  'refresh tears': 'Lubricant drops for dry eyes.',
  'meftal spas': 'Relieves menstrual cramps and abdominal pain.',
  'duphaston 10': 'Progesterone support in menstrual disorders.',
  'i-pill': 'Emergency contraceptive pill.',
  'urimax 0.4': 'Relieves urinary symptoms in prostate enlargement.',
  'silodal 8': 'Treats benign prostate hyperplasia symptoms.',
  'myospaz forte': 'Muscle relaxant with pain relief.',
  'myoril 4': 'Muscle relaxant for spasms and pain.',
  'forcan 150': 'Anti-fungal for vaginal and systemic fungal infections.',
  'terbicip 250': 'Anti-fungal for skin and nail infections.',
  'crocin syrup': 'Fever and pain relief syrup for children.',
  'augmentin duo syrup': 'Antibiotic syrup for children with infections.',
  'woodwards gripe water': 'Relief from colic and gas in infants.',
  'zinconia syrup': 'Zinc supplement syrup for diarrhea in children.',
};

const withBriefUse = <T extends { name?: string | null }>(medicine: T): T & { brief_use: string | null } => {
  const key = (medicine.name || '').toLowerCase();
  return {
    ...medicine,
    brief_use: MEDICINE_BRIEF_USES[key] || null,
  };
};

const buildOnlinePlatformLinks = (medicineName: string) => {
  const query = encodeURIComponent(medicineName);
  return [
    { name: 'Tata 1mg', url: `https://www.1mg.com/search/all?name=${query}` },
    { name: 'PharmEasy', url: `https://pharmeasy.in/search/all?name=${query}` },
    { name: 'Netmeds', url: `https://www.netmeds.com/catalogsearch/result/${query}/all` },
    { name: 'Apollo Pharmacy', url: `https://www.apollopharmacy.in/search-medicines/${query}` },
  ];
};

const rawOfferMaxAge = Number(process.env.PRICE_OFFER_MAX_AGE_MS);
const PRICE_OFFER_MAX_AGE_MS = Number.isFinite(rawOfferMaxAge) && rawOfferMaxAge > 0
  ? rawOfferMaxAge
  : 24 * 60 * 60 * 1000;

const getOfferCutoff = () =>
  new Date(Date.now() - PRICE_OFFER_MAX_AGE_MS).toISOString();

type PriceComparisonPayload = {
  medicine: {
    id: number;
    name: string;
    generic_name: string;
    manufacturer: string | null;
    category: string | null;
    side_effects: string | null;
    description: string | null;
  };
  localPrices: unknown[];
  onlinePlatforms: { name: string; url: string }[];
};

// Haversine formula for distance in km — must be registered before
// preparing any statements that reference it.
db.function('haversine', (lat1: number, lon1: number, lat2: number, lon2: number) => {
  const R = 6371;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
});

// ── Prepared Statements ──
// Pre-compile frequently used queries for better performance.

const searchMedicinesStmt = db.prepare(`
  SELECT m.id, m.name, m.generic_name, m.manufacturer, m.category,
         m.side_effects, m.description
  FROM medicines m
  WHERE m.name LIKE ? OR m.generic_name LIKE ?
  ORDER BY m.name ASC
  LIMIT ? OFFSET ?
`);

const searchMedicinesCountStmt = db.prepare(`
  SELECT COUNT(*) AS count
  FROM medicines
  WHERE name LIKE ? OR generic_name LIKE ?
`);

// Default to the selected product. A normalized name cannot prove interchangeability.
const eligible = `
  i.in_stock = 1 AND i.price > 0 AND typeof(i.price) IN ('real','integer')
  AND i.availability_state = 'available'
  AND i.source_type = 'verified' AND i.verification_state = 'verified'
  AND julianday(i.price_verified_at) BETWEEN julianday(@cutoff) AND julianday('now')
  AND julianday(coalesce(i.source_timestamp, i.verified_at)) BETWEEN julianday(@cutoff) AND julianday('now')
`;
const priceInfoStmt = db.prepare(`
  SELECT min(price) lowest_price, max(price) highest_price, count(*) available_pharmacies,
         count(*) total_pharmacies
  FROM inventory i WHERE medicine_id = @id AND ${eligible}
`);

const medicineByIdStmt = db.prepare(`
  SELECT id, name, generic_name, manufacturer, category, side_effects, description,
         identity_key, strength, formulation, package_quantity, package_unit
  FROM medicines
  WHERE id = ?
`);

const offers = db.prepare(`
  SELECT p.*, m.name product_name, i.medicine_id, i.price, i.in_stock, i.source_type, i.verification_state, i.source_timestamp,
    i.verified_at, i.price_verified_at, i.availability_state, i.source_url, m.package_unit,
    CASE WHEN m.package_quantity > 0 AND typeof(m.package_quantity) IN ('real','integer')
      AND m.package_unit IN ('tablet','capsule','ml','g','sachet','unit','puff')
      THEN i.price / m.package_quantity END AS unit_price,
    CASE WHEN @lat IS NOT NULL THEN haversine(@lat,@lng,p.lat,p.lng) END distance
  FROM inventory i JOIN pharmacies p ON p.id=i.pharmacy_id JOIN medicines m ON m.id=i.medicine_id
  WHERE (i.medicine_id=@id OR (@nearby=0 AND m.id IN (
    SELECT b.id FROM medicines a
    JOIN reviewed_products x ON x.medicine_id=a.id
    JOIN reviewed_products y ON x.comparison_group=y.comparison_group
      AND x.route=y.route AND x.release_profile=y.release_profile
    JOIN medicines b ON b.id=y.medicine_id
    WHERE a.id=@id AND a.verification_state='verified' AND b.verification_state='verified'
      AND a.generic_name=b.generic_name AND a.strength=b.strength AND a.formulation=b.formulation
      AND a.package_quantity=b.package_quantity AND a.package_quantity>0 AND a.package_unit=b.package_unit
      AND min(length(trim(x.reviewed_by)),length(trim(y.reviewed_by)))>0
      AND 'unknown' NOT IN (lower(x.route),lower(x.release_profile),lower(x.comparison_group),
        lower(a.generic_name),lower(a.strength),lower(a.formulation),lower(a.package_unit))
      AND min(length(trim(x.route)),length(trim(x.release_profile)),length(trim(x.comparison_group)),
        length(trim(a.generic_name)),length(trim(a.strength)),length(trim(a.formulation)),length(trim(a.package_unit)))>0
  ))) AND ${eligible}
  ORDER BY CASE WHEN @nearby THEN distance END, i.price, distance LIMIT 30
`);

const nearbyAllStmt = db.prepare(`
  SELECT
    p.id, p.name, p.address, p.lat, p.lng, p.phone, p.type,
    p.rating, p.open_hours,
    haversine(?, ?, p.lat, p.lng) as distance
  FROM pharmacies p
  ORDER BY distance ASC
  LIMIT 30
`);

const allMedicinesStmt = db.prepare(`
  SELECT id, name, generic_name, manufacturer, category, side_effects, description
  FROM medicines
`);

// ── Routes ──

// GET /api/medicines/search?q={query}
router.get('/medicines/search', validateSearchQuery, (req: Request, res: Response) => {
  const query = req.query.q;
  if (!query) {
    res.status(400).json({ error: 'Missing query parameter q' });
    return;
  }

  const searchStr = `%${query}%`;
  const limit = req.query.limit === undefined ? 30 : Number(req.query.limit);
  const offset = req.query.offset === undefined ? 0 : Number(req.query.offset);
  const medicines = searchMedicinesStmt.all(
    searchStr,
    searchStr,
    limit,
    offset
  ) as any[];
  const count = searchMedicinesCountStmt.get(searchStr, searchStr) as { count: number };

  for (const med of medicines) {
    const priceInfo: any = priceInfoStmt.get({ id: med.id, cutoff: getOfferCutoff() });
    med.lowest_price = priceInfo?.lowest_price ?? null;
    med.highest_price = priceInfo?.highest_price ?? null;
    med.available_pharmacies = priceInfo?.available_pharmacies ?? 0;
    med.total_pharmacies = priceInfo?.total_pharmacies ?? 0;

    // Calculate savings percentage
    if (
      med.available_pharmacies >= 2 &&
      med.highest_price &&
      med.lowest_price &&
      med.highest_price > med.lowest_price
    ) {
      med.savings_percent = Math.round(((med.highest_price - med.lowest_price) / med.highest_price) * 100);
    } else {
      med.savings_percent = null;
    }
  }

  res.json({
    results: medicines.map((med) => withBriefUse(med)),
    pagination: {
      limit,
      offset,
      total: count.count,
    },
  });
});

// GET /api/medicines/{id}/price-comparison?lat={lat}&lng={lng}
router.get(
  '/medicines/:id/price-comparison',
  validateMedicineId,
  validateOptionalGeoQuery,
  (req: Request, res: Response) => {
  const medicineId = Number(req.params.id);
  const lat = req.query.lat !== undefined ? Number(req.query.lat) : null;
  const lng = req.query.lng !== undefined ? Number(req.query.lng) : null;

  if (!Number.isFinite(medicineId)) {
    res.status(400).json({ error: 'Invalid medicine id' });
    return;
  }

  if ((lat !== null && !Number.isFinite(lat)) || (lng !== null && !Number.isFinite(lng))) {
    res.status(400).json({ error: 'Invalid lat/lng values' });
    return;
  }

  const medicine = medicineByIdStmt.get(medicineId) as any;

  if (!medicine) {
    res.status(404).json({ error: 'Medicine not found' });
    return;
  }

  const localPrices = offers.all({ lat, lng, id: medicineId, cutoff: getOfferCutoff(), nearby: 0 });

  const payload: PriceComparisonPayload = {
    medicine: withBriefUse(medicine),
    localPrices,
    onlinePlatforms: buildOnlinePlatformLinks(medicine.name),
  };

  res.json(payload);
  }
);

// GET /api/pharmacies/nearby?lat={lat}&lng={lng}&medicine_id={id}
router.get('/pharmacies/nearby', validateGeoQuery, (req: Request, res: Response) => {
  const { lat, lng, medicine_id } = req.query;

  if (!lat || !lng) {
    res.status(400).json({ error: 'Missing lat/lng parameters' });
    return;
  }

  const parsedLat = Number(lat);
  const parsedLng = Number(lng);
  if (!Number.isFinite(parsedLat) || !Number.isFinite(parsedLng)) {
    res.status(400).json({ error: 'Invalid lat/lng parameters' });
    return;
  }

  if (medicine_id) {
    const parsedMedicineId = Number(medicine_id);
    if (!Number.isFinite(parsedMedicineId)) {
      res.status(400).json({ error: 'Invalid medicine_id parameter' });
      return;
    }

    const pharmacies = offers.all({ lat: parsedLat, lng: parsedLng, id: parsedMedicineId, cutoff: getOfferCutoff(), nearby: 1 });
    res.json({ results: pharmacies });
    return;
  }

  const pharmacies = nearbyAllStmt.all(parsedLat, parsedLng);
  res.json({ results: pharmacies });
});

// POST /api/prescriptions/upload
router.post(
  '/prescriptions/upload',
  uploadRateLimit,
  uploadConcurrencyLimit,
  upload.single('prescription'),
  async (req: Request, res: Response) => {
  if (!req.file) {
    res.status(400).json({ error: 'No prescription file uploaded' });
    return;
  }

  if (!validateFileSignature(req.file)) {
    res.status(400).json({ error: 'Invalid prescription file content.' });
    return;
  }

  try {
    const text = await recognizePrescription(req.file.buffer, req.file.mimetype === 'application/pdf');
    const normalizedText = normalizePrescriptionText(text);
    const textTokenSet = toTokenSet(text);

    const allMedicines = allMedicinesStmt.all() as any[];

    const matchedMedicines = [];
    const matchedLines = new Set<string>();

    for (const med of allMedicines) {
      const match = rankMedicineMatch(med, normalizedText, textTokenSet);
      if (match) {
        matchedLines.add(match.matchedLine);
        const priceInfo: any = priceInfoStmt.get({ id: med.id, cutoff: getOfferCutoff() });

        matchedMedicines.push({
          id: med.id,
          name: med.name,
          generic_name: med.generic_name,
          manufacturer: med.manufacturer,
          category: med.category,
          side_effects: med.side_effects ?? null,
          description: med.description ?? null,
          lowest_price: priceInfo?.lowest_price ?? null,
          highest_price: priceInfo?.highest_price ?? null,
          available_pharmacies: priceInfo.available_pharmacies,
          total_pharmacies: priceInfo.total_pharmacies,
          brief_use: MEDICINE_BRIEF_USES[(med.name || '').toLowerCase()] || null,
          matchStatus: match.status,
          matchConfidence: match.confidence,
          matchedLine: match.matchedLine,
          requiresConfirmation: true,
        });
      }
    }

    downgradeAmbiguousMatches(matchedMedicines);

    res.json({
      extractedText: text,
      matchedMedicines: matchedMedicines.sort((a,b) => b.matchConfidence - a.matchConfidence).slice(0, 50),
      unmatchedEntries: normalizedText
        .split('\n')
        .filter((line) => line && !matchedLines.has(line) && /[a-z0-9]{4}/.test(line)),
    });
  } catch (error) {
    const requestId = String(req.headers['x-request-id'] || 'unknown')
      .replace(/[^a-z0-9-]/gi, '')
      .slice(0, 64) || 'unknown';
    console.warn('Prescription processing failed', {
      requestId,
      category: error instanceof Error ? 'processing_error' : 'unexpected_error',
    });
    res.status(500).json({ error: 'Failed to process prescription file.' });
  }
  }
);

export default router;
