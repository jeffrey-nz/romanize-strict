// The root entry: romanize(text, lang) dispatches by language code, answers with a string
// or null for every language, and throws on a code it does not know.

import test from 'node:test';
import assert from 'node:assert/strict';
import * as root from 'romanize-strict';
import { romanize, languages } from 'romanize-strict';
import { KoreanRomanizer } from 'romanize-strict/korean';
import { ArabicRomanizer } from 'romanize-strict/arabic';
import { HebrewRomanizer } from 'romanize-strict/hebrew';
import { RussianRomanizer } from 'romanize-strict/russian';
import { UkrainianRomanizer } from 'romanize-strict/ukrainian';

const READS = [
  ['ko', '한국어', 'hangugeo'],
  ['ar', 'كِتَاب', 'kitāb'],
  ['he', 'שָׁלוֹם', 'shalom'],
  ['ru', 'рабо́таю', 'rabótayu'],
  ['uk', 'Київ', 'Kyiv'],
];

for (const [lang, text, want] of READS) {
  test(`root romanize(${text}, '${lang}') → ${want}`, () => {
    assert.equal(romanize(text, lang), want);
  });
}

const REFUSALS = [
  ['ko', '國民', 'Hanja alone'],
  ['ar', 'كتاب', 'unvowelled Arabic'],
  ['he', 'שלום', 'unpointed Hebrew'],
  ['ru', 'Київ', 'Ukrainian letters in Russian'],
  ['uk', 'мыло', 'a Russian letter in Ukrainian'],
  ['uk', 'hello', 'no Cyrillic'],
];

for (const [lang, text, why] of REFUSALS) {
  test(`root romanize(${JSON.stringify(text)}, '${lang}') is null (${why})`, () => {
    assert.equal(romanize(text, lang), null);
  });
}

test('root empty, missing and non-string text is null in every language', () => {
  for (const lang of languages) {
    assert.equal(romanize('', lang), null, lang);
    assert.equal(romanize(null, lang), null, lang);
    assert.equal(romanize(undefined, lang), null, lang);
    assert.equal(romanize(42, lang), null, lang);
    assert.equal(romanize('hello', lang), null, lang);
  }
});

test('root an unknown language code throws and names the known ones', () => {
  assert.throws(() => romanize('こんにちは', 'ja'), /unknown language code "ja" \(known: ko, ar, he, ru, uk\)/);
  assert.throws(() => romanize('x', ''), /unknown language code/);
  assert.throws(() => romanize('x'), /unknown language code "undefined"/);
  assert.throws(() => romanize('x', null), /unknown language code "null"/);
  assert.throws(() => romanize('x', 'constructor'), /unknown language code/);
  assert.throws(() => romanize('x', '__proto__'), /unknown language code/);
});

test('root a language code may carry a region and any case', () => {
  assert.equal(romanize('한국어', 'ko-KR'), 'hangugeo');
  assert.equal(romanize('שָׁלוֹם', 'HE'), 'shalom');
  assert.equal(romanize('Київ', 'uk_UA'), 'Kyiv');
});

test('root languages lists the five codes and cannot be changed', () => {
  assert.deepEqual([...languages], ['ko', 'ar', 'he', 'ru', 'uk']);
  assert.ok(Object.isFrozen(languages));
});

test('root re-exports the same classes the subpaths export', () => {
  assert.equal(root.KoreanRomanizer, KoreanRomanizer);
  assert.equal(root.ArabicRomanizer, ArabicRomanizer);
  assert.equal(root.HebrewRomanizer, HebrewRomanizer);
  assert.equal(root.RussianRomanizer, RussianRomanizer);
  assert.equal(root.UkrainianRomanizer, UkrainianRomanizer);
});

test('root every path in the exports map resolves', async () => {
  const { readFile } = await import('node:fs/promises');
  const pkg = JSON.parse(await readFile(new URL('../package.json', import.meta.url), 'utf8'));
  for (const key of Object.keys(pkg.exports)) {
    if (key === './package.json') continue;
    const mod = await import(key === '.' ? 'romanize-strict' : `romanize-strict/${key.slice(2)}`);
    assert.ok(Object.keys(mod).length > 0, key);
  }
  assert.equal(pkg.dependencies, undefined);
});
