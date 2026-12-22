// vowel-marks: is a vowelled Arabic or Hebrew line the same text with only marks added?

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  clean, clusters, strip, hasMarks, wellVowelled, mismatch, words, scriptOf,
} from 'romanize-strict/vowel-marks';
import { romanize as ar } from 'romanize-strict/arabic';
import { romanize as he } from 'romanize-strict/hebrew';

const AR = 'السلام عليكم';
const AR_V = 'السَّلَامُ عَلَيْكُمْ';
const HE = 'שלום עולם';
const HE_V = 'שָׁלוֹם עוֹלָם';

test('vm a line with only marks added passes', () => {
  assert.equal(mismatch('ar', AR, AR_V), null);
  assert.equal(mismatch('he', HE, HE_V), null);
});

test('vm the same line unchanged passes: nothing was altered', () => {
  assert.equal(mismatch('ar', AR, AR), null);
  assert.equal(mismatch('he', HE, HE), null);
});

test('vm an empty or missing answer is refused', () => {
  assert.equal(mismatch('ar', AR, ''), 'the answer is empty');
  assert.equal(mismatch('ar', AR, '   '), 'the answer is empty');
  assert.equal(mismatch('ar', AR, null), 'the answer is empty');
  assert.equal(mismatch('ar', AR, undefined), 'the answer is empty');
});

test('vm a changed letter is named, with its code points', () => {
  // the hamza seat "corrected" away
  const why = mismatch('ar', 'إلى', 'الى');
  assert.match(why, /^letter 1 changed: the original has "إ" \(U\+0625\) where you wrote "ا" \(U\+0627\)/);
  assert.match(why, /Add vowel marks only/);
  // a Hebrew spelling shortened
  assert.match(mismatch('he', 'שלום', 'שָׁלֹם'), /^letter 3 changed: the original has "ו" \(U\+05D5\)/);
});

test('vm a dropped word is refused', () => {
  assert.match(mismatch('ar', AR, 'السَّلَامُ'), /^the answer is 6 character\(s\) shorter than the original/);
});

test('vm an added character is refused', () => {
  assert.match(mismatch('ar', AR, `${AR_V}!`), /^the answer has 1 extra character\(s\) after the end of the original: "!"$/);
  assert.match(mismatch('he', HE, 'שָׁלוֹם עוֹלָמִים'), /^letter 9 changed/);
});

test('vm a mark the original already carries must stay', () => {
  // the tanwīn of جدًا replaced by something else
  assert.equal(
    mismatch('ar', 'جدًا', 'جِدَّا'),
    'the original\'s mark U+064B on letter 2 ("د") was removed; keep every mark the line already has',
  );
  assert.equal(mismatch('ar', 'جدًا', 'جِدًّا'), null);
});

test('vm Hebrew cantillation in the answer is removed before the test', () => {
  assert.equal(mismatch('he', HE, 'שָׁל֑וֹם עוֹלָם'), null);
  assert.equal(clean('he', 'שָׁל֑וֹם'), 'שָׁלוֹם');
  assert.equal(clean('ar', AR_V), AR_V);
  assert.equal(clean('he', null), '');
});

test('vm strip removes the marks and gives back the bare line', () => {
  assert.equal(strip('ar', AR_V), AR);
  assert.equal(strip('he', HE_V), HE);
  assert.equal(strip('he', 'שָׁל֑וֹם'), 'שלום');
});

test('vm clusters pairs each base character with its marks', () => {
  assert.deepEqual(clusters('he', 'שָׁ'), [{ base: 'ש', marks: '\u05B8\u05C1' }]);
  assert.deepEqual(clusters('ar', 'مِنْ'), [{ base: 'م', marks: '\u0650' }, { base: 'ن', marks: '\u0652' }]);
  assert.deepEqual(clusters('ar', 'a b'), [{ base: 'a', marks: '' }, { base: ' ', marks: '' }, { base: 'b', marks: '' }]);
});

test('vm hasMarks', () => {
  assert.equal(hasMarks('ar', AR), false);
  assert.equal(hasMarks('ar', AR_V), true);
  assert.equal(hasMarks('he', HE), false);
  assert.equal(hasMarks('he', HE_V), true);
  assert.equal(hasMarks('ar', ''), false);
  assert.equal(hasMarks('ar', null), false);
});

test('vm wellVowelled wants a mark on at least half the letters', () => {
  assert.equal(wellVowelled('ar', 'كِتَاب'), true);
  assert.equal(wellVowelled('ar', 'متأكدًا'), false);   // one tanwīn is not a vowelled word
  assert.equal(wellVowelled('ar', 'كتاب'), false);
  assert.equal(wellVowelled('he', 'שָׁלוֹם'), true);
  assert.equal(wellVowelled('he', 'שלום'), false);
  assert.equal(wellVowelled('ar', 'hello'), false);     // no letters of the script
  assert.equal(wellVowelled('ar', ''), false);
});

test('vm words pairs each original word with its vowelled spelling', () => {
  assert.deepEqual(words('ar', AR, AR_V), [
    { text: 'السلام', vowelled: 'السَّلَامُ', index: 0 },
    { text: 'عليكم', vowelled: 'عَلَيْكُمْ', index: 7 },
  ]);
  assert.deepEqual(words('he', HE, HE_V), [
    { text: 'שלום', vowelled: 'שָׁלוֹם', index: 0 },
    { text: 'עולם', vowelled: 'עוֹלָם', index: 5 },
  ]);
});

test('vm words skips punctuation and words of another script', () => {
  const out = words('ar', 'السلام، OK عليكم!', 'السَّلَامُ، OK عَلَيْكُمْ!');
  assert.deepEqual(out.map((w) => w.text), ['السلام', 'عليكم']);
  assert.deepEqual(out.map((w) => w.vowelled), ['السَّلَامُ', 'عَلَيْكُمْ']);
});

test('vm words gives nothing for a line of a different length', () => {
  assert.deepEqual(words('ar', AR, 'السَّلَامُ'), []);
});

test('vm a language without vowel marks throws', () => {
  assert.throws(() => scriptOf('ru'), /no vowel marks known for "ru"/);
  assert.throws(() => mismatch('ko', 'a', 'a'), /no vowel marks known for "ko"/);
  assert.throws(() => hasMarks(undefined, 'a'), /no vowel marks known/);
});

test('vm a region on the language code is accepted', () => {
  assert.equal(mismatch('ar-EG', AR, AR_V), null);
  assert.equal(mismatch('he-IL', HE, 'שָׁל֑וֹם עוֹלָם'), null);
});

test('vm the checked words then romanize, where the bare ones were refused', () => {
  assert.equal(ar(AR), null);
  assert.equal(mismatch('ar', AR, AR_V), null);
  assert.deepEqual(words('ar', AR, AR_V).map((w) => ar(w.vowelled)), ['as-salāmu', 'ʿalaykum']);
  assert.equal(he(HE), null);
  assert.deepEqual(words('he', HE, HE_V).map((w) => he(w.vowelled)), ['shalom', 'olam']);
});
