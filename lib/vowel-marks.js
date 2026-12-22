// A VOWELLED LINE MUST BE THE SAME LINE, LETTER FOR LETTER.
//
// Arabic and Hebrew are normally written without harakat / niqqud, so nothing in the text
// says how a word is pronounced, and the romanizers rightly refuse it. The usual remedy is
// to have the marks added — by a person, a diacritizer or a language model. What that step
// must never do is change the TEXT: whoever vowels a line is also tempted to fix a hamza
// seat, add a tatweel, swap a final yāʾ for alif maqṣūra, modernise a spelling or drop a
// word — and every one of those would then be shown to a reader as the author's own words.
//
// So the test is a program's, and strict:
//   1. Both lines are NFC (أ written as ا + hamza-above composes to أ).
//   2. Each line is cut into clusters: a base character and the marks after it.
//   3. The base characters must be identical, in order — the same letters, the
//      same spaces, the same punctuation. Nothing added, nothing removed.
//   4. A mark the ORIGINAL already carries (a tanwīn in جدًا, a shadda) must still
//      be on the same letter: the vowelled line may only ADD marks.
// Cantillation (Hebrew te'amim) is not niqqud and is removed from the vowelled line before
// the test; it would otherwise reach the romanizer as noise.

const ARABIC_MARK = /[ؐ-ًؚ-ٰٟۖ-ۜ۟-۪ۤۧۨ-ۭ࣓-ࣿ]/u;
// Niqqud, the dagesh, meteg, rafe, the shin/sin dots and qamats qatan — the marks that
// say how a word sounds. Not maqaf (05BE), paseq (05C0), sof pasuq (05C3), nun hafukha.
const HEBREW_MARK = /[ְ-ׇֽֿׁׂׅׄ]/u;
const HEBREW_CANTILLATION = /[֑-֯]/gu;

const ARABIC_LETTER = /[ء-يٮ-ۓۺ-ۿ]/u;
const HEBREW_LETTER = /[א-ת]/u;

const SCRIPT = {
  ar: { mark: ARABIC_MARK, letter: ARABIC_LETTER },
  he: { mark: HEBREW_MARK, letter: HEBREW_LETTER },
};

function scriptOf(lang) {
  const s = SCRIPT[String(lang || '').slice(0, 2)];
  if (!s) throw new Error(`VowelMarks: no vowel marks known for "${lang}"`);
  return s;
}

/** Remove what a vowelling step is allowed to add beyond vowel marks, and nothing else. */
function clean(lang, text) {
  let t = String(text || '').normalize('NFC');
  if (String(lang).startsWith('he')) t = t.replace(HEBREW_CANTILLATION, '');
  return t;
}

/** [{base, marks}] — a base character and the vowel marks that follow it. */
function clusters(lang, text) {
  const { mark } = scriptOf(lang);
  const out = [];
  for (const ch of String(text).normalize('NFC')) {
    if (mark.test(ch) && out.length) out[out.length - 1].marks += ch;
    else out.push({ base: ch, marks: '' });
  }
  return out;
}

function strip(lang, text) {
  return clusters(lang, clean(lang, text)).map((c) => c.base).join('');
}

/** Does the text carry any vowel mark at all? */
function hasMarks(lang, text) {
  const { mark } = scriptOf(lang);
  return [...String(text || '')].some((c) => mark.test(c));
}

/**
 * Is the word itself vowelled enough to be read aloud — at least half its letters
 * carrying a mark? A fully vowelled word is; a word with only a tanwīn on its last letter
 * (متأكدًا) is not, and romanizing it gives the consonant soup ("mtʾkdan") the romanizers
 * exist to refuse.
 */
function wellVowelled(lang, word) {
  const { letter } = scriptOf(lang);
  const cl = clusters(lang, word).filter((c) => letter.test(c.base));
  if (!cl.length) return false;
  return cl.filter((c) => c.marks).length * 2 >= cl.length;
}

/**
 * Why `vowelled` is not `original` with vowel marks added, or null when it is.
 * The message names the first difference and is addressed to whoever produced the
 * vowelled line, so that it can be handed straight back to them.
 */
function mismatch(lang, original, vowelled) {
  if (typeof vowelled !== 'string' || !vowelled.trim()) return 'the answer is empty';
  const a = clusters(lang, String(original).normalize('NFC'));
  const b = clusters(lang, clean(lang, vowelled));
  const n = Math.min(a.length, b.length);
  for (let i = 0; i < n; i++) {
    if (a[i].base !== b[i].base) {
      const ctx = a.slice(Math.max(0, i - 6), i + 6).map((c) => c.base).join('');
      return `letter ${i + 1} changed: the original has "${a[i].base}" (U+${hex(a[i].base)}) where you wrote "${b[i].base}" (U+${hex(b[i].base)}), near "${ctx}". Add vowel marks only; never change, add or remove a letter, space or punctuation mark`;
    }
    for (const m of a[i].marks) {
      if (!b[i].marks.includes(m)) {
        return `the original's mark U+${hex(m)} on letter ${i + 1} ("${a[i].base}") was removed; keep every mark the line already has`;
      }
    }
  }
  if (a.length !== b.length) {
    return a.length > b.length
      ? `the answer is ${a.length - b.length} character(s) shorter than the original: it ends at "${b.slice(-8).map((c) => c.base).join('')}" — return the whole line`
      : `the answer has ${b.length - a.length} extra character(s) after the end of the original: "${b.slice(a.length).map((c) => c.base).join('')}"`;
  }
  return null;
}

function hex(ch) {
  return ch.codePointAt(0).toString(16).toUpperCase().padStart(4, '0');
}

/**
 * The words of `original` with the vowelled spelling of each, from a vowelled line
 * that passed `mismatch`. Word boundaries are the ORIGINAL's, cut by Intl.Segmenter,
 * so each `text` is still exactly what the unvowelled line shows.
 *
 * @returns {Array<{text, vowelled, index}>}
 */
function words(lang, original, vowelled) {
  const orig = String(original).normalize('NFC');
  const a = clusters(lang, orig);
  const b = clusters(lang, clean(lang, vowelled));
  if (a.length !== b.length) return [];
  // Code-unit offset in `orig` of each cluster, and the reverse.
  const offs = [];
  const at = new Map();
  let off = 0;
  a.forEach((c, i) => {
    offs.push(off);
    at.set(off, i);
    off += c.base.length + c.marks.length;
  });
  const { letter } = scriptOf(lang);
  const out = [];
  const seg = new Intl.Segmenter(String(lang).slice(0, 2), { granularity: 'word' });
  for (const s of seg.segment(orig)) {
    if (!s.isWordLike || !letter.test(s.segment)) continue;
    const first = at.get(s.index);
    if (first === undefined) continue;
    const end = s.index + s.segment.length;
    let last = first;
    while (last + 1 < a.length && offs[last + 1] < end) last++;
    const v = b.slice(first, last + 1).map((c) => c.base + c.marks).join('');
    out.push({ text: s.segment, vowelled: v, index: s.index });
  }
  return out;
}

export { clean, clusters, strip, hasMarks, wellVowelled, mismatch, words, scriptOf };
