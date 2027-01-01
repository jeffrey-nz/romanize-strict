// Korean: the Revised Romanization as it is said. One case per rule, so a failure names
// the rule that broke.

import test from 'node:test';
import assert from 'node:assert/strict';
import KoreanRomanizer, { romanize, KoreanRomanizer as Named } from 'romanize-strict/korean';

const CASES = [
  // where a syllable-by-syllable reading goes wrong
  ['지우', 'jiu', 'a syllable that opens with a vowel adds no consonant'],
  ['옛날에', 'yennare', 'ㅅ before ㄴ is n, and ㄹ moves onto the vowel'],
  ['반갑습니다', 'bangapseumnida', 'ㅡ is eu, and ㅂ before ㄴ is m'],
  ['물로', 'mullo', 'not "mulro": ㄹ + ㄹ is ll'],
  ['있나요', 'innayo', 'not "itnayo": a stop before ㄴ becomes n'],
  ['좋은', 'joeun', 'not "joheun": ㅎ before a vowel is silent'],
  ['어떻게', 'eotteoke', 'not "eotteotge": ㅎ + ㄱ is k'],
  ['같이', 'gachi', 'not "gati": ㅌ before 이 is ch'],
  ['의사', 'uisa', 'not "euisa": ㅢ is ui'],

  // liaison
  ['한국어', 'hangugeo', 'a final moves onto the vowel after it'],
  ['읽어요', 'ilgeoyo', 'a double final splits: ㄹ stays, ㄱ moves'],
  ['없어요', 'eopseoyo', 'ㅄ splits to p + s'],
  ['앉아', 'anja', 'ㄵ splits to n + j'],
  ['있어요', 'isseoyo', 'ㅆ moves whole'],
  ['한국어를', 'hangugeoreul', 'initial ㄹ is r'],

  // ㅎ
  ['좋아요', 'joayo', 'ㅎ before a vowel is silent'],
  ['많이', 'mani', 'ㄶ before a vowel: the ㄴ moves, the ㅎ is silent'],
  ['싫어요', 'sireoyo', 'ㅀ before a vowel: the ㄹ moves as r'],
  ['좋다', 'jota', 'ㅎ + ㄷ is t'],
  ['좋지', 'jochi', 'ㅎ + ㅈ is ch'],
  ['좋습니다', 'josseumnida', 'ㅎ + ㅅ is ss'],
  ['않습니다', 'ansseumnida', 'ㄶ + ㅅ is n + ss'],
  ['놓는', 'nonneun', 'ㅎ before ㄴ is n'],
  ['축하', 'chuka', 'ㄱ + ㅎ is k'],
  ['입학', 'ipak', 'ㅂ + ㅎ is p'],
  ['못하다', 'motada', 'ㅅ + ㅎ is t'],
  ['닫히다', 'dachida', 'ㄷ + 히 is chi'],
  ['밝히다', 'balkida', 'ㄺ + ㅎ: the ㄹ stays, ㄱ + ㅎ is k'],
  ['전화', 'jeonhwa', 'after ㄴ the h stays'],
  ['묵호', 'mukho', 'the noun keeps h after k'],
  ['집현전', 'jiphyeonjeon', 'the noun keeps h after p'],
  ['오죽헌', 'ojukheon', 'the noun keeps h inside a longer name'],
  ['북한산', 'bukhansan', 'the mountain name keeps h'],
  ['잡혀', 'japyeo', 'the verb still merges ㅂ and ㅎ'],
  ['묵호(墨湖), 잡혀!', 'mukho, japyeo!', 'the exception applies to one run after gloss removal'],

  // palatalisation and neutralisation
  ['굳이', 'guji', 'ㄷ before 이 is j'],
  ['꽃이', 'kkochi', 'ㅊ moves as ch'],
  ['부엌', 'bueok', 'ㅋ final is k'],
  ['옷', 'ot', 'ㅅ final is t'],
  ['읽다', 'ikda', 'ㄺ before a consonant is k'],
  ['읽고', 'ilgo', 'ㄺ before ㄱ keeps the ㄹ'],

  // nasalisation and ㄹ
  ['국물', 'gungmul', 'ㄱ before ㅁ is ng'],
  ['합니다', 'hamnida', 'ㅂ before ㄴ is m'],
  ['앞머리', 'ammeori', 'ㅍ before ㅁ is m'],
  ['맛있는', 'masinneun', 'liaison, then ㅆ before ㄴ is n'],
  ['신라', 'silla', 'ㄴ + ㄹ is ll'],
  ['설날', 'seollal', 'ㄹ + ㄴ is ll'],
  ['종로', 'jongno', 'ㅇ + ㄹ is ng-n'],
  ['능력', 'neungnyeok', 'ㅇ + ㄹ again'],
  ['국립', 'gungnip', 'ㄱ + ㄹ is ng-n'],
  ['협력', 'hyeomnyeok', 'ㅂ + ㄹ is m-n'],

  // what is not Hangul
  ['안녕하세요!', 'annyeonghaseyo!', 'punctuation kept'],
  ['10분', '10bun', 'digits kept'],
  ['저는 한지우예요.', 'jeoneun hanjiuyeyo.', 'words apart: no sound change across a space'],
  ['-(으)ㄹ게요', '-(eu)lgeyo', 'a lone jamo in grammar notation is its sound, not Hangul'],
  ['구제(救濟)하다', 'gujehada', 'a Hanja gloss in brackets is dropped, and the word read whole'],
  ['국민(國民)', 'gungmin', 'the gloss after the word'],

  // what the header says it does not do
  ['학교', 'hakgyo', 'tensification is not written in the Revised Romanization'],
];

const REFUSE = [
  ['', 'empty'],
  [null, 'null'],
  [undefined, 'undefined'],
  ['hello', 'no Hangul'],
  ['123 !?', 'digits and punctuation only'],
  ['國民', 'Hanja alone: its reading is not on the page'],
  ['한國', 'Hanja outside brackets cannot be read either'],
  ['ᄒᆞ라체', 'Middle Korean letters: not half a reading in two scripts'],
  ['ㄳ', 'a double final standing alone'],
];

for (const [word, want, why] of CASES) {
  test(`ko ${word} → ${want} (${why})`, () => {
    assert.equal(romanize(word), want);
  });
}

for (const [text, why] of REFUSE) {
  test(`ko refuses ${JSON.stringify(text)} (${why})`, () => {
    assert.equal(romanize(text), null);
  });
}

test('ko the class is the default export and a named one', () => {
  assert.equal(KoreanRomanizer, Named);
  assert.equal(KoreanRomanizer.romanize('한국어'), 'hangugeo');
});

// The documented limits: each needs the word's structure, which the spelling does not carry.
test('ko limit: the ㄴ of a compound join is not inserted (꽃잎 is said kkonnip)', () => {
  assert.equal(romanize('꽃잎'), 'kkochip');
});
