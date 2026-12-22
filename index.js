/**
 * romanize-strict: rule-based romanizers that return null instead of guessing.
 *
 *   import { romanize } from 'romanize-strict';
 *   romanize('한국어', 'ko');      // 'hangugeo'
 *   romanize('كتاب', 'ar');       // null: unvowelled, so there is no reading on the page
 *
 * Each language is also its own entry point (romanize-strict/korean, /arabic, …), which
 * is the way to import one language without loading the others.
 */

import { KoreanRomanizer } from './lib/korean.js';
import { ArabicRomanizer } from './lib/arabic.js';
import { HebrewRomanizer } from './lib/hebrew.js';
import { RussianRomanizer } from './lib/russian.js';
import { UkrainianRomanizer } from './lib/ukrainian.js';

// One answer shape for every language: a string, or null when there is no reading to give.
// Korean, Arabic, Hebrew and Russian refuse by themselves. The Ukrainian module passes
// through what it does not know, so here it is asked only when the text is Cyrillic with
// no letter Ukrainian does not have.
const ROMANIZERS = {
  ko: (text) => KoreanRomanizer.romanize(text),
  ar: (text) => ArabicRomanizer.romanize(text),
  he: (text) => HebrewRomanizer.romanize(text),
  ru: (text) => RussianRomanizer.romanize(text),
  uk: (text) => (UkrainianRomanizer.canRomanize(text) ? UkrainianRomanizer.romanize(text) : null),
};

/** The language codes `romanize` accepts. */
const languages = Object.freeze(Object.keys(ROMANIZERS));

/**
 * Romanize `text` by the rules of `lang`.
 *
 * @param {string} text
 * @param {string} lang ko, ar, he, ru or uk; a region is ignored ("ko-KR")
 * @returns {string|null} the romanization, or null when the text does not carry what the
 *          language's rules need. Never a guess.
 * @throws {Error} when the language code is not one of `languages`
 */
function romanize(text, lang) {
  const code = String(lang ?? '').toLowerCase().split(/[-_]/)[0];
  if (!Object.prototype.hasOwnProperty.call(ROMANIZERS, code)) {
    throw new Error(`romanize-strict: unknown language code "${lang}" (known: ${languages.join(', ')})`);
  }
  if (typeof text !== 'string') return null;
  return ROMANIZERS[code](text);
}

export {
  romanize,
  languages,
  KoreanRomanizer,
  ArabicRomanizer,
  HebrewRomanizer,
  RussianRomanizer,
  UkrainianRomanizer,
};
