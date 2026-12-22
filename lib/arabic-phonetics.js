// THE SCHEME IS THE COMMON SCHOLARLY ONE, the spelling grammars use for their own terms —
// iḍāfa, hamzat al-waṣl, tanwīn — so a romanization and a grammar note spell the same sound
// the same way. The emphatics keep their dots (ص ṣ against س s, ط ṭ against ت t) because
// collapsing them makes homographs out of words a learner has to tell apart: قَلْب "qalb"
// (heart) against كَلْب "kalb" (dog) survives collapsing, but صَيْف "ṣayf" (summer) against
// سَيْف "sayf" (sword) does not.

// Consonants only. The three long vowels are NOT here: ا, و and ي are written as consonants
// and become ā/ū/ī only after a matching short vowel, which is a decision the romanizer
// makes from context (CARRIERS in arabic.js).
export const letters = {
  ب: 'b',
  ت: 't',
  ث: 'th',
  ج: 'j',
  ح: 'ḥ',
  خ: 'kh',
  د: 'd',
  ذ: 'dh',
  ر: 'r',
  ز: 'z',
  س: 's',
  ش: 'sh',
  ص: 'ṣ',
  ض: 'ḍ',
  ط: 'ṭ',
  ظ: 'ẓ',
  ع: 'ʿ',
  غ: 'gh',
  ف: 'f',
  ق: 'q',
  ك: 'k',
  ل: 'l',
  م: 'm',
  ن: 'n',
  ه: 'h',
  ة: 'h', // tāʾ marbūṭa in pause: "mudarrisah" (t when it carries a vowel — see arabic.js)
  // Hamza and its carriers are all one glottal stop; the carrier's own vowel follows.
  ء: 'ʾ',
  أ: 'ʾ',
  إ: 'ʾ',
  ؤ: 'ʾ',
  ئ: 'ʾ',
  آ: 'ʾā', // alif madda: hamza plus a long ā in one character
};

// A short vowel, a tanwīn, or a sukūn. `null` marks the one that is not a sound of its own:
// shadda doubles the consonant it sits on. Sukūn says there is no vowel.
export const diacritics = {
  'َ': 'a', // fatḥa
  'ِ': 'i', // kasra
  'ُ': 'u', // ḍamma
  'ً': 'an', // fatḥatān  — and the silent alif that follows it
  'ٍ': 'in', // kasratān
  'ٌ': 'un', // ḍammatān
  'ّ': null, // shadda — doubles, handled by the romanizer
  'ْ': '', // sukūn — explicitly no vowel
  'ٓ': '', // madda above
  'ٰ': 'ā', // superscript (dagger) alif: هٰذَا "hādhā"
};

// The fourteen sun letters. The definite article's ل assimilates into them — اَلشَّمْس is
// "ash-shams", not "al-shams" — and the giveaway in vowelled text is the shadda the sun
// letter then carries.
export const sunLetters = new Set(['ت', 'ث', 'د', 'ذ', 'ر', 'ز', 'س', 'ش', 'ص', 'ض', 'ط', 'ظ', 'ل', 'ن']);

// ARABIC PUNCTUATION LIVES IN THE ARABIC UNICODE BLOCK, so a fall-through that keeps only
// characters outside \u0600-\u06FF drops it: ، ؛ ؟ are all inside. They are mapped here so
// that "لا، أَنَا لَسْتُ" keeps its comma.
export const punctuation = {
  '\u060C': ',', // ،
  '\u061B': ';', // ؛
  '\u061F': '?', // ؟
  '\u066B': '.', // ٫ decimal separator
  '\u06D4': '.', // ۔
};

// WORDS THAT ARE NOT TRANSLITERATED BUT LOOKED UP, and the table stays this small on purpose.
// لا is the lām-alif ligature: Arabic orthography treats the two letters as inseparable, it is
// routinely written bare even in vowelled text, and it has exactly ONE reading. That is the
// whole admission test — a CLOSED-CLASS FUNCTION WORD WITH ONE POSSIBLE READING.
//
// Never add a content word. كتاب unvowelled could be kitāb or kutub, and the moment this table
// starts guessing at those it becomes the letter substitution that turns سورة into "swra". If
// a word is missing its tashkīl, the refusal is the correct answer.
export const fixedWords = {
  لا: 'lā',
  // الآن ("now") passes the same admission test. It carries a madda — a WRITTEN long vowel —
  // but no short vowel, and `isVocalised` asks for a short one on purpose: كتاب also has a
  // written long ā and could still be kitāb or kutub. So a long vowel is not evidence that a
  // word is vowelled, and this is a lookup rather than a loosened rule.
  الآن: 'al-ʾān',
};

// Short vowels and tanwīn only — NOT sukūn. A word marked with sukūn alone is still missing
// its vowels, and isVocalised must not be fooled by one.
export const shortVowels = new Set(['َ', 'ِ', 'ُ', 'ً', 'ٍ', 'ٌ', 'ٰ']);
