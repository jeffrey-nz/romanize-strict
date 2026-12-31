// Hebrew: pointed only, Israeli pronunciation. Every case that returns null is as
// important as every case that returns a reading.

import test from 'node:test';
import assert from 'node:assert/strict';
import HebrewRomanizer, { romanize as he, canRomanize, HebrewRomanizer as Named } from 'romanize-strict/hebrew';

const check = (what, got, want) => test(`he ${what}`, () => assert.equal(got(), want));

// the sheva, which is the only real decision
check('word-final sheva is silent: אַתְּ → at', () => he('אַתְּ'), 'at');
check('sheva after the article is vocal under a sonorant: הַמְּנַהֶלֶת → hamenahelet', () => he('הַמְּנַהֶלֶת'), 'hamenahelet');
check('a sheva on an opening ת is vocal: תְּמָרִים → temarim', () => he('תְּמָרִים'), 'temarim');
check('a middle sheva is silent: יִשְׁמֹר → yishmor', () => he('יִשְׁמֹר'), 'yishmor');

// א and ע are silent, and a final ה is too
check('אֲנִי → ani', () => he('אֲנִי'), 'ani');
check('עֲבוֹדָה → avoda', () => he('עֲבוֹדָה'), 'avoda');
check('תּוֹרָה → tora', () => he('תּוֹרָה'), 'tora');
check('הִיא → hi', () => he('הִיא'), 'hi');

// The vav is itself a vowel half the time. These words carry no niqqud on any consonant at
// all — their only vowel is the shuruk, a dagesh inside the vav — and must not be refused.
check('הוּא → hu', () => he('הוּא'), 'hu');
check('רוּת → rut', () => he('רוּת'), 'rut');
check('מוּל → mul', () => he('מוּל'), 'mul');
check('שָׁלוֹם → shalom (holam male)', () => he('שָׁלוֹם'), 'shalom');
check('וְרוּת → verut (a vav that opens the word is a consonant)', () => he('וְרוּת'), 'verut');

// gershayim is inside a word, not a break in it
check('דּוֹ״ח → dokh', () => he('דּוֹ״ח'), 'dokh');
check('הַדּוֹ״ח → hadokh', () => he('הַדּוֹ״ח'), 'hadokh');

// A geresh is a sound, and the keyboard's quote marks are the real marks: typed text
// writes them with ' and ", a bound prefix stands alone before a hyphen, and a geresh
// changes the letter's sound.
check("צֶ'ק (typed apostrophe) → chek, not tsek", () => he("צֶ'ק"), 'chek');
check('צ׳ֶק (geresh before the vowel) → chek', () => he('צ׳ֶק'), 'chek');
check('ג׳ִינְס → jins', () => he('ג׳ִינְס'), 'jins');
check("צֶ'ק-אִין → chek-in (a hyphen keeps both halves)", () => he("צֶ'ק-אִין"), 'chek-in');
check('דַּ"שׁ (typed gershayim) → dash', () => he('דַּ"שׁ'), 'dash');
check('a quote mark around a word is still a quote mark', () => he('"שָׁלוֹם"'), '"shalom"');
check('a bound prefix written alone keeps its vowel: לְ- → le-', () => he('מַגִּיעַ לְ-'), 'magia le-');
check('a doubled yod is one y: בְּלַיְיב → belayv', () => he('בְּלַיְיב'), 'belayv');
check('a lone letter with no vowel is still refused', () => he('ל'), null);

// the dagesh chooses the plosive and never doubles
check('בּ is b and ב is v', () => [he('בּוֹא'), he('אָב')].join('/'), 'bo/av');
check('אַתָּה → ata, not attah', () => he('אַתָּה'), 'ata');
check('שׂ (sin dot) is s, not sh', () => he('עֶשֶׂר'), 'eser');

// a maqaf joins two words and is written as a hyphen
check('a maqaf becomes a hyphen: בֵּית־סֵפֶר → beyt-sefer',() => he('בֵּית־סֵפֶר'), 'beyt-sefer');

// And what it refuses. Unpointed Hebrew has no vowels on the page: ספר is sefer, safar,
// sapar or sfar.
check('unpointed Hebrew is refused', () => he('שלום'), null);
check('one unpointed word refuses the whole phrase', () => he('אֲנִי רוּת, שלום'), null);
check('Latin text is refused', () => he('hello'), null);
check('empty is refused', () => he(''), null);
check('null is refused', () => he(null), null);
check('undefined is refused', () => he(undefined), null);
check('marks with no letter are refused', () => he('ָ'), null);

check('canRomanize is true for pointed Hebrew', () => canRomanize('שָׁלוֹם'), true);
check('canRomanize is false for unpointed Hebrew', () => canRomanize('שלום'), false);
check('canRomanize is false for Latin', () => canRomanize('hello'), false);
check('canRomanize is false for empty', () => canRomanize(''), false);

test('he the class is the default export and a named one', () => {
  assert.equal(HebrewRomanizer, Named);
  assert.equal(HebrewRomanizer.romanize('שָׁלוֹם'), 'shalom');
  assert.equal(HebrewRomanizer.canRomanize('שלום'), false);
});

// A furtive patach: under a final ח, ע or הּ, and said before it. Only there.
check('a patach under a final ח comes first: רוּחַ → ruakh', () => he('רוּחַ'), 'ruakh');
check('לוּחַ → luakh', () => he('לוּחַ'), 'luakh');
check('שָׂמֵחַ → sameakh', () => he('שָׂמֵחַ'), 'sameakh');
check('a final הּ: גָּבוֹהַּ → gavoah', () => he('גָּבוֹהַּ'), 'gavoah');
check('a final ע is silent, so the vowel is what is left: שׁוֹמֵעַ → shomea', () => he('שׁוֹמֵעַ'), 'shomea');
check('in every word of a phrase: רוּחַ־קָדִים → ruakh-kadim', () => he('רוּחַ־קָדִים'), 'ruakh-kadim');
check('a patach mid-word follows its letter: נַחַל → nakhal', () => he('נַחַל'), 'nakhal');
check('...and at the start of one: חַם → kham', () => he('חַם'), 'kham');
check('a final ח with no patach of its own: שָׁלַח → shalakh', () => he('שָׁלַח'), 'shalakh');
check('a final patach under another letter follows it: בַּת, שֶׁלַּ → bat, shela', () => [he('בַּת'), he('שֶׁלַּ')].join('/'), 'bat/shela');
check('a lone חַ is not the end of anything: חַ → kha', () => he('חַ'), 'kha');

// The sheva is e only where Israeli speech says it.
for (const [word, latin] of [
  ['זְמַן', 'zman'],
  ['שְׁתַּיִם', 'shtayim'],
  ['סְלִיחָה', 'slikha'],
  ['צְרִיכִים', 'tsrikhim'],
  ['פְּעָמִים', 'peamim'],
  ['שְׁאֵלָה', 'sheela'],
  ['יְלָדִים', 'yeladim'],
  ['מְדַבְּרִים', 'medabrim'],
  ['בְּסֵדֶר', 'beseder'],
  ['כְּבָר', 'kvar'],
  ['כְּמוֹ', 'kmo'],
  ['כְּשֶׁאֲנִי', 'kesheani'],
  ['הַזְּמַן', 'hazman'],
  ['הַמְּכוֹנָה', 'hamekhona'],
  ['הַיְּלָדִים', 'hayeladim'],
  ['הַבְּעָיָה', 'habeaya'],
  ['שֶׁהַזְּרִימָה', 'shehazrima'],
  ['שֶׁלְּךָ', 'shelkha'],
  ['תִּכְתְּבִי', 'tikhtevi'],
  ['יִשְׁמְרוּ', 'yishmeru'],
  ['דִּבְּרוּ', 'dibru'],
  ['הִתְפַּלְּלוּ', 'hitpalelu'],
  ['אֶסְפְּרֶסוֹ', 'espreso'],
  ['אַפְּלִיקַצְיָה', 'aplikatsya'],
  ['וְאַתְּ', 'veat'],
  ['טֶקְסְט', 'tekst'],
  ['אַנְגְלִי', 'angli'],
  ['הְיֶה', 'heye'],
  ['הַמְחַבְּרִים', 'hamekhabrim'],
  ['הַמְלָצָה', 'hamlatsa'],
  ['מֵהַמְּחִיר', 'mehamekhir'],
]) check(`${word} → ${latin}`, () => he(word), latin);

// An opening shuruk is u, not v.
for (const [word, latin] of [
  ['וּמַיִם', 'umayim'],
  ['וּזְמַן', 'uzman'],
  ['וּבְיוֹם', 'uveyom'],
  ['וּלְהַצְלָחָה', 'ulehatslakha'],
  ['וְעֶרֶב', 'veerev'],
]) check(`${word} → ${latin}`, () => he(word), latin);

// The ending ־ָיו is av, and doubled or dotted yods and vavs.
for (const [word, latin] of [
  ['עָלָיו', 'alav'],
  ['בָּנָיו', 'banav'],
  ['אִימֵייל', 'imeyl'],
  ['יֵינוֹת', 'yeynot'],
  ['מִייָּד', 'miyad'],
  ['צִיּוּד', 'tsiyud'],
  ['קְנִיּוֹת', 'kniyot'],
  ['אַוָּוז', 'avaz'],
  ['וָו', 'vav'],
]) check(`${word} → ${latin}`, () => he(word), latin);

// Qamats qatan where it is certain; a plain qamats stays a.
for (const [word, latin] of [
  ['כָּל', 'kol'],
  ['בְּכָל', 'bekhol'],
  ['מִכָּל', 'mikol'],
  ['הַתָּכְנִית', 'hatokhnit'],
  ['חָכְמָה', 'khokhma'],
  ['חָפְשִׁי', 'khofshi'],
  ['אָזְנַיִם', 'oznayim'],
  ['צָהֳרַיִם', 'tsohorayim'],
  ['שָׁרָשִׁים', 'shorashim'],
  ['אָמְרָה', 'amra'],
  ['הָיְתָה', 'hayta'],
  ['אָכַל', 'akhal'],
  ['מֵכָל', 'mekhal'],
]) check(`${word} → ${latin}`, () => he(word), latin);

check('the text\'s own qamats qatan mark (U+05C7) is o', () => he('ע\u05C7מְקוֹ'), 'omko');

// The documented limits.
check('limit: a qamats qatan outside the list is read a (עָמְקוֹ is said omko)', () => he('עָמְקוֹ'), 'amko');
