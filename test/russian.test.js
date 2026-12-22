// Russian: BGN/PCGN, carrying the stress. Every case that returns null is as important as
// every case that returns a reading.

import test from 'node:test';
import assert from 'node:assert/strict';
import RussianRomanizer, { romanize as ru, canRomanize, RussianRomanizer as Named } from 'romanize-strict/russian';

const check = (what, got, want) => test(`ru ${what}`, () => assert.equal(got(), want));

// The stress transfers, and it is the point: the acute distinguishes words outright, so
// the romanization can keep them apart too.
check('за́мок (a castle) keeps its stress', () => ru('за́мок'), 'zámok');
check('замо́к (a lock) keeps its different stress', () => ru('замо́к'), 'zamók');
check('the two do not collapse to one reading', () => ru('за́мок') === ru('замо́к'), false);
check('рабо́таю', () => ru('рабо́таю'), 'rabótayu');
check('the mark lands on the vowel of a glide, not the glide', () => ru('Ко́стя'), 'Kóstya');
check('a monosyllable is correctly unmarked, not refused', () => ru('в'), 'v');
check('unstressed text is transliterated without marks', () => ru('Москва'), 'Moskva');

// positional е — ye at a word start or after a vowel, e elsewhere
check('Ерева́н → Yereván', () => ru('Ерева́н'), 'Yereván');
check('Достое́вский → Dostoyévskiy', () => ru('Достое́вский'), 'Dostoyévskiy');
check('Петербу́рг → Peterbúrg (e inside)', () => ru('Петербу́рг'), 'Peterbúrg');

// ё is o after a hushing consonant, yo elsewhere
check('ещё → yeshcho', () => ru('ещё'), 'yeshcho');
check('чёрный → chornyy', () => ru('чёрный'), 'chornyy');
check('ёлка → yolka', () => ru('ёлка'), 'yolka');

// the familiar spellings BGN/PCGN is chosen for
check('Пушкин → Pushkin', () => ru('Пушкин'), 'Pushkin');
check('Хрущёв → Khrushchov (ё after щ is o)', () => ru('Хрущёв'), 'Khrushchov');
check('борщ → borshch', () => ru('борщ'), 'borshch');
check('ь is dropped: мать → mat', () => ru('мать'), 'mat');
check('an all-capitals word stays capitals: ЖУК → ZHUK', () => ru('ЖУК'), 'ZHUK');
check('punctuation and spaces are kept', () => ru('Да, коне́чно!'), 'Da, konéchno!');

// And what it refuses — null, never a guess. Neither this nor the Ukrainian romanizer will
// quietly romanize the other's text.
check('Ukrainian text is refused', () => ru('Київ'), null);
check('a Ukrainian letter anywhere refuses the string', () => ru('кни́га і стіл'), null);
check('Latin text is refused', () => ru('hello'), null);
check('empty is refused', () => ru(''), null);
check('null is refused', () => ru(null), null);
check('undefined is refused', () => ru(undefined), null);
check('Cyrillic it has no rule for comes back unchanged, which is refused', () => ru('ѣ'), null);

check('canRomanize is true for Russian', () => canRomanize('кни́га'), true);
check('canRomanize is false with a Ukrainian letter', () => canRomanize('Київ'), false);
check('canRomanize is false for Latin', () => canRomanize('hello'), false);
check('canRomanize is false for empty', () => canRomanize(''), false);

test('ru the class is the default export and a named one', () => {
  assert.equal(RussianRomanizer, Named);
  assert.equal(RussianRomanizer.romanize('ёлка'), 'yolka');
  assert.equal(RussianRomanizer.canRomanize('Київ'), false);
});
