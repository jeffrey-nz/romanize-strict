/**
 * Ukrainian Cyrillic → Latin, by the UKRAINIAN NATIONAL TRANSLITERATION — Cabinet of Ministers
 * resolution No. 55 of 27 January 2010, the system used for passports, road signs, maps and the
 * spellings an English reader has already met: Kyiv, Lviv, Zaporizhzhia, Chornobyl.
 *
 * WHY THIS STANDARD AND NOT A PRONUNCIATION SCHEME. Ukrainian orthography is close to phonemic:
 * one letter is one sound, every vowel is written, and stress is the only thing a reader cannot
 * recover (and stress is unmarked in Ukrainian writing, so NO transliteration can supply it).
 *
 * Given that, the choice is between a scientific transliteration nobody outside a library uses and
 * the national system the learner will see on the platform sign at Lviv station. The learner wins:
 * a romanization that disagrees with every sign in the country teaches a spelling they then have
 * to unlearn.
 *
 * WHAT THAT COSTS, STATED PLAINLY. The national system is positional, not one-to-one:
 *
 *   - є, ї, й, ю, я are ye, yi, y, yu, ya at the START of a word and ie, i, i, iu, ia inside it.
 *     So Єва → Yeva but Київ → Kyiv; Юрій → Yurii but Ключ → Kliuch.
 *   - зг → zgh, so that Згорани → Zghorany stays distinct from ж → zh.
 *   - ь (the soft sign) and the apostrophe are DROPPED. сіль → sil, п'ять → piat.
 *
 * The last one loses information: сіль and силь would both come out sil. That is a property of the
 * standard, not a bug here, and it is the right trade because the learner's eye is being trained
 * on the Cyrillic, with the Latin only as a crutch beside it.
 *
 * AND IT IS EXACTLY DERIVABLE: every sound is on the page, so nothing here guesses, and nothing
 * here returns a guess.
 */

// THE POSITIONAL LETTERS. First form is word-initial, second is everywhere else.
const POSITIONAL = {
  'є': ['ye', 'ie'],
  'ї': ['yi', 'i'],
  'й': ['y', 'i'],
  'ю': ['yu', 'iu'],
  'я': ['ya', 'ia'],
};

const SINGLE = {
  'а': 'a',
  'б': 'b',
  'в': 'v',
  'г': 'h',      // h, NOT g. г is /ɦ/ in Ukrainian; writing it g is the single most common
  //                mistake in English-language Ukrainian material and it collides with ґ.
  'ґ': 'g',      // the rare hard /g/: ґанок, ґудзик
  'д': 'd',
  'е': 'e',
  'ж': 'zh',
  'з': 'z',
  'и': 'y',      // и is y and і is i — the two must stay apart
  'і': 'i',
  'к': 'k',
  'л': 'l',
  'м': 'm',
  'н': 'n',
  'о': 'o',
  'п': 'p',
  'р': 'r',
  'с': 's',
  'т': 't',
  'у': 'u',
  'ф': 'f',
  'х': 'kh',
  'ц': 'ts',
  'ч': 'ch',
  'ш': 'sh',
  'щ': 'shch',
  'ь': '',       // the soft sign is dropped by the standard
};

// Letters that are NOT Ukrainian. Listed so that canRomanize can refuse a string that
// carries one; romanize itself passes a stray one through unchanged, where it is visible
// in the output instead of being transliterated as if it belonged.
const NOT_UKRAINIAN = new Set(['ы', 'ъ', 'э', 'ё', 'Ы', 'Ъ', 'Э', 'Ё']);

const isUkrainianLetter = (ch) => {
  const lower = ch.toLowerCase();
  return Object.prototype.hasOwnProperty.call(SINGLE, lower)
    || Object.prototype.hasOwnProperty.call(POSITIONAL, lower)
    || lower === 'ʼ' || lower === '’' || lower === "'";
};

// Match the case of the source letter onto a multi-character romanization: Ж → Zh, not ZH,
// unless the whole word is capitals (ЖУК → ZHUK).
const matchCase = (roman, sourceChar, allCaps) => {
  if (!roman) return '';
  if (sourceChar === sourceChar.toLowerCase()) return roman;
  if (allCaps) return roman.toUpperCase();
  return roman.charAt(0).toUpperCase() + roman.slice(1);
};

function romanizeWord(word) {
  const chars = Array.from(word);
  const letters = chars.filter((c) => /\p{L}/u.test(c));
  const allCaps = letters.length > 1 && letters.every((c) => c === c.toUpperCase());

  let out = '';
  let i = 0;
  while (i < chars.length) {
    const ch = chars[i];
    const lower = ch.toLowerCase();

    // The apostrophe marks a hard consonant before я/ю/є/ї and is dropped, like ь.
    if (lower === "'" || lower === '’' || lower === 'ʼ') { i += 1; continue; }

    // зг → zgh, BEFORE з is taken on its own, so Згорани does not become Zhorany.
    if (lower === 'з' && i + 1 < chars.length && chars[i + 1].toLowerCase() === 'г') {
      out += matchCase('zgh', ch, allCaps);
      i += 2;
      continue;
    }

    if (Object.prototype.hasOwnProperty.call(POSITIONAL, lower)) {
      // "Start of a word" means start of THIS word, which is why the caller splits on
      // non-letters before calling in. A hyphenated compound counts each half: пів-Європи.
      const initial = out === '';
      out += matchCase(POSITIONAL[lower][initial ? 0 : 1], ch, allCaps);
      i += 1;
      continue;
    }

    if (Object.prototype.hasOwnProperty.call(SINGLE, lower)) {
      out += matchCase(SINGLE[lower], ch, allCaps);
      i += 1;
      continue;
    }

    out += ch;
    i += 1;
  }
  return out;
}

class UkrainianRomanizer {
  /**
   * @returns {string} the romanization, or '' for empty input. Never a guess: a character this
   *          does not know is passed through unchanged so that it is visible.
   */
  static romanize(text) {
    if (!text) return '';
    let out = '';
    let buf = '';
    for (const ch of Array.from(text)) {
      if (isUkrainianLetter(ch)) { buf += ch; continue; }
      if (buf) { out += romanizeWord(buf); buf = ''; }
      out += ch;
    }
    if (buf) out += romanizeWord(buf);
    return out;
  }

  /**
   * Is this text Ukrainian Cyrillic that this file can transliterate in full?
   *
   * A caller that wants null rather than a partial reading asks this first. The way a partial
   * reading arises is a Russian letter in the string — ы, ъ, э or ё — which is an orthography
   * fault in Ukrainian text, so it is refused here rather than romanized around.
   */
  static canRomanize(text) {
    if (!text || !/[Ѐ-ӿ]/.test(text)) return false;
    return !Array.from(text).some((ch) => NOT_UKRAINIAN.has(ch));
  }
}

/** Ukrainian Cyrillic to Latin by the 2010 national standard; unknown characters pass through. */
const romanize = (text) => UkrainianRomanizer.romanize(text);

/** Is this text Ukrainian Cyrillic that can be transliterated in full? */
const canRomanize = (text) => UkrainianRomanizer.canRomanize(text);

export { UkrainianRomanizer, romanize, canRomanize };
export default UkrainianRomanizer;
