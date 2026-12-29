import { pinyin } from 'pinyin-pro';
import {
  ALL_ITEMS,
  CHARACTER_INFO,
  MISSIONS,
  type ActivitySpec,
} from '../src/data/course';
import {
  SPELLING_RULES,
  TONE_GYM_POOL,
  TONE_ROWS,
} from '../src/data/pinyinLab';
import { CALLS } from '../src/data/calls';
import { STORIES } from '../src/data/stories';
import { HSK_WORDS } from '../src/data/hsk';
import { GLOSSARY } from '../src/data/glossary';

const problems: string[] = [];
const warnings: string[] = [];

function fail(message: string) {
  problems.push(message);
}

const HAN = /\p{Script=Han}/gu;

function hanChars(text: string): string[] {
  return text.match(HAN) ?? [];
}

function syllablesOf(pinyinText: string): string[] {
  return pinyinText
    .replace(/[?.!,，。？！]/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
}

function toneless(syllable: string): string {
  return syllable
    .toLowerCase()
    .replace(/[āáǎà]/g, 'a')
    .replace(/[ēéěè]/g, 'e')
    .replace(/[īíǐì]/g, 'i')
    .replace(/[ōóǒò]/g, 'o')
    .replace(/[ūúǔù]/g, 'u')
    .replace(/[ǖǘǚǜ]/g, 'ü')
    .replace(/[^a-zü]/g, '');
}

function hasToneMark(syllable: string): boolean {
  return /[āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ]/.test(syllable);
}

function toneOf(syllable: string): number {
  if (/[āēīōūǖ]/.test(syllable)) return 1;
  if (/[áéíóúǘ]/.test(syllable)) return 2;
  if (/[ǎěǐǒǔǚ]/.test(syllable)) return 3;
  if (/[àèìòùǜ]/.test(syllable)) return 4;
  return 0;
}

// 1. Item shape and pinyin sanity.
const itemIds = new Set<string>();
for (const item of ALL_ITEMS) {
  if (itemIds.has(item.id)) fail(`Duplicate item id: ${item.id}`);
  itemIds.add(item.id);

  const chars = hanChars(item.hanzi);
  const syllables = syllablesOf(item.pinyin);
  if (chars.length !== syllables.length) {
    fail(`[${item.id}] ${item.hanzi} has ${chars.length} hanzi but ${syllables.length} pinyin syllables (${item.pinyin})`);
    continue;
  }

  chars.forEach((char, i) => {
    const fromLibrary = pinyin(char, { toneType: 'symbol', type: 'array', toneSandhi: false })[0];
    const ours = syllables[i];
    if (!fromLibrary) {
      fail(`[${item.id}] pinyin-pro has no reading for ${char}`);
      return;
    }
    if (toneless(fromLibrary) !== toneless(ours)) {
      fail(`[${item.id}] ${char}: ours “${ours}” vs pinyin-pro “${fromLibrary}”`);
    }
    const neutralInOurs = toneOf(ours) === 0;
    const neutralInLibrary = toneOf(fromLibrary) === 0;
    if (neutralInOurs !== neutralInLibrary) {
      warnings.push(`[${item.id}] ${char}: neutral-tone choice ours “${ours}” / library “${fromLibrary}” (verify against a dictionary)`);
    }
  });
}

// 2. Mission scripts.
const missionIds = new Set<string>();
for (const mission of MISSIONS) {
  if (missionIds.has(mission.id)) fail(`Duplicate mission id: ${mission.id}`);
  missionIds.add(mission.id);
  if (mission.number !== MISSIONS.indexOf(mission) + 1) fail(`Mission ${mission.id} has a non-sequential number`);

  const missionItems = new Map(mission.items.map((item) => [item.id, item]));
  const learned = new Set<string>();
  const written = new Set<string>();

  for (const item of mission.items) {
    if (!ALL_ITEMS.includes(item)) fail(`Mission ${mission.id} item ${item.id} is not in ALL_ITEMS`);
  }

  const checkSpec = (spec: ActivitySpec) => {
    if (spec.type === 'write') {
      const info = CHARACTER_INFO[spec.char];
      if (!info) fail(`Mission ${mission.id}: no CHARACTER_INFO for ${spec.char}`);
      else if (!mission.items.some((item) => item.hanzi.includes(spec.char))) {
        fail(`Mission ${mission.id}: writing ${spec.char} is not in any mission item`);
      }
      written.add(spec.char);
      return;
    }
    const item = missionItems.get(spec.item);
    if (!item) {
      fail(`Mission ${mission.id}: unknown item ${spec.item} in ${spec.type}`);
      return;
    }
    if (spec.type === 'learn') {
      if (learned.has(spec.item)) fail(`Mission ${mission.id}: ${spec.item} learned twice`);
      learned.add(spec.item);
    } else {
      if (!learned.has(spec.item)) {
        fail(`Mission ${mission.id}: ${spec.type} uses ${spec.item} before it is learned`);
      }
    }
    if (spec.type === 'pinyin') {
      const correct = toneless(syllablesOf(item.pinyin).join(' '));
      const options = spec.options;
      if (new Set(options).size !== options.length) fail(`Mission ${mission.id}: duplicate pinyin options for ${item.id}`);
      const matches = options.filter((option) => toneless(option) === correct);
      const exactMatches = options.filter((option) => {
        const norm = (value: string) => value.replace(/\s+/g, ' ').trim();
        const target = syllablesOf(item.pinyin).join(' ');
        return norm(option) === norm(target);
      });
      if (exactMatches.length !== 1) {
        warnings.push(`Mission ${mission.id}: pinyin options for ${item.id} have ${exactMatches.length} exact target matches; toneless matches: ${matches.length}`);
      }
      for (const option of options) {
        if (!option.trim()) fail(`Mission ${mission.id}: empty pinyin option for ${item.id}`);
      }
    }
  };

  mission.script.forEach(checkSpec);

  for (const item of mission.items) {
    if (!learned.has(item.id)) fail(`Mission ${mission.id}: item ${item.id} is never taught`);
  }
  for (const char of written) {
    const info = CHARACTER_INFO[char];
    if (info && !mission.items.some((item) => item.id === info.wordId)) {
      warnings.push(`Mission ${mission.id}: character ${char} references word ${info.wordId} outside this mission`);
    }
  }
  if (new Set(mission.script.map((spec) => `${spec.type}:${'item' in spec ? spec.item : spec.char}`)).size !== mission.script.length) {
    warnings.push(`Mission ${mission.id}: the same activity target appears more than once`);
  }

  const chars = hanChars(mission.title);
  const titleSyllables = syllablesOf(mission.titlePinyin.replace(/…/g, ''));
  for (const char of chars) {
    const fromLibrary = pinyin(char, { toneType: 'symbol', type: 'array', toneSandhi: false })[0];
    if (!fromLibrary) fail(`Mission ${mission.id}: no reading for title char ${char}`);
  }
  if (chars.length !== titleSyllables.length) {
    warnings.push(`Mission ${mission.id}: title has ${chars.length} chars but titlePinyin has ${titleSyllables.length} syllables`);
  }
}

// 3. Character info.
for (const [char, info] of Object.entries(CHARACTER_INFO)) {
  if (info.char !== char) fail(`CHARACTER_INFO key ${char} does not match char ${info.char}`);
  if (!itemIds.has(info.wordId)) fail(`CHARACTER_INFO ${char} references unknown word ${info.wordId}`);
  const item = ALL_ITEMS.find((candidate) => candidate.id === info.wordId);
  if (item && !item.hanzi.includes(char)) fail(`CHARACTER_INFO ${char} not present in word ${info.wordId}`);
  if (!hasToneMark(info.pinyin) && info.pinyin !== 'ma') fail(`CHARACTER_INFO ${char} pinyin “${info.pinyin}” has no tone mark`);
  const syllables = syllablesOf(item?.pinyin ?? '');
  const index = item ? hanChars(item.hanzi).indexOf(char) : -1;
  if (index >= 0 && syllables[index] && toneless(syllables[index]) !== toneless(info.pinyin)) {
    fail(`CHARACTER_INFO ${char} pinyin ${info.pinyin} does not match ${item?.pinyin} syllable ${syllables[index]}`);
  }
}

// 4. Pinyin lab data.
for (const row of TONE_ROWS) {
  if (hanChars(row.hanzi).length !== 1) fail(`Tone row ${row.label}: hanzi must be one character`);
  if (row.contour.length !== 4) fail(`Tone row ${row.label}: contour needs four points`);
  const reading = pinyin(row.hanzi, { toneType: 'symbol', type: 'array', toneSandhi: false })[0];
  if (row.tone <= 4 && toneless(reading) !== toneless(row.syllable)) {
    fail(`Tone row ${row.label}: ${row.hanzi} reads ${reading}, not ${row.syllable}`);
  }
  if (row.tone <= 4 && toneOf(reading) !== row.tone) {
    fail(`Tone row ${row.label}: ${row.hanzi} is tone ${toneOf(reading)}, not ${row.tone}`);
  }
  if (row.tone === 5 && toneOf(reading) !== 0) {
    warnings.push(`Tone row neutral: ${row.hanzi} is read ${reading} by pinyin-pro`);
  }
}
for (const base of TONE_GYM_POOL) {
  base.options.forEach((option, index) => {
    const reading = pinyin(option.hanzi, { toneType: 'symbol', type: 'array', toneSandhi: false })[0];
    if (toneless(reading) !== base.base) fail(`Tone gym ${option.hanzi}: reading ${reading} does not match base ${base.base}`);
    if (toneOf(reading) !== option.tone) fail(`Tone gym ${option.hanzi}: reading ${reading} is not tone ${option.tone}`);
    if (reading !== option.pinyin) fail(`Tone gym ${option.hanzi}: reading ${reading} differs from stored ${option.pinyin}`);
    if (index + 1 !== option.tone) fail(`Tone gym ${option.hanzi}: option ${index} should be tone ${index + 1}`);
  });
}
for (const rule of SPELLING_RULES) {
  for (const example of rule.examples) {
    const first = hanChars(example.hanzi)[0];
    const reading = pinyin(first, { toneType: 'symbol', type: 'array', toneSandhi: false })[0];
    if (!reading) fail(`Spelling rule example ${example.hanzi} has no reading`);
    if (example.hanzi.length === 1 && toneless(reading) !== toneless(example.pinyin)) {
      fail(`Spelling rule example ${example.hanzi}: ${reading} vs stored ${example.pinyin}`);
    }
  }
}

// 4b. Calls and stories.
function phraseSyllables(pinyinText: string): string[] {
  return pinyinText
    .replace(/[^\p{Script=Latin}\p{M}]+/gu, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
}

function checkPhrase(label: string, hanzi: string, pinyinText: string) {
  const chars = hanChars(hanzi);
  const syllables = phraseSyllables(pinyinText);
  if (chars.length !== syllables.length) {
    fail(`${label}: ${hanzi} has ${chars.length} hanzi but ${syllables.length} pinyin syllables (${pinyinText})`);
    return;
  }
  // Ask pinyin-pro for the whole phrase so context-sensitive readings such as
  // 了 (le, not liǎo) resolve the way the phrase is actually spoken.
  const fromLibrary = pinyin(hanzi, { toneType: 'symbol', type: 'array', toneSandhi: false }).filter(
    (entry) => /\p{Script=Latin}/u.test(entry),
  );
  if (fromLibrary.length !== chars.length) {
    fail(`${label}: pinyin-pro returned ${fromLibrary.length} readings for ${chars.length} hanzi (${hanzi})`);
    return;
  }
  chars.forEach((char, index) => {
    if (!fromLibrary[index]) {
      fail(`${label}: pinyin-pro has no reading for ${char}`);
      return;
    }
    if (toneless(fromLibrary[index]) !== toneless(syllables[index])) {
      fail(`${label}: ${char} ours “${syllables[index]}” vs pinyin-pro “${fromLibrary[index]}” (${hanzi} / ${pinyinText})`);
    }
  });
}

const callIds = new Set<string>();
const turnIds = new Set<string>();
for (const call of CALLS) {
  if (callIds.has(call.id)) fail(`Duplicate call id: ${call.id}`);
  callIds.add(call.id);
  if (!call.numeral.trim()) fail(`Call ${call.id}: missing numeral`);
  if (!call.title.trim() || !call.titleEnglish.trim()) fail(`Call ${call.id}: missing title`);
  if (call.turns.length !== 4) fail(`Call ${call.id}: expected 4 turns, found ${call.turns.length}`);
  checkPhrase(`call ${call.id} title`, call.title, call.titlePinyin);

  for (const turn of call.turns) {
    const label = `call ${call.id} turn ${turn.id}`;
    if (turnIds.has(turn.id)) fail(`Duplicate call turn id: ${turn.id}`);
    turnIds.add(turn.id);
    if (turn.id && !turn.id.startsWith(`${call.id}-`)) fail(`${label}: id should start with ${call.id}-`);
    if (!turn.cue.trim()) fail(`${label}: missing learner cue`);
    checkPhrase(`${label} tutor`, turn.tutor.hanzi, turn.tutor.pinyin);
    if (!turn.tutor.english.trim()) fail(`${label}: missing tutor translation`);
    if (turn.answers.length === 0) fail(`${label}: no accepted answers`);
    if (turn.words.length === 0) fail(`${label}: no hint words`);
    const answerSet = new Set<string>();
    turn.answers.forEach((answer, index) => {
      if (answerSet.has(answer.hanzi)) fail(`${label}: duplicate answer ${answer.hanzi}`);
      answerSet.add(answer.hanzi);
      if (!answer.english.trim()) fail(`${label}: answer ${index} has no English`);
      checkPhrase(`${label} answer ${index}`, answer.hanzi, answer.pinyin);
    });
    const wordSet = new Set<string>();
    turn.words.forEach((word, index) => {
      if (wordSet.has(word.hanzi)) fail(`${label}: duplicate hint word ${word.hanzi}`);
      wordSet.add(word.hanzi);
      if (!word.english.trim()) fail(`${label}: hint word ${index} has no English`);
      checkPhrase(`${label} hint ${index}`, word.hanzi, word.pinyin);
    });
  }
}

const storyIds = new Set<string>();
for (const story of STORIES) {
  const label = `story ${story.id}`;
  if (storyIds.has(story.id)) fail(`Duplicate story id: ${story.id}`);
  storyIds.add(story.id);
  if (![1, 2, 3].includes(story.level)) fail(`${label}: level must be 1, 2 or 3`);
  if (story.kind !== 'story' && story.kind !== 'dialogue') fail(`${label}: unknown kind ${story.kind}`);
  checkPhrase(`${label} title`, story.title, story.titlePinyin);
  if (!story.titleEnglish.trim()) fail(`${label}: missing English title`);
  if (!story.blurb.trim()) fail(`${label}: missing blurb`);
  if (story.sentences.length < 6 || story.sentences.length > 8) {
    fail(`${label}: expected 6–8 sentences, found ${story.sentences.length}`);
  }
  if (story.glossary.length < 6 || story.glossary.length > 12) {
    fail(`${label}: expected 6–12 glossary entries, found ${story.glossary.length}`);
  }
  if (story.questions.length < 2) fail(`${label}: expected at least 2 comprehension questions`);

  const sentenceIds = new Set<string>();
  story.sentences.forEach((sentence, index) => {
    const sLabel = `${label} sentence ${sentence.id || index}`;
    if (!sentence.id) fail(`${sLabel}: missing id`);
    if (sentenceIds.has(sentence.id)) fail(`${sLabel}: duplicate sentence id`);
    sentenceIds.add(sentence.id);
    if (!sentence.hanzi.trim()) fail(`${sLabel}: empty hanzi`);
    if (!sentence.english.trim()) fail(`${sLabel}: missing English`);
    checkPhrase(sLabel, sentence.hanzi, sentence.pinyin);
  });

  const glossarySet = new Set<string>();
  story.glossary.forEach((word, index) => {
    const wLabel = `${label} glossary ${word.hanzi || index}`;
    if (glossarySet.has(word.hanzi)) fail(`${wLabel}: duplicate glossary entry`);
    glossarySet.add(word.hanzi);
    if (!word.english.trim()) fail(`${wLabel}: missing English`);
    checkPhrase(wLabel, word.hanzi, word.pinyin);
  });

  const questionIds = new Set<string>();
  story.questions.forEach((question, index) => {
    const qLabel = `${label} question ${question.id || index}`;
    if (!question.id) fail(`${qLabel}: missing id`);
    if (questionIds.has(question.id)) fail(`${qLabel}: duplicate question id`);
    questionIds.add(question.id);
    if (!question.prompt.trim()) fail(`${qLabel}: missing prompt`);
    if (!question.explanation.trim()) fail(`${qLabel}: missing explanation`);
    if (question.options.length < 2) fail(`${qLabel}: needs at least 2 options`);
    if (new Set(question.options).size !== question.options.length) fail(`${qLabel}: duplicate options`);
    if (question.options.some((option) => !option.trim())) fail(`${qLabel}: empty option`);
    if (!Number.isInteger(question.answer) || question.answer < 0 || question.answer >= question.options.length) {
      fail(`${qLabel}: answer index ${question.answer} is out of range`);
    }
  });
}

// 5. HSK word lists.
// Official HSK readings that differ from pinyin-pro's default reading of the same character.
const HSK_READING_EXCEPTIONS = new Set([
  '谁|shéi|shéi',
  '了|le|le',
  '得|de|de',
  '得|děi|děi',
  '地|de|de',
  '还|huán|huán',
  '教|jiāo|jiāo',
  '长|zhǎng|zhǎng',
  '只|zhǐ|zhǐ',
]);
const hskSeen = new Set<string>();
for (const word of HSK_WORDS) {
  const label = `HSK ${word.level} ${word.hanzi}`;
  if (![1, 2, 3].includes(word.level)) fail(`${label}: bad level`);
  if (!word.hanzi.trim()) fail(`${label}: empty hanzi`);
  if (!word.english.trim()) fail(`${label}: missing English`);
  const chars = hanChars(word.hanzi);
  const syllables = syllablesOf(word.pinyin);
  if (chars.length !== syllables.length) {
    fail(`${label}: ${chars.length} hanzi but ${syllables.length} pinyin syllables (${word.pinyin})`);
    continue;
  }
  // Same hanzi and reading can list two senses at one level (e.g. 过, 花); the glossary joins them.
  const dupKey = `${word.hanzi}|${word.pinyin}|${word.english}`;
  if (hskSeen.has(dupKey)) fail(`${label}: duplicate HSK word`);
  hskSeen.add(dupKey);
  const readings = pinyin(word.hanzi, { toneType: 'symbol', type: 'array', toneSandhi: false });
  chars.forEach((char, i) => {
    const ours = syllables[i];
    const lib = readings[i] ?? '';
    const exception = HSK_READING_EXCEPTIONS.has(`${word.hanzi}|${word.pinyin}|${ours}`);
    if (toneless(lib) !== toneless(ours) && !exception) {
      fail(`${label}: ${char} uses “${ours}”, pinyin-pro reads “${lib}”`);
    }
  });
}
for (const level of [1, 2, 3] as const) {
  const count = HSK_WORDS.filter((word) => word.level === level).length;
  if (count < 100) fail(`HSK ${level}: expected at least 100 words, found ${count}`);
}
if (GLOSSARY.length < 500) fail(`Expected at least 500 glossary cards, found ${GLOSSARY.length}`);

// 6. Report.
const stats = {
  missions: MISSIONS.length,
  items: ALL_ITEMS.length,
  steps: MISSIONS.reduce((sum, mission) => sum + mission.script.length, 0),
  characters: Object.keys(CHARACTER_INFO).length,
  calls: CALLS.length,
  callTurns: CALLS.reduce((sum, call) => sum + call.turns.length, 0),
  stories: STORIES.length,
  storySentences: STORIES.reduce((sum, story) => sum + story.sentences.length, 0),
  hskWords: HSK_WORDS.length,
  glossaryCards: GLOSSARY.length,
};

console.log('Course stats:', stats);
if (warnings.length) {
  console.log(`\n${warnings.length} warning(s):`);
  for (const warning of warnings) console.log('  •', warning);
}
if (problems.length) {
  console.error(`\n${problems.length} problem(s):`);
  for (const problem of problems) console.error('  ✗', problem);
  process.exit(1);
}
console.log('\nNo problems found.');
