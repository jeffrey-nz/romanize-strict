import {
  letters, diacritics, sunLetters, shortVowels, punctuation, fixedWords,
} from './arabic-phonetics.js';

/**
 * Romanize FULLY VOWELLED Arabic, and refuse anything else.
 *
 * THE REFUSAL IS THE POINT. Substituting letter for letter in a script that does not write its
 * short vowels can only produce consonant soup: سورة comes out "swra". Dictionary headwords,
 * news text and most running prose are unvowelled, and for those there is no reading on the
 * page to transliterate.
 *
 * Fully vowelled Arabic is a different problem and an easy one: every vowel is on the page, so
 * the transliteration is deterministic. That is the case of textbooks, children's books and
 * flashcards written with full tashkīl. So `romanize` returns null unless every word actually
 * carries short vowels, and a caller should treat null as "no reading available" rather than
 * as an error.
 *
 * What the rules get right that plain letter substitution gets wrong:
 *
 *     السَّلَامُ    as-salāmu     the article assimilates; the shadda doubles the right letter
 *     أَهْلًا       ʾahlan        hamza is a consonant; the alif after tanwīn is silent
 *     مُدَرِّسَة    mudarrisah    shadda doubles; tāʾ marbūṭa in pause is h
 *     أُمّ         ʾumm          a word-final shadda still doubles
 *     كِتَاب       kitāb         long vowels are recognised as long
 *     مَحَطَّةُ      maḥaṭṭatu     tāʾ marbūṭa carrying a vowel is t
 *     اللهِ        allāhi        the name of God is looked up
 *     الَّذِي       alladhī       a shadda on the article's ل is the relative pronoun
 *     وَاسْمُ       wasmu         hamzat al-waṣl after a prefix is silent
 */

const ARABIC_RE = /[؀-ۿ]/;
const SHADDA = 'ّ';
const SUKUN = 'ْ';
const TATWEEL = 'ـ';

// ا, و and ي are consonants that BECOME a long vowel after the matching short one: fatḥa+alif
// is ā, ḍamma+wāw is ū, kasra+yāʾ is ī. After any other vowel they stay consonants, which is
// what makes عَلَيْكُم "ʿalaykum" (fatḥa + yāʾ = the diphthong ay) rather than "ʿalīkum".
const CARRIERS = {
  ا: { after: 'a', long: 'ā', consonant: '' },
  و: { after: 'u', long: 'ū', consonant: 'w' },
  ي: { after: 'i', long: 'ī', consonant: 'y' },
  ى: { after: 'a', long: 'ā', consonant: 'ā' }, // alif maqṣūra is always long
};

const VOWELS = new Set(['a', 'i', 'u']);

class ArabicRomanizer {
  /**
   * @param {object} [options]
   * @param {boolean} [options.legacy] reproduce an earlier, simpler rule set — tāʾ marbūṭa
   *        always "h" ("maḥaṭṭahu"), اللهِ "al-lhi", الَّذِي "al-dhī", وَاسْمُ "wāsmu".
   *        ONLY for recognising readings that rule set wrote, so that stored readings can be
   *        told apart from hand-written ones and replaced.
   * @returns {string|null} the romanization, or null when the text is not Arabic, carries no
   *          short vowels, or romanizes to nothing.
   */
  static romanize(text, options = {}) {
    if (!text || !ARABIC_RE.test(text)) return null;

    const words = String(text).split(/(\s+)/);
    let sawArabic = false;

    const out = words.map((chunk) => {
      if (!ARABIC_RE.test(chunk)) return chunk;
      sawArabic = true;
      const word = ArabicRomanizer._word(chunk, options);
      return word === null ? null : word;
    });

    // ALL OR NOTHING per string. Half a romanized sentence, with the unvowelled words left in
    // Arabic, reads as a fault rather than as an aid — and the caller cannot tell it apart from
    // a real reading.
    if (!sawArabic || out.some((w) => w === null)) return null;

    const clean = out.join('').replace(/\s+/g, ' ').trim();
    return clean || null;
  }

  /** Does this word carry the short vowels that make it transliterable? */
  static isVocalised(word) {
    if (!ARABIC_RE.test(word)) return false;
    const arabicLetters = [...word].filter((c) => c in letters || c in CARRIERS);
    // A one-letter particle (وَ, لِ) is still vowelled, but a bare single letter with no mark is
    // not; requiring one short vowel covers both.
    if (!arabicLetters.length) return false;
    return [...word].some((c) => shortVowels.has(c));
  }

  static _word(word, options = {}) {
    const stripped = word.replace(new RegExp(TATWEEL, 'g'), '');

    // PEEL PUNCTUATION OFF BOTH ENDS FIRST. Splitting on whitespace leaves "لا،" as one chunk,
    // and both the fixed-word lookup and the vowelled test have to see the bare word.
    const outer = /^([^\p{L}\p{M}]*)(.*?)([^\p{L}\p{M}]*)$/su.exec(stripped);
    const lead = ArabicRomanizer._punctuation(outer[1]);
    const core = outer[2];
    const trail = ArabicRomanizer._punctuation(outer[3]);

    if (Object.prototype.hasOwnProperty.call(fixedWords, core)) {
      return lead + fixedWords[core] + trail;
    }

    // THE NAME OF GOD has one reading, and its spelling defeats the letter rules: the
    // dagger alif and the shadda are routinely left off even in vowelled text, so by the
    // letter rules اللهِ is "al-lhi", وَاللَّهِ "wālllahi" and حَيَّاكَ اللَّهُ "ḥayyāka al-lahu"
    // — in the greetings a learner meets first. Like لا it is looked up rather than spelled out.
    const allah = options.legacy ? null : ArabicRomanizer._allah(core);
    if (allah) return lead + allah + trail;

    const chars = [...core];
    if (!ArabicRomanizer.isVocalised(core)) return null;

    const out = [];
    let lastVowel = null; // the short vowel emitted last, for long-vowel and diphthong decisions
    let pendingSilentAlif = false; // tanwīn swallows the alif that follows it

    let i = 0;
    // A sun letter's shadda is SPENT ON THE ARTICLE: "ash-" already carries one of the two
    // shīns, so doubling it again in the loop gives "ash-shshams".
    let shaddaSpentAt = -1;
    const prefixed = options.legacy ? null : ArabicRomanizer._prefixedWasl(chars);
    const article = prefixed ? null : ArabicRomanizer._article(chars, options);
    if (prefixed) {
      out.push(prefixed.text);
      i = prefixed.next;
      if (prefixed.spentShadda) shaddaSpentAt = i;
      lastVowel = null;
    } else if (article) {
      out.push(article.text);
      i = article.next;
      if (article.spentShadda) shaddaSpentAt = i;
      lastVowel = null;
    }

    for (; i < chars.length; i += 1) {
      const c = chars[i];

      if (c === SHADDA || c in diacritics) continue; // consumed with their consonant

      if (c in CARRIERS) {
        const carrier = CARRIERS[c];
        const marks = ArabicRomanizer._marks(chars, i);

        if (pendingSilentAlif && (c === 'ا' || c === 'ى')) {
          pendingSilentAlif = false;
          continue;
        }
        pendingSilentAlif = false;

        // A carrier with its own short vowel is a consonant carrying that vowel (وَلَد "walad"),
        // never a long vowel — a long vowel is by definition unmarked.
        const hasOwnVowel = marks.vowel !== null && marks.vowel !== '';
        if (!hasOwnVowel && lastVowel === carrier.after && out.length) {
          out[out.length - 1] = carrier.long;
          lastVowel = null;
          i = marks.next;
          continue;
        }

        if (c === 'ا' && !out.length) {
          // WORD-INITIAL ALIF IS A SEAT, NOT A SOUND: اِسْم is "ism". Its vowel is emitted and
          // the alif itself is silent. Where the hamza is written (أ, إ) it is a letter and is
          // handled below instead.
          if (marks.vowel) {
            out.push(marks.vowel);
            lastVowel = VOWELS.has(marks.vowel) ? marks.vowel : null;
          }
          i = marks.next;
          continue;
        }

        const cons = carrier.consonant;
        if (cons) {
          out.push(marks.shadda && i !== shaddaSpentAt ? cons + cons : cons);
        }
        if (marks.vowel) {
          out.push(marks.vowel);
          lastVowel = VOWELS.has(marks.vowel) ? marks.vowel : null;
          if (marks.vowel.length === 2) pendingSilentAlif = true; // a tanwīn
        } else {
          lastVowel = null;
        }
        i = marks.next;
        continue;
      }

      if (c in letters) {
        const marks = ArabicRomanizer._marks(chars, i);
        pendingSilentAlif = false;
        // TĀʾ MARBŪṬA IS t WHEN IT CARRIES A VOWEL. It is "h" only in pause, with no vowel
        // or a sukūn: مُدَرِّسَة "mudarrisah". Once the case ending is written on it the t is
        // pronounced — مَحَطَّةُ "maḥaṭṭatu", بِسُرْعَةٍ "bisurʿatin" — where a table with one
        // value for it would give "maḥaṭṭahu" and "bisurʿahin".
        const cons = c === 'ة' && marks.vowel && !options.legacy ? 't' : letters[c];
        const double = marks.shadda && cons !== 'ʾā' && i !== shaddaSpentAt;
        out.push(double ? cons + cons : cons);
        if (marks.vowel) {
          out.push(marks.vowel);
          lastVowel = VOWELS.has(marks.vowel) ? marks.vowel : null;
          if (marks.vowel.length === 2) pendingSilentAlif = true;
        } else {
          lastVowel = cons === 'ʾā' ? null : lastVowel && '';
          if (!marks.vowel) lastVowel = null;
        }
        i = marks.next;
        continue;
      }

      if (c in punctuation) out.push(punctuation[c]);
      else if (!ARABIC_RE.test(c)) out.push(c); // digits, Latin
    }

    return lead + out.join('') + trail;
  }

  /**
   * الله and its prefixed forms, with the case vowel when one is written: اللَّهُ "allāhu",
   * لِلَّهِ "lillāhi", وَاللَّهِ "wallāhi", بِاللَّهِ "billāhi". Null for any other word.
   */
  static _allah(core) {
    const chars = [...core];
    const bare = chars.filter((c) => !(c in diacritics) && c !== SHADDA).join('');
    if (bare === 'اللهم') return 'allāhumma'; // the vocative, "O God"
    if (!/^(?:[وفب]?ا)?لله$/.test(bare)) return null; // الله والله فالله بالله لله

    // The vowel on the final ه is the case ending, if written.
    const last = chars.lastIndexOf('ه');
    const caseVowel = ArabicRomanizer._marks(chars, last).vowel || '';
    if (bare === 'لله') return `lillāh${caseVowel}`;
    const prefix = bare.length === 5 ? { و: 'wa', ف: 'fa', ب: 'bi' }[bare[0]] : '';
    // After a prefix the article's alif is silent and its vowel is the prefix's:
    // wa + allāh is "wallāh", not "waallāh".
    return prefix ? `${prefix}llāh${caseVowel}` : `allāh${caseVowel}`;
  }

  /**
   * A one-letter prefix (وَ فَ بِ لِ كَ) before HAMZAT AL-WAṢL — an alif that is written but
   * not said. وَاسْمُ is "wasmu", not "wāsmu"; وَالْكِتَابُ is "wal-kitābu"; بِالشَّمْسِ is
   * "bish-shamsi". Read as a long vowel, the alif after the prefix's fatḥa gave "wā-". It is
   * waṣl, not a long ā, exactly when the letter after it has no vowel of its own (a sukūn,
   * or the article's bare ل) or is the shadda-ed ل of الَّذِي; وَاحِد "wāḥid" keeps its ā.
   *
   * @returns {{text: string, next: number, spentShadda: boolean}|null}
   */
  static _prefixedWasl(chars) {
    const PREFIX = { و: 'w', ف: 'f', ب: 'b', ل: 'l', ك: 'k' };
    if (chars.length < 4 || !(chars[0] in PREFIX)) return null;
    const p = ArabicRomanizer._marks(chars, 0);
    if (!p.vowel || !VOWELS.has(p.vowel) || p.shadda) return null;
    const j = p.next + 1;
    if (chars[j] !== 'ا') return null;
    const alif = ArabicRomanizer._marks(chars, j);
    if (alif.vowel !== null || alif.shadda) return null;
    const k = alif.next + 1;
    if (!(chars[k] in letters || chars[k] in CARRIERS)) return null;
    const after = ArabicRomanizer._marks(chars, k);
    const lead = PREFIX[chars[0]] + p.vowel;

    if (chars[k] === 'ل' && (after.vowel === '' || after.vowel === null) && !after.shadda) {
      const article = ArabicRomanizer._article(chars.slice(j));
      if (!article) return null;
      // "al-" loses its a to the prefix's vowel: wa + al-kitāb → "wal-kitāb".
      return { text: lead + article.text.slice(1), next: j + article.next, spentShadda: article.spentShadda };
    }
    if (after.vowel === '' || (chars[k] === 'ل' && after.shadda)) {
      return { text: lead, next: k, spentShadda: false };
    }
    return null;
  }

  /** Arabic punctuation, mapped to its Latin equivalent; anything else is kept as it is. */
  static _punctuation(run) {
    return [...(run || '')].map((c) => punctuation[c] ?? c).join('');
  }

  /**
   * The shadda and vowel sitting on the letter at `i`, and the index of the last character they
   * occupy. Shadda always precedes the vowel it shares a letter with.
   */
  static _marks(chars, i) {
    let j = i + 1;
    let shadda = false;
    let vowel = null;

    while (j < chars.length) {
      const c = chars[j];
      if (c === SHADDA) {
        shadda = true;
        j += 1;
        continue;
      }
      if (c === SUKUN) {
        vowel = '';
        j += 1;
        continue;
      }
      if (c in diacritics && diacritics[c] !== null) {
        vowel = diacritics[c];
        j += 1;
        continue;
      }
      break;
    }

    return { shadda, vowel, next: j - 1 };
  }

  /**
   * The definite article at the head of a word, if there is one.
   *
   *   moon letter  اَلْقَمَر  →  "al-" + qamar
   *   sun letter   اَلشَّمْس  →  "ash-" + shams   (the ل assimilates; the sun letter takes a shadda)
   *
   * @returns {{text: string, next: number}|null} `next` is the index of the letter after the
   *          article — the sun letter itself, whose shadda has already been spent on the "ash-".
   */
  static _article(chars, options = {}) {
    let i = 0;
    if (chars[i] !== 'ا' && chars[i] !== 'أ') return null;
    i += 1;
    while (i < chars.length && (chars[i] in diacritics || chars[i] === SHADDA)) i += 1; // اَ
    if (chars[i] !== 'ل') return null;
    // A SHADDA ON THIS ل MEANS IT IS NOT THE ARTICLE'S: الَّذِي, الَّتِي, الَّذِينَ are written
    // with one doubled lām, "alladhī". Taking it as al- + ذ gives "al-dhī". The a is the
    // alif's; the loop doubles the ل.
    if (!options.legacy && ArabicRomanizer._marks(chars, i).shadda) return { text: 'a', next: i, spentShadda: false };
    i += 1;
    while (i < chars.length && (chars[i] in diacritics || chars[i] === SHADDA)) i += 1; // لْ
    const next = chars[i];
    if (!next || !(next in letters || next in CARRIERS)) return null;

    // THE SHADDA IS THE PROOF. A sun letter after the article always carries one in vowelled
    // text, so it is what distinguishes اَلشَّمْس from a ل that happens to precede a sun letter
    // for some other reason. Without it, treat the word as taking the plain article.
    //
    // Ask _marks rather than testing chars[i + 1]: THE MARKS COME IN EITHER ORDER. Canonical
    // Arabic puts shadda before the vowel, but real text often writes the vowel first, and
    // testing only the next character reads السَّلَامُ as taking the plain article, giving
    // "al-ssalāmu".
    if (sunLetters.has(next) && ArabicRomanizer._marks(chars, i).shadda) {
      return { text: 'a' + (letters[next] || '') + '-', next: i, spentShadda: true };
    }
    return { text: 'al-', next: i, spentShadda: false };
  }
}

/** Fully vowelled Arabic to Latin; null when any word lacks its short vowels. */
const romanize = (text, options) => ArabicRomanizer.romanize(text, options);

/** Does this word carry the short vowels that make it transliterable? */
const isVocalised = (word) => ArabicRomanizer.isVocalised(word);

export { ArabicRomanizer, romanize, isVocalised };
export default ArabicRomanizer;
