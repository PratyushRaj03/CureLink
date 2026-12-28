export type MatchStatus = 'exact' | 'tentative' | 'incomplete';

export type MedicineMatch = {
  confidence: number;
  status: MatchStatus;
  matchedLine: string;
};

const MEDICINE_ALIASES: Record<string, string[]> = {
  'dolo 650': ['dolo', 'dolo650', 'paracetamol 650', 'pcm 650'],
  'crocin advance': ['crocin', 'crocin advance', 'paracetamol 500'],
  'combiflam': ['combiflam', 'ibuprofen paracetamol'],
  'pan d': ['pan d', 'pand', 'pantoprazole domperidone', 'pantop d'],
  'glycomet gp 2': ['glycomet', 'glycomet gp', 'metformin glimepiride'],
  'azithral 500': ['azithral', 'azithromycin 500', 'azithromycin'],
  'montek lc': ['montek lc', 'monteklc', 'montelukast levocetirizine'],
  'augmentin 625': ['augmentin', 'amoxyclav', 'amoxicillin clavulanate', 'amoxicillin clavulanic'],
  'meftal spas': ['meftal', 'meftal spas', 'mefenamic dicyclomine'],
  'asthalin inhaler': ['asthalin', 'salbutamol inhaler', 'salbutamol'],
  'shelcal 500': ['shelcal', 'calcium d3', 'calcium vitamin d'],
  'ecosprin 75': ['ecosprin', 'aspirin 75', 'ecosprin75'],
  'thyronorm 50': ['thyronorm', 'levothyroxine 50', 'thyroxine'],
  'thyronorm 100': ['thyronorm 100', 'levothyroxine 100'],
  'allegra 120': ['allegra', 'fexofenadine', 'allegra120'],
  'calpol 650': ['calpol', 'calpol650'],
  'omez 20': ['omez', 'omeprazole'],
  'rantac 150': ['rantac', 'ranitidine'],
  'cefix 200': ['cefix', 'cefixime'],
  'brufen 400': ['brufen', 'ibuprofen 400'],
  'i-pill': ['ipill', 'i pill', 'i-pill', 'emergency contraceptive'],
  'duphaston 10': ['duphaston', 'dydrogesterone'],
  'foracort 200': ['foracort', 'formoterol budesonide'],
  'budecort 200': ['budecort', 'budesonide inhaler'],
  'metrogyl 400': ['metrogyl', 'metronidazole'],
  'oflox oz': ['oflox', 'ofloxacin ornidazole'],
  'norflox tz': ['norflox', 'norfloxacin tinidazole'],
  'betnovate c': ['betnovate', 'betamethasone cream'],
  'candid b cream': ['candid b', 'candid cream', 'clotrimazole cream'],
};

const collapse = (text: string) =>
  text.toLowerCase().replace(/(?<!\d)\.|\.(?!\d)|[^a-z0-9.\s]/g, ' ').replace(/\s+/g, ' ').trim();

export const normalizePrescriptionText = (text: string) =>
  text
    .toLowerCase()
    .replace(/µg|μg/g, 'mcg')
    .replace(/\bug\b|(?<=\d)ug\b/g, 'mcg')
    .replace(/([a-z])(\d)/g, '$1 $2')
    .replace(/(\d)(mg|mcg|g|ml|iu)\b/g, '$1 $2')
    .replace(/\btabs?(?:lets?)?\b/g, 'tablet')
    .replace(/\bcaps?(?:ules?)?\b/g, 'capsule')
    .split(/\r?\n/)
    .map(collapse)
    .filter(Boolean)
    .join('\n');

export const getNormalizedText = (text: string) =>
  normalizePrescriptionText(text).replace(/\n/g, ' ');

export const toTokenSet = (text: string) =>
  new Set(
    getNormalizedText(text)
      .split(' ')
      .filter((token) => token.length >= 2)
  );

const getEditDistance = (a: string, b: string) => {
  if (a === b) return 0;
  if (a.length === 0) return b.length;
  if (b.length === 0) return a.length;

  const dp = Array.from({ length: a.length + 1 }, () => Array<number>(b.length + 1).fill(0));
  for (let i = 0; i <= a.length; i += 1) dp[i][0] = i;
  for (let j = 0; j <= b.length; j += 1) dp[0][j] = j;

  for (let i = 1; i <= a.length; i += 1) {
    for (let j = 1; j <= b.length; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + cost
      );
    }
  }
  return dp[a.length][b.length];
};

const hasCloseTokenMatch = (needle: string, haystackTokens: string[]) => {
  if (needle.length <= 2) return haystackTokens.includes(needle);
  for (const token of haystackTokens) {
    if (Math.abs(token.length - needle.length) > 2) continue;
    if (getEditDistance(needle, token) <= 1) return true;
  }
  return false;
};

export const extractStrengths = (text: string) =>
  new Set(
    Array.from(
      getNormalizedText(text).matchAll(/(\d+(?:\.\d+)?)\s*(mg|mcg|ml|g|iu)\b/g),
      (match) => `${match[1]}${match[2]}`
    )
  );

export const extractStrengthValues = (text: string) =>
  new Set(
    Array.from(
      getNormalizedText(text).matchAll(/\b(\d+(?:\.\d+)?)\b/g),
      (match) => match[1]
    )
  );

const FORMULATIONS = [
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

export const extractFormulations = (text: string) => {
  const normalized = getNormalizedText(text);
  return new Set(FORMULATIONS.filter((formulation) => normalized.includes(formulation)));
};

export const rankMedicineMatch = (
  medicine: { name: string; generic_name: string | null },
  normalizedPrescriptionText: string,
  textTokenSet: Set<string>
): MedicineMatch | null => {
  // A document-wide token cannot supply evidence for a different line.
  void textTokenSet;
  const name = getNormalizedText(medicine.name);
  const generic = getNormalizedText(medicine.generic_name || '');
  const aliases = [name, generic, ...(MEDICINE_ALIASES[medicine.name.toLowerCase()] || [])]
    .map(getNormalizedText).filter(alias => /[a-z]{3}/.test(alias));
  const strengths = extractStrengths(generic || name);
  const forms = extractFormulations(name + ' ' + generic);
  const form = [...forms][0] || 'tablet';
  let best: MedicineMatch | null = null;
  for (const line of normalizedPrescriptionText.split('\n')) {
    const words = line.split(' ');
    const phrase = aliases.find(alias => (' ' + line + ' ').includes(' ' + alias + ' '));
    const brand = name.split(' ')[0];
    if (!phrase && !(brand.length >= 5 && brand.length <= 32 && hasCloseTokenMatch(brand, words))) continue;
    const units = extractStrengths(line);
    const numbers = extractStrengthValues(line);
    const expected = [...strengths][0];
    const value = expected?.replace(/[a-z]+$/, '');
    const compatible = strengths.size === 1 && numbers.size === 1 && numbers.has(value)
      && (!units.size || (units.size === 1 && units.has(expected)))
      && extractFormulations(line).size === 1 && words.includes(form)
      && !/\b(sr|er|xr|cr|mr|xl|dr|retard|plus|forte)\b/.test(line);
    const exact = compatible && !!phrase && words.includes(brand)
      && phrase === name && !/[+/]/.test(medicine.generic_name || '')
      && words.every(word => name.split(' ').includes(word) || [form, value, expected.slice(value.length)].includes(word));
    const candidate: MedicineMatch = {
      matchedLine: line,
      status: exact ? 'exact' : compatible ? 'tentative' : 'incomplete',
      confidence: exact ? 0.96 : compatible ? 0.72 : 0.55,
    };
    if (!best || candidate.confidence > best.confidence) best = candidate;
  }
  return best;
};

export function downgradeAmbiguousMatches(matchedMedicines: {
  matchedLine: string;
  matchStatus: MatchStatus;
  matchConfidence: number;
}[]) {
  const lineCounts = new Map<string, number>();
  for (const item of matchedMedicines) {
    lineCounts.set(item.matchedLine, (lineCounts.get(item.matchedLine) || 0) + 1);
  }
  for (const item of matchedMedicines) {
    if (lineCounts.get(item.matchedLine)! > 1) {
      if (item.matchStatus === 'exact') item.matchStatus = 'tentative';
      item.matchConfidence = Math.min(item.matchConfidence, 0.72);
    }
  }
}
