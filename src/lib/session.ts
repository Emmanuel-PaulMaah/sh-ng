import {
  ALL_ITEMS,
  CHARACTER_INFO,
  getItem,
  type CharacterInfo,
  type Mission,
  type WordItem,
} from '../data/course';
import { cleanSyllables, hanziCount, normalizePinyin } from './pinyin';
import type { StepSkill } from './types';

export type QuizKind = 'listen' | 'pinyin' | 'read';

export type SessionStep =
  | { kind: 'learn'; item: WordItem; skill: StepSkill }
  | { kind: 'listen'; item: WordItem; options: string[]; answerIndex: number; skill: StepSkill }
  | { kind: 'pinyin'; item: WordItem; options: string[]; answerIndex: number; skill: StepSkill }
  | { kind: 'read'; item: WordItem; options: string[]; answerIndex: number; skill: StepSkill }
  | { kind: 'write'; char: string; info: CharacterInfo; contextItem: WordItem; skill: StepSkill }
  | { kind: 'speak'; item: WordItem; skill: StepSkill };

function hashString(value: string): number {
  let hash = 2166136261;
  for (let i = 0; i < value.length; i += 1) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function mulberry32(seed: number): () => number {
  let state = seed;
  return () => {
    state |= 0;
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function seededShuffle<T>(input: readonly T[], seed: string): T[] {
  const random = mulberry32(hashString(seed));
  const array = [...input];
  for (let i = array.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [array[i], array[j]] = [array[j], array[i]];
  }
  return array;
}

function buildMeaningOptions(
  item: WordItem,
  pool: readonly WordItem[],
  seed: string,
): { options: string[]; answerIndex: number } {
  const taken = new Set<string>([item.meaning]);
  const candidates: string[] = [];

  if (item.kind === 'number') {
    for (const candidate of ALL_ITEMS) {
      if (candidate.kind !== 'number' || taken.has(candidate.meaning)) continue;
      taken.add(candidate.meaning);
      candidates.push(candidate.meaning);
    }
  }

  for (const candidate of [...pool, ...ALL_ITEMS, ...ALL_ITEMS]) {
    if (candidates.length >= 3) break;
    if (taken.has(candidate.meaning)) continue;
    taken.add(candidate.meaning);
    candidates.push(candidate.meaning);
  }

  const options = seededShuffle([item.meaning, ...candidates.slice(0, 3)], seed);
  return { options, answerIndex: options.indexOf(item.meaning) };
}

function buildAuthoredPinyinOptions(
  item: WordItem,
  authored: readonly string[],
  seed: string,
): { options: string[]; answerIndex: number } {
  const target = normalizePinyin(item.pinyin);
  const answerIndexBeforeShuffle = authored.findIndex((option) => normalizePinyin(option) === target);
  if (answerIndexBeforeShuffle < 0) {
    throw new Error(`Pinyin activity for ${item.id} is missing its correct option`);
  }
  const correctValue = authored[answerIndexBeforeShuffle];
  const shuffled = seededShuffle(authored, seed);
  return { options: shuffled, answerIndex: shuffled.indexOf(correctValue) };
}

function buildReviewPinyinOptions(item: WordItem, seed: string): { options: string[]; answerIndex: number } {
  const target = cleanSyllables(item.pinyin).join(' ');
  const targetLength = cleanSyllables(item.pinyin).length;
  const sameLength: string[] = [];
  const others: string[] = [];

  for (const candidate of ALL_ITEMS) {
    if (candidate.id === item.id) continue;
    const cleaned = cleanSyllables(candidate.pinyin).join(' ');
    if (cleanSyllables(candidate.pinyin).length === targetLength) sameLength.push(cleaned);
    else others.push(cleaned);
  }

  const seen = new Set<string>([normalizePinyin(target)]);
  const distractors: string[] = [];
  for (const candidate of seededShuffle([...sameLength, ...others], seed)) {
    if (distractors.length >= 3) break;
    const key = normalizePinyin(candidate);
    if (seen.has(key)) continue;
    seen.add(key);
    distractors.push(candidate);
  }

  const options = seededShuffle([target, ...distractors], `${seed}-shuffle`);
  return { options, answerIndex: options.indexOf(target) };
}

function buildWriteStep(char: string): SessionStep {
  const info = CHARACTER_INFO[char];
  if (!info) throw new Error(`No character info for ${char}`);
  return {
    kind: 'write',
    char,
    info,
    contextItem: getItem(info.wordId),
    skill: 'production',
  };
}

/** Resolves a mission's script into concrete, ready-to-render session steps. */
export function buildMissionSteps(mission: Mission): SessionStep[] {
  const seedBase = `mission-${mission.id}`;
  return mission.script.map((spec, index): SessionStep => {
    if (spec.type === 'learn') return { kind: 'learn', item: getItem(spec.item), skill: 'recognition' };
    if (spec.type === 'speak') return { kind: 'speak', item: getItem(spec.item), skill: 'production' };
    if (spec.type === 'write') return buildWriteStep(spec.char);

    const item = getItem(spec.item);
    if (spec.type === 'pinyin') {
      const { options, answerIndex } = buildAuthoredPinyinOptions(item, spec.options, `${seedBase}-pinyin-${item.id}-${index}`);
      return { kind: 'pinyin', item, options, answerIndex, skill: 'recognition' };
    }
    const { options, answerIndex } = buildMeaningOptions(item, mission.items, `${seedBase}-${spec.type}-${item.id}-${index}`);
    return { kind: spec.type, item, options, answerIndex, skill: 'recognition' };
  });
}

type ReviewMode = QuizKind | 'speak';

const REVIEW_MODES: ReviewMode[] = ['listen', 'pinyin', 'read', 'speak'];

/** A speaking-only round: every word is said aloud and scored word by word. */
export function buildSpeakReviewSteps(itemIds: readonly string[]): SessionStep[] {
  return itemIds.map((id) => ({ kind: 'speak', item: getItem(id), skill: 'production' }));
}

/** 你好 and 很好吃 change tone in speech, so their written tone marks are not used in a listening quiz. */
const SANDHI_IN_SPEECH = new Set(['nihao', 'hen-haochi']);

export function buildReviewSteps(itemIds: readonly string[], seedBase = 'review'): SessionStep[] {
  return itemIds.map((id, index): SessionStep => {
    const item = getItem(id);
    let mode = REVIEW_MODES[index % REVIEW_MODES.length];
    if (mode === 'speak' && hanziCount(item.hanzi) < 2) mode = 'listen';
    if (mode === 'pinyin' && SANDHI_IN_SPEECH.has(item.id)) mode = 'read';

    const seed = `${seedBase}-${item.id}-${index}`;
    if (mode === 'pinyin') {
      const { options, answerIndex } = buildReviewPinyinOptions(item, seed);
      return { kind: 'pinyin', item, options, answerIndex, skill: 'recognition' };
    }
    if (mode === 'listen' || mode === 'read') {
      const { options, answerIndex } = buildMeaningOptions(item, ALL_ITEMS, `${seed}-${mode}`);
      return { kind: mode, item, options, answerIndex, skill: 'recognition' };
    }
    return { kind: 'speak', item, skill: 'production' };
  });
}
