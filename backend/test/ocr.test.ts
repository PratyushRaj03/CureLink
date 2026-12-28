import test from 'node:test';
import assert from 'node:assert/strict';
import {
  downgradeAmbiguousMatches,
  normalizePrescriptionText,
  rankMedicineMatch,
  toTokenSet,
} from '../services/prescriptionMatcher';

const match = (
  medicine: { name: string; generic_name: string | null },
  text: string
) => rankMedicineMatch(
  medicine,
  normalizePrescriptionText(text),
  toTokenSet(text)
);

test('OCR matching associates strengths and formulations per prescription line', () => {
  const dolo = { name: 'Dolo 650', generic_name: 'Paracetamol 650mg' };
  const crocin = { name: 'Crocin Advance', generic_name: 'Paracetamol 500mg' };

  const exactDolo = match(dolo, 'Dolo 650 tablet\nCrocin 500 tablet');
  assert.equal(exactDolo?.status, 'exact');
  assert.equal(exactDolo?.matchedLine, 'dolo 650 tablet');

  const exactCrocin = match(crocin, 'Dolo 650 tablet\nCrocin 500 tablet');
  assert.equal(exactCrocin?.status, 'tentative'); // abbreviated brand variant
  assert.equal(exactCrocin?.matchedLine, 'crocin 500 tablet');

  const conflictingStrength = match(dolo, 'Dolo 500 tablet');
  assert.equal(conflictingStrength?.status, 'incomplete');
  assert.equal(conflictingStrength?.confidence, 0.55);

  const missingFormulation = match(dolo, 'Dolo 650');
  assert.equal(missingFormulation?.status, 'incomplete');
});

test('OCR normalization canonicalizes measurement units', () => {
  const medicine = { name: 'Thyronorm 50', generic_name: 'Levothyroxine 50mcg' };
  const result = match(medicine, 'Thyronorm 50 µg tablet');
  assert.equal(result?.status, 'exact');
});

test('OCR matching rejects unrelated prescription lines', () => {
  const medicine = { name: 'Dolo 650', generic_name: 'Paracetamol 650mg' };
  assert.equal(match(medicine, 'Crocin 500 tablet'), null);
});

test('synthetic OCR fixture benchmark and conflicting doses', () => {
  const med = { name: 'Dolo 650', generic_name: 'Paracetamol 650mg' };
  const cases = [
    ['Dolo650 mg tab', 'exact'], ['Dolo 650mcg tablet', 'incomplete'],
    ['Dolo 650.5 tablet', 'incomplete'], ['Dolo 650 syrup', 'incomplete'],
    ['Dolo 1-0-1 tablet\nOther 650 mg', 'incomplete'], ['Dolo 650 tablet SR', 'incomplete'],
    ['Dolo 500 tablet\nDolo 650 tablet', 'exact'], ['nothing relevant', undefined],
    ['Paracetamol 650 mg tablet', 'tentative'], ['Dolo 650 tablet 500mg', 'incomplete'],
  ];
  const start = performance.now();
  for (let i=0; i<100; i++) {
    for (const [line, status] of cases) assert.equal(match(med, line!)?.status, status, line);
  }
  console.log('1000 matcher calls ms', performance.now()-start, 'RSS bytes', process.memoryUsage().rss);
});

test('duplicate names require review only on the affected line', () => {
  const matches = ['same','other','same'].map(matchedLine => ({
    matchedLine, matchStatus: 'exact' as const, matchConfidence: 0.96,
  }));
  downgradeAmbiguousMatches(matches);
  assert.deepEqual(matches.map(m=>m.matchConfidence), [0.72,0.96,0.72]);
});
