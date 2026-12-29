import { ALL_ITEMS, CHARACTER_INFO, MISSIONS } from './course';
import { STORIES } from './stories';
import { CALLS } from './calls';
import { HSK_WORDS } from './hsk';
import { tonelessPinyin } from '../lib/pinyin';

export type GlossaryCategory = 'character' | 'word' | 'phrase';
export type GlossarySource = 'missions' | 'stories' | 'calls' | 'hsk';
export type GlossaryFilter = 'all' | GlossaryCategory;
export type GlossaryDeck = 'all' | 'bookmarked' | 'learning' | 'known' | 'hsk1' | 'hsk2' | 'hsk3';

export interface GlossaryLink {
  kind: GlossarySource;
  id: string;
  label: string;
  href: string;
}

export interface GlossaryExample {
  hanzi: string;
  pinyin: string;
  english: string;
}

export interface GlossaryEntry {
  id: string;
  hanzi: string;
  pinyin: string;
  english: string;
  literal?: string;
  note?: string;
  category: GlossaryCategory;
  /** Lowest HSK level (2.0) that lists this word. */
  hsk?: 1 | 2 | 3;
  sources: GlossarySource[];
  links: GlossaryLink[];
  example?: GlossaryExample;
}

export const GLOSSARY_FILTERS: { id: GlossaryFilter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'character', label: 'Characters' },
  { id: 'word', label: 'Words' },
  { id: 'phrase', label: 'Phrases' },
];

export const GLOSSARY_DECKS: { id: GlossaryDeck; label: string }[] = [
  { id: 'all', label: 'All cards' },
  { id: 'bookmarked', label: 'Bookmarked' },
  { id: 'learning', label: 'Still learning' },
  { id: 'known', label: 'Known' },
  { id: 'hsk1', label: 'HSK 1' },
  { id: 'hsk2', label: 'HSK 2' },
  { id: 'hsk3', label: 'HSK 3' },
];

const CATEGORY_LABELS: Record<GlossaryCategory, string> = {
  character: 'character',
  word: 'word',
  phrase: 'phrase',
};

export function glossaryCategoryLabel(category: GlossaryCategory): string {
  return CATEGORY_LABELS[category];
}

function categoryFor(hanzi: string): GlossaryCategory {
  const count = (hanzi.match(/\p{Script=Han}/gu) ?? []).length;
  if (count <= 1) return 'character';
  if (/[。？！?!]/.test(hanzi) || count > 3) return 'phrase';
  return 'word';
}

const entries = new Map<string, GlossaryEntry>();

function addEntry(
  hanzi: string,
  pinyinText: string,
  english: string,
  source: GlossarySource,
  extra: { literal?: string; note?: string; hsk?: 1 | 2 | 3; link?: GlossaryLink } = {},
): void {
  // Sentences and phrases keep one card even if one source adds a full stop.
  const key = hanzi.replace(/[。？！?!]+$/g, '');
  const existing = entries.get(key);
  const link = extra.link;
  const addLink = (entry: GlossaryEntry) => {
    if (!link) return;
    if (!entry.links.some((item) => item.href === link.href)) entry.links.push(link);
  };
  if (existing) {
    if (!existing.sources.includes(source)) existing.sources.push(source);
    if (!existing.literal && extra.literal) existing.literal = extra.literal;
    if (!existing.note && extra.note) existing.note = extra.note;
    addLink(existing);
    return;
  }
  const entry: GlossaryEntry = {
    id: key,
    hanzi,
    pinyin: pinyinText,
    english,
    literal: extra.literal,
    note: extra.note,
    category: categoryFor(hanzi),
    hsk: extra.hsk,
    sources: [source],
    links: [],
  };
  addLink(entry);
  entries.set(key, entry);
}

const missionForItem = new Map<string, (typeof MISSIONS)[number]>();
for (const mission of MISSIONS) {
  for (const item of mission.items) missionForItem.set(item.id, mission);
}

function missionLink(itemId: string): GlossaryLink | undefined {
  const mission = missionForItem.get(itemId);
  if (!mission) return undefined;
  return {
    kind: 'missions',
    id: mission.id,
    label: `Mission ${mission.number} · ${mission.title}`,
    href: `/missions/${mission.id}`,
  };
}

// Mission words and phrases first: they carry the clearest English and usage notes.
for (const item of ALL_ITEMS) {
  addEntry(item.hanzi, item.pinyin, item.meaning, 'missions', {
    literal: item.literal,
    note: item.note,
    link: missionLink(item.id),
  });
}

// Single-character notes from the writing course fill gaps and character-only cards.
for (const info of Object.values(CHARACTER_INFO)) {
  addEntry(info.char, info.pinyin, info.gloss, 'missions', {
    note: info.note,
    link: missionLink(info.wordId),
  });
}

for (const story of STORIES) {
  for (const word of story.glossary) {
    addEntry(word.hanzi, word.pinyin, word.english, 'stories', {
      note: word.note,
      link: {
        kind: 'stories',
        id: story.id,
        label: `Story · ${story.title}`,
        href: `/stories/${story.id}`,
      },
    });
  }
}

for (const call of CALLS) {
  for (const turn of call.turns) {
    for (const word of turn.words) {
      addEntry(word.hanzi, word.pinyin, word.english, 'calls', {
        link: {
          kind: 'calls',
          id: call.id,
          label: `Call · ${call.title}`,
          href: `/call/${call.id}`,
        },
      });
    }
  }
}

// HSK 2.0 word lists. Words already in the course keep the course's meaning and
// add the HSK link. A hanzi with two readings (e.g. 还 hái / huán) becomes one
// card with both readings and both meanings.
const hskOnly = new Set<string>();
for (const word of HSK_WORDS) {
  const key = word.hanzi.replace(/[。？！?!]+$/g, '');
  const link: GlossaryLink = {
    kind: 'hsk',
    id: `hsk-${word.level}`,
    label: `HSK ${word.level}`,
    href: `/glossary?deck=hsk${word.level}`,
  };
  const existing = entries.get(key);
  if (!existing) {
    addEntry(word.hanzi, word.pinyin, word.english, 'hsk', { link, hsk: word.level });
    hskOnly.add(key);
    continue;
  }
  if (!existing.sources.includes('hsk')) existing.sources.push('hsk');
  if (existing.hsk === undefined || word.level < existing.hsk) existing.hsk = word.level;
  if (!existing.links.some((item) => item.href === link.href)) existing.links.push(link);
  const readings = existing.pinyin.split(' / ');
  const hasReading = readings.some((reading) => tonelessPinyin(reading) === tonelessPinyin(word.pinyin));
  if (!hasReading) {
    // A new HSK reading for a word already in the course (e.g. 还 hái / huán).
    existing.pinyin = `${existing.pinyin} / ${word.pinyin}`;
    existing.english = `${existing.english} / ${word.english}`;
    continue;
  }
  if (!hskOnly.has(key)) continue;
  const senses = existing.english.split(' / ');
  if (!senses.includes(word.english)) existing.english = `${existing.english} / ${word.english}`;
}

function findExample(entry: GlossaryEntry): GlossaryExample | undefined {
  const candidates = ALL_ITEMS.filter((item) => item.hanzi !== entry.hanzi && item.hanzi.includes(entry.hanzi));
  const chosen = candidates.find((item) => item.hanzi.includes('。')) ?? candidates[0];
  return chosen ? { hanzi: chosen.hanzi, pinyin: chosen.pinyin, english: chosen.meaning } : undefined;
}

function sortKey(entry: GlossaryEntry): string {
  return tonelessPinyin(entry.pinyin).replace(/\s+/g, '');
}

export const GLOSSARY: GlossaryEntry[] = [...entries.values()]
  .map((entry) => ({ ...entry, example: findExample(entry) }))
  .sort((a, b) => sortKey(a).localeCompare(sortKey(b)) || a.hanzi.localeCompare(b.hanzi));

export const GLOSSARY_BY_ID: Record<string, GlossaryEntry> = Object.fromEntries(
  GLOSSARY.map((entry) => [entry.id, entry]),
);

export function glossaryCount(category: GlossaryFilter): number {
  if (category === 'all') return GLOSSARY.length;
  return GLOSSARY.filter((entry) => entry.category === category).length;
}

export function matchesGlossaryQuery(entry: GlossaryEntry, rawQuery: string): boolean {
  const query = rawQuery.trim().toLowerCase();
  if (!query) return true;
  if (entry.hanzi.includes(query)) return true;
  if (entry.english.toLowerCase().includes(query)) return true;

  const queryPlain = tonelessPinyin(query).replace(/\s+/g, '');
  if (!queryPlain) return false;
  const pinyinPlain = tonelessPinyin(entry.pinyin).replace(/\s+/g, '');
  return pinyinPlain.includes(queryPlain);
}
