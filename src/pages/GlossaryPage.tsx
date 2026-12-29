import { useEffect, useMemo, useRef, useState } from 'react';
import { Bookmark, BookmarkCheck, Layers, Maximize2, Repeat2, RotateCcw, Search, Shuffle, X } from 'lucide-react';
import {
  GLOSSARY,
  GLOSSARY_DECKS,
  GLOSSARY_FILTERS,
  glossaryCategoryLabel,
  glossaryCount,
  matchesGlossaryQuery,
  type GlossaryDeck,
  type GlossaryEntry,
  type GlossaryFilter,
} from '../data/glossary';
import { pluralize } from '../lib/format';
import { dueCount } from '../lib/progress';
import { useProgress } from '../lib/ProgressContext';
import { navigate, useRoute } from '../lib/router';
import { GlossaryDeck as CardDeck } from '../components/GlossaryDeck';
import { PinyinText } from '../components/PinyinText';
import { SpeakButton } from '../components/SpeakerButton';

function shuffledIds(ids: readonly string[]): string[] {
  const copy = [...ids];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function GlossaryPage() {
  const { progress, toggleBookmark, rateGlossary } = useProgress();
  const pageRef = useRef<HTMLDivElement>(null);
  const route = useRoute();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<GlossaryFilter>('all');
  const requestedDeck = route.query.get('deck');
  const deck: GlossaryDeck = GLOSSARY_DECKS.some((option) => option.id === requestedDeck)
    ? (requestedDeck as GlossaryDeck)
    : 'all';
  const setDeck = (next: GlossaryDeck) => {
    navigate(next === 'all' ? '/glossary' : `/glossary?deck=${next}`);
  };
  const [order, setOrder] = useState<string[]>(() => GLOSSARY.map((entry) => entry.id));
  const [flipped, setFlipped] = useState<Set<string>>(() => new Set());
  const [deckOpen, setDeckOpen] = useState(false);
  const due = dueCount(progress);
  const known = progress.glossaryKnown;

  const filtered = useMemo(() => {
    const list = GLOSSARY.filter((entry) => {
      if (filter !== 'all' && entry.category !== filter) return false;
      if (deck === 'bookmarked' && !progress.bookmarks.includes(entry.id)) return false;
      if (deck === 'learning' && known[entry.id] !== 'learning') return false;
      if (deck === 'known' && known[entry.id] !== 'known') return false;
      if (deck === 'hsk1' && entry.hsk !== 1) return false;
      if (deck === 'hsk2' && entry.hsk !== 2) return false;
      if (deck === 'hsk3' && entry.hsk !== 3) return false;
      return matchesGlossaryQuery(entry, query);
    });
    const position = new Map(order.map((id, index) => [id, index]));
    return [...list].sort((a, b) => (position.get(a.id) ?? 0) - (position.get(b.id) ?? 0));
  }, [deck, filter, known, order, progress.bookmarks, query]);

  const allFlipped = filtered.length > 0 && filtered.every((entry) => flipped.has(entry.id));
  const hasActiveFilter = query.trim().length > 0 || filter !== 'all' || deck !== 'all';
  const bookmarkedCount = progress.bookmarks.length;
  const learningCount = GLOSSARY.filter((entry) => known[entry.id] === 'learning').length;
  const knownCount = GLOSSARY.filter((entry) => known[entry.id] === 'known').length;

  const deckCount = (option: GlossaryDeck): number => {
    if (option === 'bookmarked') return bookmarkedCount;
    if (option === 'learning') return learningCount;
    if (option === 'known') return knownCount;
    if (option === 'hsk1' || option === 'hsk2' || option === 'hsk3') {
      const level = Number(option.slice(3));
      return GLOSSARY.filter((entry) => entry.hsk === level).length;
    }
    return GLOSSARY.length;
  };

  useEffect(() => {
    if (deckOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target && (/^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName) || target.isContentEditable)) return;
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const toggles = Array.from(
        pageRef.current?.querySelectorAll<HTMLButtonElement>('.flip-card__toggle') ?? [],
      );
      if (event.key.toLowerCase() === 's') {
        event.preventDefault();
        setOrder(shuffledIds(GLOSSARY.map((entry) => entry.id)));
        return;
      }
      if (event.key.toLowerCase() === 'f') {
        const current = toggles.find((button) => button === document.activeElement) ?? toggles[0];
        current?.click();
        return;
      }
      if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
        if (toggles.length === 0) return;
        event.preventDefault();
        const activeIndex = toggles.findIndex((button) => button === document.activeElement);
        const nextIndex =
          event.key === 'ArrowRight'
            ? activeIndex < 0
              ? 0
              : (activeIndex + 1) % toggles.length
            : activeIndex <= 0
              ? toggles.length - 1
              : activeIndex - 1;
        toggles[nextIndex]?.focus();
        toggles[nextIndex]?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [deckOpen]);

  const toggleCard = (id: string) => {
    setFlipped((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleAll = () => {
    setFlipped((current) => {
      const next = new Set(current);
      if (allFlipped) {
        for (const entry of filtered) next.delete(entry.id);
      } else {
        for (const entry of filtered) next.add(entry.id);
      }
      return next;
    });
  };

  const clearFilters = () => {
    setQuery('');
    setFilter('all');
    setDeck('all');
  };

  return (
    <div className="page page--glossary" ref={pageRef}>
      <header className="page-head">
        <h1 className="page-title">Words to keep</h1>
        <p className="page-lede">
          Every character, word, and phrase from the course, stories, and the HSK 1–3 word lists, on flip cards.
          Read the Chinese, say it aloud, then flip to check pinyin and English. Bookmark cards or mark the ones
          you are still learning.
        </p>
      </header>

      <section className="glossary-toolbar card" aria-label="Find a card">
        <div className="glossary-search">
          <Search size={17} className="glossary-search__icon" aria-hidden="true" />
          <label htmlFor="glossary-search-input" className="sr-only">
            Search the glossary by Chinese, pinyin, or English
          </label>
          <input
            id="glossary-search-input"
            type="search"
            className="glossary-search__input"
            placeholder="Search Chinese, pinyin, or English"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            autoComplete="off"
            spellCheck={false}
          />
          {query ? (
            <button type="button" className="glossary-search__clear" onClick={() => setQuery('')} aria-label="Clear search">
              <X size={16} aria-hidden="true" />
            </button>
          ) : null}
        </div>

        <div className="glossary-filters" role="group" aria-label="Filter cards by kind">
          {GLOSSARY_FILTERS.map((option) => (
            <button
              key={option.id}
              type="button"
              className={`glossary-filter ${filter === option.id ? 'is-active' : ''}`.trim()}
              aria-pressed={filter === option.id}
              onClick={() => setFilter(option.id)}
            >
              {option.label}
              <span className="glossary-filter__count">{glossaryCount(option.id)}</span>
            </button>
          ))}
        </div>

        <div className="glossary-decks" role="group" aria-label="Choose a deck">
          {GLOSSARY_DECKS.map((option) => (
            <button
              key={option.id}
              type="button"
              className={`glossary-filter glossary-filter--deck ${deck === option.id ? 'is-active' : ''}`.trim()}
              aria-pressed={deck === option.id}
              onClick={() => setDeck(option.id)}
            >
              {option.label}
              <span className="glossary-filter__count">{deckCount(option.id)}</span>
            </button>
          ))}
          {due > 0 ? (
            <button type="button" className="glossary-tool glossary-tool--due" onClick={() => navigate('/review')}>
              <Repeat2 size={15} aria-hidden="true" />
              Review {pluralize(due, 'due word')}
            </button>
          ) : null}
        </div>

        <div className="glossary-tools">
          <button
            type="button"
            className="glossary-tool glossary-tool--deck"
            onClick={() => setDeckOpen(true)}
            disabled={filtered.length === 0}
          >
            <Maximize2 size={15} aria-hidden="true" />
            Full-screen deck
          </button>
          <button type="button" className="glossary-tool" onClick={() => setOrder(shuffledIds(GLOSSARY.map((entry) => entry.id)))}>
            <Shuffle size={15} aria-hidden="true" />
            Shuffle
          </button>
          <button type="button" className="glossary-tool" onClick={toggleAll} disabled={filtered.length === 0}>
            {allFlipped ? <RotateCcw size={15} aria-hidden="true" /> : <Layers size={15} aria-hidden="true" />}
            {allFlipped ? 'Turn all back' : 'Flip all'}
          </button>
        </div>
      </section>

      <div className="glossary-status">
        <span>
          Showing {filtered.length} of {GLOSSARY.length} cards
          {hasActiveFilter ? ' · filtered' : ''}
        </span>
        <span className="glossary-status__hint">
          Tap a card to flip · open the full-screen deck to swipe, trace, and speak · keys: F flip, ← → next, S shuffle
        </span>
      </div>

      {filtered.length === 0 ? (
        <div className="glossary-empty card">
          <p className="empty-card__title">No cards match that search.</p>
          <p className="empty-card__body">
            {deck !== 'all'
              ? 'This deck is empty for now. Bookmark cards or mark “Still learning” after you flip one.'
              : 'Try an English word like “tea”, pinyin like “cha”, or a Chinese character like 茶.'}
          </p>
          <button type="button" className="btn btn--primary" onClick={clearFilters}>
            Clear search and filters
          </button>
        </div>
      ) : (
        <ul className="flip-grid" aria-label="Glossary flip cards">
          {filtered.map((entry) => (
            <GlossaryCard
              key={entry.id}
              entry={entry}
              isFlipped={flipped.has(entry.id)}
              isBookmarked={progress.bookmarks.includes(entry.id)}
              rating={known[entry.id]}
              onToggle={() => toggleCard(entry.id)}
              onBookmark={() => toggleBookmark(entry.id)}
              onRate={(rating) => rateGlossary(entry.id, rating)}
            />
          ))}
        </ul>
      )}

      <p className="glossary-footnote">
        {pluralize(GLOSSARY.length, 'card')} in all. Cards come from the missions, stories, call scripts, and the
        HSK 1–3 word lists — the same words you meet in the lessons.
      </p>

      {deckOpen && filtered.length > 0 ? (
        <CardDeck
          entries={filtered}
          bookmarks={progress.bookmarks}
          ratings={known}
          onBookmark={toggleBookmark}
          onRate={rateGlossary}
          onClose={() => setDeckOpen(false)}
        />
      ) : null}
    </div>
  );
}

function GlossaryCard({
  entry,
  isFlipped,
  isBookmarked,
  rating,
  onToggle,
  onBookmark,
  onRate,
}: {
  entry: GlossaryEntry;
  isFlipped: boolean;
  isBookmarked: boolean;
  rating: 'known' | 'learning' | undefined;
  onToggle: () => void;
  onBookmark: () => void;
  onRate: (rating: 'known' | 'learning' | null) => void;
}) {
  const length = entry.hanzi.length;
  const sizeClass = length > 5 ? 'is-long' : length > 2 ? 'is-mid' : '';

  return (
    <li className="flip-item">
      <article className={`flip-card ${isFlipped ? 'is-flipped' : ''}`.trim()}>
        <div className="flip-card__tools">
          <button
            type="button"
            className={`flip-card__bookmark ${isBookmarked ? 'is-active' : ''}`.trim()}
            onClick={onBookmark}
            aria-pressed={isBookmarked}
            aria-label={isBookmarked ? `Remove bookmark for ${entry.hanzi}` : `Bookmark ${entry.hanzi}`}
          >
            {isBookmarked ? <BookmarkCheck size={16} aria-hidden="true" /> : <Bookmark size={16} aria-hidden="true" />}
          </button>
          <SpeakButton
            text={entry.hanzi}
            size="sm"
            variant="soft"
            className="flip-card__speak"
            ariaLabel={`Hear ${entry.hanzi}`}
          />
        </div>
        <button
          type="button"
          className="flip-card__toggle"
          onClick={onToggle}
          aria-pressed={isFlipped}
          aria-label={isFlipped ? `Show Chinese for ${entry.hanzi}` : `Show meaning for ${entry.hanzi}`}
        >
          <span className="flip-card__inner">
            <span className="flip-card__face flip-card__face--front" aria-hidden={isFlipped}>
              <span className="flip-card__kind">{glossaryCategoryLabel(entry.category)}</span>
              <span className={`hanzi flip-card__hanzi ${sizeClass}`.trim()} lang="zh-Hans">
                {entry.hanzi}
              </span>
              <span className="flip-card__hint">Tap to flip</span>
            </span>
            <span className="flip-card__face flip-card__face--back" aria-hidden={!isFlipped}>
              <span className="flip-card__pinyin">
                <PinyinText pinyin={entry.pinyin} />
              </span>
              <span className="flip-card__english">{entry.english}</span>
              {entry.literal ? <span className="flip-card__literal">Literally: {entry.literal}</span> : null}
              {entry.example ? (
                <span className="flip-card__example">
                  <span className="hanzi" lang="zh-Hans">
                    {entry.example.hanzi}
                  </span>{' '}
                  {entry.example.english}
                </span>
              ) : null}
              {entry.note ? <span className="flip-card__note">{entry.note}</span> : null}
            </span>
          </span>
        </button>
      </article>

      {isFlipped ? (
        <div className="flip-card__rate" role="group" aria-label={`How well do you know ${entry.hanzi}?`}>
          <button
            type="button"
            className={`flip-rate ${rating === 'learning' ? 'is-active' : ''}`.trim()}
            aria-pressed={rating === 'learning'}
            onClick={() => onRate(rating === 'learning' ? null : 'learning')}
          >
            Still learning
          </button>
          <button
            type="button"
            className={`flip-rate ${rating === 'known' ? 'is-active' : ''}`.trim()}
            aria-pressed={rating === 'known'}
            onClick={() => onRate(rating === 'known' ? null : 'known')}
          >
            I know this
          </button>
        </div>
      ) : null}

      {entry.links.length > 0 ? (
        <div className="flip-card__links">
          {entry.links.slice(0, 2).map((link) => (
            <a
              key={link.href}
              href={`#${link.href}`}
              onClick={(event) => {
                event.preventDefault();
                navigate(link.href);
              }}
            >
              {link.label}
            </a>
          ))}
        </div>
      ) : null}
    </li>
  );
}
