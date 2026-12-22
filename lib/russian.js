/**
 * Russian Cyrillic → Latin, by BGN/PCGN, and CARRYING THE STRESS.
 *
 * WHY BGN/PCGN. The choice is between a scientific transliteration nobody outside a library
 * uses (ISO 9's Puškin) and the system behind the spellings an English reader has already
 * met — Pushkin, Khrushchev, Moskva, borshch. A romanization that disagrees with every
 * English-language book about Russia teaches a spelling the learner then has to unlearn.
 * Diacritics are dropped (ë → yo, not ë), because this is a reading aid in a learner's
 * vocabulary list, not a library catalogue.
 *
 * AND THIS ONE CAN SUPPLY THE STRESS, WHICH IS THE WHOLE POINT.
 *
 * Ordinary Russian writing does not mark stress, but learner material does — with a
 * combining acute on the stressed vowel of every polysyllabic word — because the stress is
 * unpredictable, it moves inside a paradigm (голова́ but го́ловы) and it distinguishes words
 * outright (за́мок a castle, замо́к a lock).
 *
 * So when the mark is on the page it transfers: рабо́таю → rabótayu. Dropping it would
 * throw away the one thing the source went to trouble to provide, and would make the
 * romanization LESS useful than the Cyrillic it glosses.
 *
 * WHAT IT REFUSES, returning null rather than a guess:
 *
 *   - anything with no Cyrillic in it at all;
 *   - anything carrying a letter Russian does not have — і, ї, є, ґ are Ukrainian, and a
 *     string mixing the two alphabets is an orthography fault. The Ukrainian romanizer
 *     refuses Russian letters for the mirror reason, and between them neither will quietly
 *     romanize the other's text.
 *
 * It does NOT refuse an unstressed word: a monosyllable is correctly unmarked (в, на, я,
 * ты take no mark), so demanding a stress mark would refuse every preposition.
 */

// THE COMBINING ACUTE IS THE STRESS, and it sits AFTER its vowel in the string. So the
// romanizer has to look one character ahead of every vowel, and re-attach the mark to the
// Latin vowel it produced — рабо́таю is р-а-б-о-◌́-т-а-ю, seven letters and a mark.
const STRESS = '́';

// Positional е. BGN/PCGN writes ye at the start of a word and after a vowel, й, ъ or ь,
// and e elsewhere: Ереван → Yerevan, Достоевский → Dostoyevskiy, but Петербург →
// Peterburg. Getting this wrong is what makes a romanization look machine-made.
const YE_TRIGGERS = new Set(Array.from('аеёиоуыэюяйъь'));

// ё IS 'o' AFTER A HUSHING CONSONANT, not 'yo'. ж, ч, ш and щ are already palatal or
// already hard, so the glide ё normally carries is not pronounced after them: ещё is
// yesh-CHO, чёрный chornyy, жёлтый zholtyy. Writing yeshchyo puts in a sound no Russian
// speaker makes, and it is the same kind of positional rule as е → ye/e.
const HUSHING = new Set(Array.from('жчшщ'));

const SINGLE = {
  а: 'a', б: 'b', в: 'v', г: 'g', д: 'd',
  ж: 'zh', з: 'z', и: 'i', й: 'y', к: 'k', л: 'l', м: 'm', н: 'n',
  о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f',
  х: 'kh', ц: 'ts', ч: 'ch', ш: 'sh', щ: 'shch',
  ы: 'y', э: 'e', ю: 'yu', я: 'ya',
  ё: 'yo',   // only ё written as ё: a ё printed as plain е is read as е.
  // ъ and ь carry no sound of their own in a learner's transcription and are DROPPED.
  // That loses a distinction — мать and мат both come out mat — which is a property of
  // BGN/PCGN without diacritics and the same trade Ukrainian makes with ь. The learner's
  // eye is being trained on the Cyrillic; the Latin is a crutch beside it.
  ъ: '', ь: '',
};

const VOWELS = new Set(Array.from('аеёиоуыэюя'));
const RUSSIAN_RE = /[Ѐ-ӿ]/;

// Letters that are Ukrainian and not Russian. A string containing one is not Russian.
const NOT_RUSSIAN = new Set(Array.from('іїєґІЇЄҐ'));

const isRussianLetter = (ch) => /[Ѐ-ӿ]/.test(ch) || ch === STRESS;

function matchCase(roman, source, allCaps) {
  if (!roman) return '';
  if (allCaps) return roman.toUpperCase();
  if (source === source.toLowerCase()) return roman;

  return roman.charAt(0).toUpperCase() + roman.slice(1);
}

function romanizeWord(word) {
  const chars = Array.from(word);
  const letters = chars.filter((c) => /\p{L}/u.test(c));
  const allCaps = letters.length > 1 && letters.every((c) => c === c.toUpperCase());

  let out = '';
  let prevCyrillic = '';
  for (let i = 0; i < chars.length; i += 1) {
    const ch = chars[i];
    if (ch === STRESS) continue;             // handled with its vowel, below
    const lower = ch.toLowerCase();

    let roman;
    if (lower === 'ё') {
      roman = HUSHING.has(prevCyrillic) ? 'o' : 'yo';
    } else if (lower === 'е') {
      // Start of THIS word, which is why the caller splits on non-letters first.
      const initial = prevCyrillic === '';
      roman = initial || YE_TRIGGERS.has(prevCyrillic) ? 'ye' : 'e';
    } else if (Object.prototype.hasOwnProperty.call(SINGLE, lower)) {
      roman = SINGLE[lower];
    } else {
      out += ch;
      continue;
    }

    let piece = matchCase(roman, ch, allCaps);

    // Re-attach the stress to the LAST vowel of the piece produced, not the first
    // character: ю → yu must give yú and not ýu, or the mark lands on a glide.
    if (chars[i + 1] === STRESS && VOWELS.has(lower)) {
      const at = Math.max(...Array.from(piece).map((c, k) => (/[aeiouy]/i.test(c) ? k : -1)));
      if (at >= 0) piece = piece.slice(0, at + 1) + STRESS + piece.slice(at + 1);
    }

    out += piece;
    prevCyrillic = lower;
  }

  return out.normalize('NFC');
}

class RussianRomanizer {
  /**
   * @returns {string|null} the romanization, or null when the text is not Russian this file
   *          can transliterate in full. Never a guess.
   */
  static romanize(text) {
    if (!RussianRomanizer.canRomanize(text)) return null;

    let out = '';
    let buf = '';
    for (const ch of Array.from(String(text).normalize('NFC'))) {
      if (isRussianLetter(ch)) { buf += ch; continue; }
      if (buf) { out += romanizeWord(buf); buf = ''; }
      out += ch;
    }
    if (buf) out += romanizeWord(buf);

    const clean = out.trim();

    return clean && clean !== text ? clean : null;
  }

  /** Is this text Russian Cyrillic that this file can transliterate in full? */
  static canRomanize(text) {
    if (!text || !RUSSIAN_RE.test(text)) return false;

    return !Array.from(String(text)).some((ch) => NOT_RUSSIAN.has(ch));
  }
}

/** Russian Cyrillic to Latin by BGN/PCGN, stress marks kept; null when it is not Russian. */
const romanize = (text) => RussianRomanizer.romanize(text);

/** Is this text Russian Cyrillic that can be transliterated in full? */
const canRomanize = (text) => RussianRomanizer.canRomanize(text);

export { RussianRomanizer, romanize, canRomanize };
export default RussianRomanizer;
