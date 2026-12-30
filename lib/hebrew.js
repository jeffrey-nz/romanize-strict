/**
 * Romanize FULLY POINTED Hebrew, and refuse anything else.
 *
 * THE REFUSAL IS THE POINT, as it is for Arabic: substituting letter for letter in a script
 * that does not write its vowels can only produce consonant soup. Unpointed ספר is sefer,
 * safar, sapar, sapir or sfar depending on marks that are not on the page.
 *
 * Fully POINTED Hebrew is a different problem and a tractable one: every vowel is written,
 * so the transcription is derivable. That is the case of textbooks, children's books,
 * prayer books and flashcards written with niqqud on every word.
 *
 * ISRAELI PRONUNCIATION, NOT ACADEMIC TRANSLITERATION. This follows the mouth and not the
 * manuscript:
 *
 *   - א and ע are SILENT. They carry their vowel and add no consonant: אֲנִי → ani,
 *     עֲבוֹדָה → avoda. An academic scheme writes ʾ and ʿ; a learner reading "ʿavoda" learns
 *     a sound modern Hebrew does not make.
 *   - ח and כ (without dagesh) are both kh; ט and ת are both t; כּ and ק are both k; ב
 *     without dagesh and ו are both v. These mergers ARE Israeli Hebrew. Keeping them
 *     apart would be transliterating the spelling the learner can already see.
 *   - NO GEMINATION. A dagesh in בּ כּ פּ chooses the plosive (b, k, p over v, kh, f); a
 *     doubling dagesh elsewhere is not pronounced in Israeli Hebrew, so אַתָּה is ata and
 *     not attah.
 *
 * THE SHEVA IS THE ONLY REAL DECISION, because it is sometimes a vowel and sometimes
 * nothing, and the classical rules are longer than this file. These cases cover a learner's
 * vocabulary:
 *
 *   1. WORD-FINAL sheva is silent.                      אַתְּ → at
 *   2. Sheva on a letter carrying DAGESH is vocal.      הַמְּנַהֶלֶת → hamenahelet
 *      (the article doubles the next letter, and Israeli speech sounds that e)
 *   3. Sheva on the FIRST letter of a word is vocal.    תְּמָרִים → temarim
 *   4. Anything else is silent.                         יִשְׁמֹר → yishmor
 *
 * Rule 1 is checked before rule 2 on purpose: אַתְּ carries both a dagesh and a final sheva,
 * and sounding it would give "ate".
 *
 * A FURTIVE PATACH IS SAID BEFORE ITS LETTER. A patach under the last letter of a word, when
 * that letter is ח, ע or a sounded ה (הּ, with a mappiq), is written under it and said ahead of
 * it: רוּחַ → ruakh, גָּבוֹהַּ → gavoah. Anywhere else a patach follows its letter: חַם → kham.
 *
 * WHAT IT DELIBERATELY DOES NOT DO: qamats qatan (a qamats that is o rather than a, as in
 * כָּל → kol) needs the stress and the syllable shape to detect and is wrong often enough
 * either way; it is left as a. Nor does it mark stress, because Hebrew does not write it.
 */

const DAGESH = 'ּ';
const SIN_DOT = 'ׂ';
const SHEVA = 'ְ';
const PATACH = 'ַ';
const MAQAF = '־';

// GERESH AND GERSHAYIM ARE PART OF THE WORD, NOT A BREAK IN IT. דו״ח (a report) is
// written with ״ inside it, and ׳ marks a Hebrew numeral or a foreign sound. Neither is
// a Hebrew LETTER, so a splitter that cuts on non-letters cuts דּוֹ״ח into "דּוֹ" and "ח" —
// and that second piece, a lone unpointed ח, is then correctly refused as unpointed, which
// refuses the whole phrase. They join the word and are then skipped, having no sound of
// their own: הַדּוֹ״ח → hadokh.
const WORD_PUNCT = new Set(['׳', '״']);
const GERESH = '׳';

// A GERESH AFTER THESE LETTERS IS A DIFFERENT SOUND, the one Hebrew borrowed letters for:
// צֶ׳ק is "chek" (a cheque), ג׳ is j, ז׳ is zh. Read as plain letters they come out "tsek",
// which is not a word. A geresh after any other letter (a numeral, ת׳ for th) changes
// nothing a learner would say.
const GERESH_SOUNDS = { 'צ': 'ch', 'ץ': 'ch', 'ג': 'j', 'ז': 'zh' };

const HEBREW_LETTER = /[א-ת]/;
const HEBREW_RE = /[א-ת]/;
const MARK = /[֑-ׇ]/;

// Every niqqud that is a vowel. A mark not in here (dagesh, the shin/sin dots, rafe,
// cantillation) is not a vowel and must not be read as one.
const VOWELS = {
  'ַ': 'a',   // patach
  'ָ': 'a',   // qamats
  'ֵ': 'e',   // tsere
  'ֶ': 'e',   // segol
  'ִ': 'i',   // hiriq
  'ֹ': 'o',   // holam
  'ֺ': 'o',   // holam haser for vav
  'ֻ': 'u',   // qubuts
  'ֲ': 'a',   // hataf patach
  'ֱ': 'e',   // hataf segol
  'ֳ': 'o',   // hataf qamats
};

// Consonants. A pair is [with dagesh, without]; a single string is both.
const CONSONANTS = {
  'א': '', 'ע': '',                      // silent: they carry a vowel and nothing else
  'ב': ['b', 'v'],
  'ג': 'g', 'ד': 'd', 'ה': 'h',
  'ו': ['v', 'v'],
  'ז': 'z', 'ח': 'kh', 'ט': 't', 'י': 'y',
  'כ': ['k', 'kh'], 'ך': ['k', 'kh'],
  'ל': 'l', 'מ': 'm', 'ם': 'm', 'נ': 'n', 'ן': 'n',
  'ס': 's',
  'פ': ['p', 'f'], 'ף': ['p', 'f'],
  'צ': 'ts', 'ץ': 'ts', 'ק': 'k', 'ר': 'r',
  'ש': 'sh',                             // overridden by the sin dot, below
  'ת': 't',
};

/** The marks attached to the letter at `i`, as a string. */
function marksAt(chars, i) {
  let out = '';
  // Through a geresh, too: it is written either side of the vowel (צֶ׳ק and צ׳ֶק), and
  // stopping at it would lose the vowel in the second spelling.
  for (let k = i + 1; k < chars.length && (MARK.test(chars[k]) || chars[k] === GERESH); k += 1) {
    if (chars[k] !== GERESH) out += chars[k];
  }

  return out;
}

/** Does a geresh follow the letter at `i` (before the next letter)? */
function hasGeresh(chars, i) {
  for (let k = i + 1; k < chars.length && (MARK.test(chars[k]) || chars[k] === GERESH); k += 1) {
    if (chars[k] === GERESH) return true;
  }

  return false;
}

function consonantOf(letter, marks, geresh = false) {
  if (geresh && GERESH_SOUNDS[letter]) return GERESH_SOUNDS[letter];
  if (letter === 'ש') return marks.includes(SIN_DOT) ? 's' : 'sh';
  const spec = CONSONANTS[letter];
  if (spec === undefined) return null;
  if (Array.isArray(spec)) return marks.includes(DAGESH) ? spec[0] : spec[1];

  return spec;
}

/** Is this vav the vowel u or o — shuruk or holam male — rather than the consonant v? */
function isVavVowel(marks) {
  if (marks.includes(SHEVA)) return false;
  if (marks.includes('ֹ') || marks.includes('ֺ')) return true;

  return marks.includes(DAGESH) && vowelOf(marks) === null;
}

function vowelOf(marks) {
  for (const m of Array.from(marks)) {
    if (VOWELS[m] !== undefined) return VOWELS[m];
  }

  return null;
}

/** Is the patach on this last letter furtive: ח, ע or הּ, sounded before the letter? */
function isFurtive(letter, marks) {
  if (!marks.includes(PATACH)) return false;

  return letter === 'ח' || letter === 'ע' || (letter === 'ה' && marks.includes(DAGESH));
}

/**
 * @returns {string|null} the word romanized, or null when it carries no vowel marks at all
 *          and so cannot be read off the page.
 */
function romanizeWord(word) {
  const chars = Array.from(word);
  const letters = chars.map((c, i) => (HEBREW_LETTER.test(c) ? i : -1)).filter((i) => i >= 0);
  if (!letters.length) return word;

  // ALL OR NOTHING, as Arabic does it: a word with letters but no vowels is unpointed,
  // and a letter-for-letter guess at it is consonant soup.
  //
  // AND THE VAV IS ITSELF A VOWEL HALF THE TIME. הוּא, רוּת and מוּל carry no niqqud on
  // any CONSONANT — their only vowel is the shuruk, a dagesh inside the vav — so counting
  // vowel marks alone would read them as unpointed. וֹ (holam male) is the same shape. A
  // word is pointed if any letter yields a vowel, and the vav yields one.
  //
  // A ONE-LETTER WORD UNDER A SHEVA IS A BOUND PREFIX written apart — "מַגִּיעַ לְ-"
  // ("arrives at …") — and its sheva is the vowel e. Refusing it would refuse the whole
  // phrase.
  const lonePrefix = letters.length === 1 && marksAt(chars, letters[0]).includes(SHEVA);
  const hasVowel = lonePrefix || letters.some((i, n) => vowelOf(marksAt(chars, i)) !== null
    || (chars[i] === 'ו' && n > 0 && isVavVowel(marksAt(chars, i))));
  if (!hasVowel) return null;

  let out = '';
  for (let n = 0; n < letters.length; n += 1) {
    const i = letters[n];
    const letter = chars[i];
    const marks = marksAt(chars, i);
    const isFirst = n === 0;
    const isLast = n === letters.length - 1;

    const vowel = vowelOf(marks);
    const sheva = marks.includes(SHEVA);

    // A FINAL ה OR א WITH NO VOWEL OF ITS OWN IS SILENT: תּוֹרָה → tora, הִיא → hi.
    if (isLast && (letter === 'ה' || letter === 'א') && !vowel) continue;

    // וֹ and וּ are the vowel o and u, not the consonant v — but only when the vav has no
    // vowel of its own before them. A vav that opens a syllable (וְ־, וָ) is a consonant.
    if (letter === 'ו' && !isFirst && isVavVowel(marks)) {
      out += marks.includes('ֹ') || marks.includes('ֺ') ? 'o' : 'u';
      continue;
    }

    // A י after a hiriq is that vowel written long, not a second consonant: אִי → i.
    if (letter === 'י' && !vowel && !sheva && n > 0 && out.endsWith('i')) continue;

    // A DOUBLED YOD IS ONE y. Modern spelling writes consonantal y as יי, so בְּלַיְיב
    // ("live") is belayv; reading both gives "belayyv".
    if (letter === 'י' && !vowel && n > 0 && chars[letters[n - 1]] === 'י'
      && !vowelOf(marksAt(chars, letters[n - 1]))) continue;

    const consonant = consonantOf(letter, marks, hasGeresh(chars, i));
    if (consonant === null) { out += letter; continue; }
    if (isLast && !isFirst && isFurtive(letter, marks)) { out += vowel + consonant; continue; }
    out += consonant;

    if (vowel) { out += vowel; continue; }
    if (sheva && (lonePrefix || (!isLast && (isFirst || marks.includes(DAGESH))))) out += 'e';
  }

  return out;
}

class HebrewRomanizer {
  /**
   * @returns {string|null} the romanization, or null when the text is not Hebrew, is not
   *          pointed, or romanizes to nothing. Never a guess.
   */
  static romanize(text) {
    if (!text || !HEBREW_RE.test(text)) return null;

    const chars = Array.from(HebrewRomanizer._asciiMarks(String(text).normalize('NFC')));
    const pieces = [];
    let buf = '';
    for (const ch of chars) {
      if (HEBREW_LETTER.test(ch) || MARK.test(ch) || WORD_PUNCT.has(ch)) {
        if (ch === MAQAF) { pieces.push(buf, '-'); buf = ''; continue; }
        buf += ch;
        continue;
      }
      pieces.push(buf, ch);
      buf = '';
    }
    pieces.push(buf);

    let out = '';
    let sawHebrew = false;
    for (const piece of pieces) {
      if (!piece) continue;
      if (!HEBREW_LETTER.test(piece)) { out += piece; continue; }
      sawHebrew = true;
      const roman = romanizeWord(piece);
      // ALL OR NOTHING per string: half a romanized phrase, with the unpointed words left
      // in Hebrew, is worse than none — it reads as though those words have no reading.
      if (roman === null) return null;
      out += roman;
    }

    const clean = out.replace(/\s+/g, ' ').trim();

    return sawHebrew && clean ? clean : null;
  }

  /**
   * Typed geresh and gershayim as the real marks. Typed text often writes them with the
   * keyboard's ' and " (צֶ'ק, דַּ"שׁ), and as a quote or apostrophe they split the word — the
   * last piece, a lone letter with no vowel, then refuses the whole phrase. Only touched
   * where they sit inside Hebrew: after a letter (and its marks) for ', and between two
   * letters for ".
   */
  static _asciiMarks(text) {
    return text
      .replace(/([א-ת][֑-ׇ]*)['’]/g, '$1׳')
      .replace(/([א-ת][֑-ׇ]*)"(?=[א-ת])/g, '$1״');
  }

  /** Is this text pointed Hebrew this file can read off the page? */
  static canRomanize(text) {
    return HebrewRomanizer.romanize(text) !== null;
  }
}

/** Fully pointed Hebrew to Latin, Israeli pronunciation; null when any word is unpointed. */
const romanize = (text) => HebrewRomanizer.romanize(text);

/** Is this text pointed Hebrew that can be read off the page? */
const canRomanize = (text) => HebrewRomanizer.canRomanize(text);

export { HebrewRomanizer, romanize, canRomanize };
export default HebrewRomanizer;
