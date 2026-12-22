// Arabic has two jobs and the second one is the important one: romanize fully vowelled
// Arabic, and REFUSE everything else. Every refusal below is as much a part of the contract
// as every reading: if a change lets the refusals pass through, unvowelled text comes out
// as consonant soup again.

import test from 'node:test';
import assert from 'node:assert/strict';
import ArabicRomanizer, { romanize, isVocalised, ArabicRomanizer as Named } from 'romanize-strict/arabic';

// Chosen to cover one mechanism each, so a failure names the rule that broke rather than
// just a word.
const ROMANIZE = [
  ['السَّلَامُ', 'as-salāmu', 'sun-letter article: the ل assimilates and its shadda is spent on "as-"'],
  ['أَهْلًا', 'ʾahlan', 'hamza is a consonant, and tanwīn swallows the alif after it'],
  ['مُدَرِّسَة', 'mudarrisah', 'shadda doubles; tāʾ marbūṭa is h, not a vowel'],
  ['أُمّ', 'ʾumm', 'a word-final shadda still doubles'],
  ['كِتَاب', 'kitāb', 'fatḥa+alif is a long ā'],

  ['اَلشَّمْس', 'ash-shams', 'sun letter, explicitly vowelled article'],
  ['الرَّجُل', 'ar-rajul', 'sun letter ر'],
  ['اَلنُّور', 'an-nūr', 'sun letter ن, and ḍamma+wāw is a long ū'],
  ['اَلْقَمَر', 'al-qamar', 'moon letter keeps the plain article'],
  ['الْخَيْر', 'al-khayr', 'moon letter, and fatḥa+yāʾ is the diphthong ay (not ī)'],

  ['عَلَيْكُم', 'ʿalaykum', 'ʿayn, and the ay diphthong again'],
  ['بَيْت', 'bayt', 'ay once more, word-final'],
  ['فِي', 'fī', 'kasra+yāʾ is a long ī'],
  ['مِنْ', 'min', 'sukūn means no vowel, not a silent letter'],
  ['هٰذَا', 'hādhā', 'the dagger alif is a long ā'],
  ['اِسْم', 'ism', 'word-initial alif is a seat, not a sound'],
  ['وَلَد', 'walad', 'a wāw with its own vowel is a consonant'],
  ['أَنْتِ', 'ʾanti', 'hamza carrier plus its vowel'],
  ['صَبَاحُ', 'ṣabāḥu', 'the emphatics keep their dots: ṣ and ḥ'],
  ['مَرْحَبًا', 'marḥaban', 'tanwīn again, after a non-final consonant'],

  // Tāʾ marbūṭa with a case ending is t. In pause it stays h.
  ['مَحَطَّةُ', 'maḥaṭṭatu', 'tāʾ marbūṭa carrying a ḍamma is t'],
  ['بِسُرْعَةٍ', 'bisurʿatin', 'tāʾ marbūṭa carrying kasratān is t, and the tanwīn follows it'],
  ['مَدِينَةً', 'madīnatan', 'tāʾ marbūṭa carrying fatḥatān: t, with no silent alif to swallow'],
  ['الْمَدِينَةِ', 'al-madīnati', 'with the article, carrying a kasra'],
  ['مَدْرَسَةْ', 'madrasah', 'tāʾ marbūṭa under sukūn is pause: h'],
  ['أَيْنَ مَحَطَّةُ الْقِطَارِ؟', 'ʾayna maḥaṭṭatu al-qiṭāri?', 'a whole question'],

  // The greetings a learner meets first.
  ['حَيَّاكَ اللَّهُ', 'ḥayyāka allāhu', 'the name of God is looked up: not "al-lahu"'],
  ['وَرَحْمَةُ اللهِ', 'waraḥmatu allāhi', '… even written without its shadda: not "al-lhi"'],
  ['الْحَمْدُ لِلَّهِ', 'al-ḥamdu lillāhi', 'with the preposition li-'],
  ['وَاللَّهِ', 'wallāhi', 'with the prefix wa-: not "wālllahi"'],
  ['اللَّهُمَّ', 'allāhumma', 'the vocative'],
  ['الَّذِي', 'alladhī', 'a shadda on the article\'s ل is the relative pronoun: not "al-dhī"'],
  ['الَّتِي', 'allatī', 'its feminine'],
  ['وَاسْمُ', 'wasmu', 'after a prefix, hamzat al-waṣl is silent: not "wāsmu"'],
  ['وَالْكِتَابُ', 'wal-kitābu', 'the article after wa- loses its a'],
  ['بِالشَّمْسِ', 'bish-shamsi', 'the sun-letter article after bi-'],
  ['وَاحِدٌ', 'wāḥidun', 'but an alif before a vowelled letter is a long ā'],
  ['وَالِدِي', 'wālidī', '… and so is this one, though a ل follows it'],

  // Arabic punctuation is inside the Arabic Unicode block, and must not be dropped.
  ['مَرْحَبًا؟', 'marḥaban?', 'the Arabic question mark ؟ survives as ?'],
  ['لا، أَنَا لَسْتُ', 'lā, ʾanā lastu', 'the Arabic comma ، survives, and لا is a fixed word'],
  ['السَّلَامُ عَلَيْكُم', 'as-salāmu ʿalaykum', 'a whole phrase, word by word'],

  // The fixed words: closed-class, one possible reading each.
  ['لا', 'lā', 'the lām-alif ligature is looked up, not transliterated'],
  ['الآن', 'al-ʾān', 'a madda is a written LONG vowel and not evidence the word is vowelled'],
  ['الآن؟', 'al-ʾān?', 'a fixed word still gives up its trailing punctuation'],
];

// UNVOWELLED ARABIC MUST GET null. Letter-for-letter, the first two would come out "swra"
// and "ktab".
const REFUSE = [
  ['سورة', 'an unvowelled headword'],
  ['كتاب', 'unvowelled: no way to know kitāb from kutub'],
  ['السلام', 'unvowelled, and the article cannot be resolved without the shadda'],
  ['مدرسة', 'unvowelled'],
  ['مِنْ الصُّورَةِ سورة', 'ALL OR NOTHING: one unvowelled word refuses the whole string'],
  ['', 'empty'],
  [null, 'null'],
  [undefined, 'undefined'],
  ['hello', 'not Arabic at all'],
  ['مـ', 'a bare letter with no vowel'],
  ['منْ', 'a sukūn alone is not a vowel'],
  ['٣', 'Arabic-Indic digits alone: nothing to read'],
  ['؟', 'Arabic punctuation alone'],
];

// The legacy mode reproduces the earlier rule set exactly, so that a stored reading it
// wrote can be recognised. If it drifts, recognition stops working.
const LEGACY = [
  ['مَحَطَّةُ', 'maḥaṭṭahu'],
  ['اللهِ', 'al-lhi'],
  ['الَّذِي', 'al-dhī'],
  ['وَاسْمُ', 'wāsmu'],
];

for (const [word, want, why] of ROMANIZE) {
  test(`ar ${word} → ${want} (${why})`, () => {
    assert.equal(romanize(word), want);
  });
}

for (const [word, why] of REFUSE) {
  test(`ar refuses ${JSON.stringify(word)} (${why})`, () => {
    assert.equal(romanize(word), null);
  });
}

for (const [word, want] of LEGACY) {
  test(`ar legacy ${word} → ${want}`, () => {
    assert.equal(romanize(word, { legacy: true }), want);
  });
}

test('ar isVocalised asks for a short vowel, and a sukūn or a long vowel is not one', () => {
  assert.equal(isVocalised('كِتَاب'), true);
  assert.equal(isVocalised('وَ'), true);
  assert.equal(isVocalised('كتاب'), false);
  assert.equal(isVocalised('منْ'), false);
  assert.equal(isVocalised('الآن'), false);
  assert.equal(isVocalised('؟'), false);
  assert.equal(isVocalised('hello'), false);
});

test('ar the class is the default export and a named one', () => {
  assert.equal(ArabicRomanizer, Named);
  assert.equal(ArabicRomanizer.romanize('كِتَاب'), 'kitāb');
  assert.equal(ArabicRomanizer.isVocalised('كتاب'), false);
});

test('ar fatḥa+wāw is the diphthong aw', () => {
  assert.equal(romanize('يَوْم'), 'yawm');
});

// The documented limit: one short vowel is enough for a word to count as vowelled, so a
// partly vowelled word is read from the marks it has.
test('ar limit: a word with a single tanwīn is read, consonants and all', () => {
  assert.equal(isVocalised('متأكدًا'), true);
  assert.equal(romanize('متأكدًا'), 'mtʾkdan');
});
