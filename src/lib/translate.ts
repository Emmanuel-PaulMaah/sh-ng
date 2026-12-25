import { PHRASEBOOK } from '../data/phrasebook';

export const MAX_TRANSLATION_LENGTH = 300;

export type TranslationSource = 'phrasebook' | 'google' | 'original';

export interface Translation {
  /** The English sentence as the learner typed it. */
  english: string;
  hanzi: string;
  pinyin: string;
  source: TranslationSource;
}

export class TranslationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'TranslationError';
  }
}

const SAVED_KEY = 'sheng-translator-v1';
const MAX_SAVED = 24;
const REQUEST_TIMEOUT_MS = 9000;

const CONTRACTIONS: Array<[RegExp, string]> = [
  [/\bi'm\b/g, 'i am'],
  [/\bi'd\b/g, 'i would'],
  [/\bi'll\b/g, 'i will'],
  [/\bi've\b/g, 'i have'],
  [/\byou're\b/g, 'you are'],
  [/\byou'll\b/g, 'you will'],
  [/\byou've\b/g, 'you have'],
  [/\bwe're\b/g, 'we are'],
  [/\bwe'll\b/g, 'we will'],
  [/\bthey're\b/g, 'they are'],
  [/\bhe's\b/g, 'he is'],
  [/\bshe's\b/g, 'she is'],
  [/\bit's\b/g, 'it is'],
  [/\bthat's\b/g, 'that is'],
  [/\bwhat's\b/g, 'what is'],
  [/\bwhere's\b/g, 'where is'],
  [/\bwho's\b/g, 'who is'],
  [/\bhow's\b/g, 'how is'],
  [/\bthere's\b/g, 'there is'],
  [/\bhere's\b/g, 'here is'],
  [/\blet's\b/g, 'let us'],
  [/\bdon't\b/g, 'do not'],
  [/\bdoesn't\b/g, 'does not'],
  [/\bdidn't\b/g, 'did not'],
  [/\bcan't\b/g, 'cannot'],
  [/\bwon't\b/g, 'will not'],
  [/\bisn't\b/g, 'is not'],
  [/\baren't\b/g, 'are not'],
  [/\bwasn't\b/g, 'was not'],
  [/\bweren't\b/g, 'were not'],
  [/\bhaven't\b/g, 'have not'],
  [/\bhasn't\b/g, 'has not'],
  [/\bhadn't\b/g, 'had not'],
  [/\bwouldn't\b/g, 'would not'],
  [/\bshouldn't\b/g, 'should not'],
  [/\bcouldn't\b/g, 'could not'],
  [/\bmustn't\b/g, 'must not'],
  // Common apostrophe-less spellings people type in a hurry.
  [/\bwhats\b/g, 'what is'],
  [/\bthats\b/g, 'that is'],
  [/\bwheres\b/g, 'where is'],
  [/\byoure\b/g, 'you are'],
  [/\bdont\b/g, 'do not'],
  [/\bcant\b/g, 'cannot'],
  [/\bwont\b/g, 'will not'],
  [/\bim\b/g, 'i am'],
  [/\bive\b/g, 'i have'],
];

/**
 * Canonical form used to match phrasebook entries and cached translations:
 * lower-case, contractions expanded, punctuation removed, whitespace collapsed.
 */
export function normalizeEnglish(input: string): string {
  let text = input
    .toLowerCase()
    .replace(/[’‘`´]/g, "'")
    .replace(/[“”]/g, '"');

  for (const [pattern, replacement] of CONTRACTIONS) {
    text = text.replace(pattern, replacement);
  }

  return text
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function hasHanzi(text: string): boolean {
  return /\p{Script=Han}/u.test(text);
}

/**
 * Turns Chinese text into spaced, tone-marked pinyin. Punctuation stays glued
 * to the syllable before it, matching the rest of the app's display style.
 */
type PinyinTokenKind = 'none' | 'syllable' | 'latin' | 'joiner';

const CLOSING_PUNCT = /^[。，、；：！？）》】」』”’…,.!?;:)\]]$/;
const OPENING_PUNCT = /^[（《【「『“‘(\[]$/;
const JOINER_PUNCT = /^[-–—/&+.]$/;

export async function toPinyin(hanzi: string): Promise<string> {
  const cleaned = hanzi.trim();
  if (!cleaned) return '';

  let rawTokens: string[];
  try {
    // Loaded on demand so pinyin-pro stays out of the initial page bundle.
    const { pinyin } = await import('pinyin-pro');
    const reading = pinyin(cleaned, { toneType: 'symbol', type: 'array' });
    rawTokens = Array.isArray(reading) ? reading.map(String) : [];
  } catch {
    return '';
  }

  const chars = Array.from(cleaned);
  if (rawTokens.length !== chars.length) {
    // Unexpected library shape: fall back to plain spacing with punctuation glued.
    return rawTokens
      .join(' ')
      .replace(/\s+([。，、；：！？）》】」』”’…,.!?;:)\]]+)/g, '$1')
      .trim();
  }

  let out = '';
  let previous: PinyinTokenKind = 'none';
  let pendingSpace = false;

  for (let index = 0; index < chars.length; index += 1) {
    const source = chars[index] ?? '';
    const token = rawTokens[index] ?? '';
    if (!token) continue;

    if (/\s/.test(source)) {
      pendingSpace = true;
      continue;
    }

    if (OPENING_PUNCT.test(source)) {
      if (out && pendingSpace) out += ' ';
      out += token;
      previous = 'joiner';
      pendingSpace = false;
      continue;
    }

    if (CLOSING_PUNCT.test(source)) {
      out += token;
      pendingSpace = false;
      continue;
    }

    if (JOINER_PUNCT.test(source)) {
      out += token;
      previous = 'joiner';
      pendingSpace = false;
      continue;
    }

    const kind: PinyinTokenKind = /\p{Script=Han}/u.test(source) ? 'syllable' : 'latin';
    const glue = previous === 'joiner' || (previous === 'latin' && kind === 'latin');
    if (out && !glue && (previous !== 'none' || pendingSpace)) out += ' ';
    out += token;
    previous = kind;
    pendingSpace = false;
  }

  return out.replace(/\s+/g, ' ').trim();
}

let phrasebookIndex: Map<string, string> | null = null;

function lookupPhrasebook(input: string): string | null {
  if (!phrasebookIndex) {
    phrasebookIndex = new Map();
    for (const entry of PHRASEBOOK) {
      const key = normalizeEnglish(entry.english);
      if (key && !phrasebookIndex.has(key)) phrasebookIndex.set(key, entry.hanzi);
    }
  }
  const key = normalizeEnglish(input);
  if (!key) return null;
  return phrasebookIndex.get(key) ?? null;
}

// ---------------------------------------------------------------------------
// Online translation (no account, no API key)
// ---------------------------------------------------------------------------

async function fetchJson(url: string): Promise<unknown> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const response = await fetch(url, { signal: controller.signal });
    if (!response.ok) throw new Error(`Translation request failed (${response.status})`);
    return await response.json();
  } finally {
    window.clearTimeout(timer);
  }
}

/** translate.googleapis.com returns per-sentence pairs: [[[translated, source], ...], ...]. */
function parseSentenceEndpoint(data: unknown): string {
  if (!Array.isArray(data) || !Array.isArray(data[0])) return '';
  return (data[0] as unknown[])
    .map((segment) => (Array.isArray(segment) && typeof segment[0] === 'string' ? segment[0] : ''))
    .join('')
    .trim();
}

/** clients5.google.com returns a string or a nested array of translated chunks. */
function parseChunkEndpoint(data: unknown): string {
  if (typeof data === 'string') return data.trim();
  if (!Array.isArray(data)) return '';
  const chunks: string[] = [];
  const walk = (value: unknown) => {
    if (typeof value === 'string') chunks.push(value);
    else if (Array.isArray(value)) value.forEach(walk);
  };
  walk(data);
  return chunks.join('').trim();
}

const ENDPOINTS: Array<{ url: (text: string) => string; parse: (data: unknown) => string }> = [
  {
    url: (text) =>
      `https://translate.googleapis.com/translate_a/single?client=at&sl=en&tl=zh-CN&dt=t&q=${encodeURIComponent(text)}`,
    parse: parseSentenceEndpoint,
  },
  {
    url: (text) =>
      `https://clients5.google.com/translate_a/t?client=dict-chrome-ex&sl=en&tl=zh-CN&q=${encodeURIComponent(text)}`,
    parse: parseChunkEndpoint,
  },
];

async function fetchOnlineTranslation(text: string): Promise<string> {
  let timedOut = false;

  for (const endpoint of ENDPOINTS) {
    try {
      const data = await fetchJson(endpoint.url(text));
      const translated = endpoint.parse(data).replace(/\s+/g, ' ').trim();
      if (translated && hasHanzi(translated)) return translated;
    } catch (error) {
      if ((error as { name?: string } | null)?.name === 'AbortError') timedOut = true;
    }
  }

  if (timedOut) {
    throw new TranslationError('The online translator took too long to answer. Check your connection and try again.');
  }
  throw new TranslationError(
    'Couldn’t reach the online translator. Check your connection and try again, or try a phrase from the built-in phrasebook.',
  );
}

// ---------------------------------------------------------------------------
// Saved translations (recent list + offline cache)
// ---------------------------------------------------------------------------

function isTranslation(value: unknown): value is Translation {
  if (!value || typeof value !== 'object') return false;
  const item = value as Record<string, unknown>;
  return (
    typeof item.english === 'string' &&
    typeof item.hanzi === 'string' &&
    typeof item.pinyin === 'string' &&
    (item.source === 'phrasebook' || item.source === 'google' || item.source === 'original')
  );
}

export function getSavedTranslations(): Translation[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(SAVED_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isTranslation).slice(0, MAX_SAVED);
  } catch {
    return [];
  }
}

function writeSavedTranslations(list: Translation[]): void {
  try {
    window.localStorage.setItem(SAVED_KEY, JSON.stringify(list.slice(0, MAX_SAVED)));
  } catch {
    // Storage can be full or blocked; the current result still works.
  }
}

export function saveTranslation(translation: Translation): void {
  const key = normalizeEnglish(translation.english);
  const rest = getSavedTranslations().filter((entry) => normalizeEnglish(entry.english) !== key);
  writeSavedTranslations([translation, ...rest].slice(0, MAX_SAVED));
}

export function clearSavedTranslations(): void {
  try {
    window.localStorage.removeItem(SAVED_KEY);
  } catch {
    // Nothing to clear.
  }
}

function findSavedTranslation(input: string): Translation | null {
  const key = normalizeEnglish(input);
  if (!key) return null;
  return getSavedTranslations().find((entry) => normalizeEnglish(entry.english) === key) ?? null;
}

// ---------------------------------------------------------------------------
// Public entry point
// ---------------------------------------------------------------------------

export async function translateEnglish(rawInput: string): Promise<Translation> {
  const english = rawInput.replace(/\s+/g, ' ').trim();
  if (!english) throw new TranslationError('Type an English sentence first.');
  if (english.length > MAX_TRANSLATION_LENGTH) {
    throw new TranslationError(`Keep sentences under ${MAX_TRANSLATION_LENGTH} characters.`);
  }

  // Already Chinese (or mixed Hanzi and punctuation): no translation needed.
  if (hasHanzi(english) && !/[A-Za-z]/.test(english)) {
    return { english, hanzi: english, pinyin: await toPinyin(english), source: 'original' };
  }

  const saved = findSavedTranslation(english);
  if (saved) {
    return { ...saved, english, pinyin: saved.pinyin || (await toPinyin(saved.hanzi)) };
  }

  const local = lookupPhrasebook(english);
  if (local) {
    return { english, hanzi: local, pinyin: await toPinyin(local), source: 'phrasebook' };
  }

  const hanzi = await fetchOnlineTranslation(english);
  return { english, hanzi, pinyin: await toPinyin(hanzi), source: 'google' };
}
