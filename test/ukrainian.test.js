// Ukrainian: the national transliteration (Cabinet of Ministers resolution 55/2010) — the
// system on road signs, maps and passports. The fixtures are the spellings an English
// reader has already met, not invented examples.
//
// THE THREE RULES THAT ARE EASY TO LOSE, each with a case here:
//
//   1. г IS h, NOT g. г is /ɦ/; ґ is the rare hard /g/. Житомир → Zhytomyr, ґанок → ganok.
//   2. THE POSITIONAL LETTERS. є, ї, й, ю, я are ye/yi/y/yu/ya word-initially and
//      ie/i/i/iu/ia inside. Євген → Yevhen but немає → nemaie; Юрій → Yurii.
//   3. зг → zgh, so Згорани → Zghorany stays distinct from ж → zh.
//
// AND THE FAIL-CLOSED GUARD: canRomanize refuses a string containing ы, ъ, э or ё.

import test from 'node:test';
import assert from 'node:assert/strict';
import UkrainianRomanizer, { romanize, canRomanize, UkrainianRomanizer as Named } from 'romanize-strict/ukrainian';

// The left column is Ukrainian; the right is the spelling the standard produces, which for
// the place names is the spelling already in English use. Do not "fix" one of these to
// taste — check it against the standard.
const CASES = [
  // place names, as they appear in English
  ['Київ', 'Kyiv'],
  ['Львів', 'Lviv'],
  ['Україна', 'Ukraina'],
  ['Запоріжжя', 'Zaporizhzhia'],
  ['Чорнобиль', 'Chornobyl'],
  ['Харків', 'Kharkiv'],
  ['Одеса', 'Odesa'],
  ['Дніпро', 'Dnipro'],
  ['Житомир', 'Zhytomyr'],          // г → h
  // the positional letters, initial and medial
  ['Євген', 'Yevhen'],              // є initial → ye
  ['немає', 'nemaie'],              // є medial  → ie
  ['Юрій', 'Yurii'],                // ю initial → yu, й medial → i
  ['дякую', 'diakuiu'],             // я and ю both medial
  ['Їжак', 'Yizhak'],               // ї initial → yi
  ['твої', 'tvoi'],                 // ї medial  → i
  // the letters with their own rules
  ['щука', 'shchuka'],
  ['ґанок', 'ganok'],               // ґ → g, against г → h above
  ['Згорани', 'Zghorany'],          // зг → zgh
  ['сіль', 'sil'],                  // ь dropped
  ["п'ять", 'piat'],                // apostrophe dropped
  // ordinary vocabulary
  ['перекладачка', 'perekladachka'],
  ['перекладач', 'perekladach'],
  ['вокзал', 'vokzal'],
  ['добрий день', 'dobryi den'],
  ['пані Олено', 'pani Oleno'],
  // case handling
  ['Жук', 'Zhuk'],                  // multi-char romanization keeps title case
  ['ЖУК', 'ZHUK'],                  // an all-caps word goes all caps
  // the examples in the module header
  ['Єва', 'Yeva'],
  ['Ключ', 'Kliuch'],
  ['пів-Європи', 'piv-Yevropy'],    // a hyphenated compound counts each half as a word
  ['п’ять', 'piat'],                // the typographic apostrophe is dropped too
  ['Добрий день, пані!', 'Dobryi den, pani!'],
];

// true means "this may be romanized"; false means it must be refused so the caller writes
// NO reading rather than a wrong one.
const GUARDS = [
  ['Київ', true],
  ['мыло', false],                  // ы is Russian
  ['ёлка', false],                  // ё is Russian
  ['подъезд', false],               // ъ is Russian
  ['это', false],                   // э is Russian
  ['ЭТО', false],                   // … in capitals too
  ['hello', false],                 // not Cyrillic at all
  ['', false],
  [null, false],
  [undefined, false],
];

for (const [uk, want] of CASES) {
  test(`uk ${uk} → ${want}`, () => {
    assert.equal(romanize(uk), want);
  });
}

for (const [text, want] of GUARDS) {
  test(`uk canRomanize(${JSON.stringify(text)}) = ${want}`, () => {
    assert.equal(canRomanize(text), want);
  });
}

test('uk romanize returns an empty string for empty input', () => {
  assert.equal(romanize(''), '');
  assert.equal(romanize(null), '');
  assert.equal(romanize(undefined), '');
});

test('uk romanize passes an unknown letter through, where it is visible', () => {
  assert.equal(romanize('мыло'), 'mыlo');
  assert.equal(romanize('hello'), 'hello');
});

test('uk the class is the default export and a named one', () => {
  assert.equal(UkrainianRomanizer, Named);
  assert.equal(UkrainianRomanizer.romanize('Київ'), 'Kyiv');
  assert.equal(UkrainianRomanizer.canRomanize('мыло'), false);
});
