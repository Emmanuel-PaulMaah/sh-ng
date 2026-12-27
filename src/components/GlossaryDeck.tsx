import { useCallback, useEffect, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from 'react';
import { createPortal } from 'react-dom';
import { Bookmark, BookmarkCheck, ChevronUp, Mic, RotateCw, X } from 'lucide-react';
import { glossaryCategoryLabel, type GlossaryEntry } from '../data/glossary';
import { hanziCount } from '../lib/pinyin';
import type { SpeechScoreResult } from '../lib/pronunciation';
import { PinyinText } from './PinyinText';
import { ReadAloudMic } from './ReadAloudMic';
import { SpeechScore } from './SpeechScore';
import { SpeakButton } from './SpeakerButton';
import { TraceChar } from './TraceChar';

const SWIPE_DISTANCE = 84;

interface GlossaryDeckProps {
  entries: readonly GlossaryEntry[];
  initialIndex?: number;
  bookmarks: readonly string[];
  ratings: Record<string, 'known' | 'learning' | undefined>;
  onBookmark: (entryId: string) => void;
  onRate: (entryId: string, rating: 'known' | 'learning' | null) => void;
  onClose: () => void;
}

function traceWidthFor(charCount: number): string {
  if (charCount <= 1) return 'min(56vw, 232px)';
  if (charCount === 2) return 'min(34vw, 142px)';
  if (charCount <= 4) return 'min(21vw, 108px)';
  if (charCount <= 8) return 'min(15vw, 82px)';
  if (charCount <= 12) return 'clamp(42px, 11vw, 64px)';
  return 'clamp(34px, 9vw, 50px)';
}

export function GlossaryDeck({
  entries,
  initialIndex = 0,
  bookmarks,
  ratings,
  onBookmark,
  onRate,
  onClose,
}: GlossaryDeckProps) {
  const [index, setIndex] = useState(() => Math.max(0, Math.min(entries.length - 1, initialIndex)));
  const [flipped, setFlipped] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [dragY, setDragY] = useState(0);
  const [dragX, setDragX] = useState(0);
  const [speakOpen, setSpeakOpen] = useState(false);
  const [speakResult, setSpeakResult] = useState<SpeechScoreResult | null>(null);
  const [speakSelfRated, setSpeakSelfRated] = useState(false);
  const [micKey, setMicKey] = useState(0);

  const entriesRef = useRef(entries);
  entriesRef.current = entries;
  const dragRef = useRef<{
    startX: number;
    startY: number;
    startT: number;
    active: boolean;
  } | null>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  const safeIndex = entries.length ? Math.max(0, Math.min(index, entries.length - 1)) : 0;
  const entry = entries[safeIndex];

  const goNext = useCallback(() => {
    setIndex((current) => Math.min(entriesRef.current.length - 1, current + 1));
  }, []);

  const goPrev = useCallback(() => {
    setIndex((current) => Math.max(0, current - 1));
  }, []);

  const flip = useCallback(() => {
    setFlipped((value) => !value);
  }, []);

  // Reset the per-card view whenever the card changes.
  useEffect(() => {
    setFlipped(false);
    setDragging(false);
    setDragY(0);
    setDragX(0);
    setSpeakOpen(false);
    setSpeakResult(null);
    setSpeakSelfRated(false);
    setMicKey((value) => value + 1);
  }, [safeIndex]);

  useEffect(() => {
    if (entries.length === 0) onClose();
  }, [entries.length, onClose]);

  // Lock the page behind the deck and focus the close button.
  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeRef.current?.focus({ preventScroll: true });
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, []);

  // Keyboard controls.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      const interactive =
        target && (/^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName) || Boolean(target.closest('button, a')));
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
        return;
      }
      if (interactive) return;
      if (event.key === 'ArrowUp' || event.key === 'ArrowRight' || event.key === 'PageDown') {
        event.preventDefault();
        goNext();
      } else if (event.key === 'ArrowDown' || event.key === 'ArrowLeft' || event.key === 'PageUp') {
        event.preventDefault();
        goPrev();
      } else if (event.key === ' ' || event.key.toLowerCase() === 'f') {
        event.preventDefault();
        flip();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [flip, goNext, goPrev, onClose]);

  // Swipe and tap handling on the card stage.
  useEffect(() => {
    const onMove = (event: PointerEvent) => {
      const drag = dragRef.current;
      if (!drag) return;
      const dy = event.clientY - drag.startY;
      const dx = event.clientX - drag.startX;
      if (!drag.active) {
        if (Math.abs(dy) > 8 && Math.abs(dy) >= Math.abs(dx)) drag.active = true;
        else if (Math.abs(dx) > 14) {
          dragRef.current = null;
          return;
        } else {
          return;
        }
      }
      setDragging(true);
      setDragY(dy);
      setDragX(dx * 0.25);
    };

    const onUp = (event: PointerEvent) => {
      const drag = dragRef.current;
      if (!drag) return;
      dragRef.current = null;
      const dy = event.clientY - drag.startY;
      const elapsed = performance.now() - drag.startT;
      if (drag.active) {
        const fast = elapsed < 280 && Math.abs(dy) > 36;
        if (dy < -SWIPE_DISTANCE || (fast && dy < 0)) goNext();
        else if (dy > SWIPE_DISTANCE || (fast && dy > 0)) goPrev();
        setDragging(false);
        setDragY(0);
        setDragX(0);
        return;
      }
      if (Math.abs(dy) < 8) {
        const target = event.target as HTMLElement | null;
        if (!target?.closest('button, a, input, textarea, select, [data-no-swipe]')) flip();
      }
    };

    const onCancel = () => {
      dragRef.current = null;
      setDragging(false);
      setDragY(0);
      setDragX(0);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onCancel);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onCancel);
    };
  }, [flip, goNext, goPrev]);

  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    const target = event.target as HTMLElement;
    if (target.closest('button, a, input, textarea, select, [data-no-swipe]')) return;
    dragRef.current = {
      startX: event.clientX,
      startY: event.clientY,
      startT: performance.now(),
      active: false,
    };
  };

  if (!entry) return null;

  const chars = entry.hanzi.match(/\p{Script=Han}/gu) ?? [];
  const traceWidth = traceWidthFor(chars.length || 1);
  const isBookmarked = bookmarks.includes(entry.id);
  const rating = ratings[entry.id];
  const previous = entries[safeIndex - 1];
  const next = entries[safeIndex + 1];

  const dragProgress = Math.min(1, Math.abs(dragY) / 220);
  const dragEase = 'transform 0.34s cubic-bezier(0.22, 0.8, 0.3, 1), opacity 0.24s ease';
  const currentStyle: CSSProperties = {
    transform: `translate3d(${dragX}px, ${dragY}px, 0) rotate(${dragX * 0.02}deg)`,
    transition: dragging ? 'none' : 'transform 0.34s cubic-bezier(0.22, 0.8, 0.3, 1)',
    opacity: 1 - Math.min(0.25, Math.abs(dragY) / 700),
  };
  const nextStyle: CSSProperties = {
    transform: `translate3d(0, ${(1 - dragProgress) * 30}px, 0) scale(${0.93 + 0.07 * dragProgress})`,
    transition: dragging ? 'none' : dragEase,
    opacity: dragY > 0 ? 0 : 1,
  };
  const prevStyle: CSSProperties = {
    transform: `translate3d(0, ${-(1 - dragProgress) * 30}px, 0) scale(${0.93 + 0.07 * dragProgress})`,
    transition: dragging ? 'none' : dragEase,
    opacity: dragY > 0 ? 1 : 0,
  };

  const overlay = (
    <div className="deck-overlay" role="dialog" aria-modal="true" aria-label="Full-screen glossary cards">
      <header className="deck-bar">
        <button ref={closeRef} type="button" className="icon-btn deck-bar__close" onClick={onClose} aria-label="Close full-screen deck">
          <X size={20} aria-hidden="true" />
        </button>
        <div className="deck-bar__info">
          <span className="deck-bar__count">
            {safeIndex + 1} / {entries.length}
          </span>
          <span className="deck-bar__hint">Swipe up for next · swipe down for back</span>
        </div>
        <button
          type="button"
          className={`icon-btn deck-bar__bookmark ${isBookmarked ? 'is-active' : ''}`.trim()}
          onClick={() => onBookmark(entry.id)}
          aria-pressed={isBookmarked}
          aria-label={isBookmarked ? `Remove bookmark for ${entry.hanzi}` : `Bookmark ${entry.hanzi}`}
        >
          {isBookmarked ? <BookmarkCheck size={19} aria-hidden="true" /> : <Bookmark size={19} aria-hidden="true" />}
        </button>
      </header>
      <div className="deck-progress" aria-hidden="true">
        <span style={{ width: `${((safeIndex + 1) / entries.length) * 100}%` }} />
      </div>

      <div className="deck-stage" onPointerDown={onPointerDown}>
        {next ? (
          <div className="deck-behind deck-behind--next" style={nextStyle} aria-hidden="true">
            <span className="deck-behind__kind">{glossaryCategoryLabel(next.category)}</span>
            <span className="hanzi deck-behind__hanzi" lang="zh-Hans">
              {next.hanzi}
            </span>
          </div>
        ) : null}
        {previous ? (
          <div className="deck-behind deck-behind--prev" style={prevStyle} aria-hidden="true">
            <span className="deck-behind__kind">{glossaryCategoryLabel(previous.category)}</span>
            <span className="hanzi deck-behind__hanzi" lang="zh-Hans">
              {previous.hanzi}
            </span>
          </div>
        ) : null}

        <div className="deck-slot" style={currentStyle}>
          <article key={entry.id} className={`deck-card ${flipped ? 'is-flipped' : ''}`.trim()}>
            <div className="deck-card__inner">
              <section className="deck-card__face deck-card__face--front" aria-hidden={flipped}>
                <span className="deck-card__kind">{glossaryCategoryLabel(entry.category)}</span>
                <div className="deck-traces">
                  {chars.length > 0 ? (
                    chars.map((char, charIndex) => (
                      <TraceChar key={`${entry.id}-${charIndex}-${char}`} char={char} width={traceWidth} />
                    ))
                  ) : (
                    <span className="hanzi deck-card__hanzi" lang="zh-Hans">
                      {entry.hanzi}
                    </span>
                  )}
                </div>
                <p className="deck-card__hint">
                  Trace each character · tap the card to flip
                </p>
                {hanziCount(entry.hanzi) > 0 ? (
                  <span className="deck-card__pinyin-peek">
                    {chars.length} {chars.length === 1 ? 'character' : 'characters'}
                  </span>
                ) : null}
                <span className="deck-swipe-handle" aria-hidden="true">
                  <ChevronUp size={15} />
                  Swipe up for next card
                </span>
              </section>

              <section className="deck-card__face deck-card__face--back" aria-hidden={!flipped}>
                <span className="deck-card__kind">Meaning</span>
                <span className="hanzi deck-card__back-hanzi" lang="zh-Hans">
                  {entry.hanzi}
                </span>
                <span className="deck-card__pinyin">
                  <PinyinText pinyin={entry.pinyin} />
                </span>
                <span className="deck-card__english">{entry.english}</span>
                {entry.literal ? <span className="deck-card__literal">Literally: {entry.literal}</span> : null}
                {entry.example ? (
                  <span className="deck-card__example">
                    <span className="hanzi" lang="zh-Hans">
                      {entry.example.hanzi}
                    </span>{' '}
                    {entry.example.english}
                  </span>
                ) : null}
                {entry.note ? <span className="deck-card__note">{entry.note}</span> : null}
                <div className="deck-card__rate" role="group" aria-label={`How well do you know ${entry.hanzi}?`}>
                  <button
                    type="button"
                    className={`flip-rate ${rating === 'learning' ? 'is-active' : ''}`.trim()}
                    aria-pressed={rating === 'learning'}
                    onClick={() => onRate(entry.id, rating === 'learning' ? null : 'learning')}
                  >
                    Still learning
                  </button>
                  <button
                    type="button"
                    className={`flip-rate ${rating === 'known' ? 'is-active' : ''}`.trim()}
                    aria-pressed={rating === 'known'}
                    onClick={() => onRate(entry.id, rating === 'known' ? null : 'known')}
                  >
                    I know this
                  </button>
                </div>
              </section>
            </div>
          </article>
        </div>
      </div>

      <div className="deck-controls">
        <button type="button" className="deck-ctrl" onClick={flip} aria-pressed={flipped}>
          <RotateCw size={18} aria-hidden="true" />
          <span>{flipped ? 'Character' : 'Flip'}</span>
        </button>
        <SpeakButton
          text={entry.hanzi}
          size="md"
          variant="soft"
          label="Hear"
          className="deck-ctrl deck-ctrl--speak"
          ariaLabel={`Hear ${entry.hanzi}`}
        />
        <button
          type="button"
          className={`deck-ctrl ${speakOpen ? 'is-active' : ''}`.trim()}
          onClick={() => setSpeakOpen((value) => !value)}
          aria-expanded={speakOpen}
        >
          <Mic size={18} aria-hidden="true" />
          <span>Say it</span>
        </button>
      </div>

      {speakOpen ? (
        <section className="deck-speak" aria-label={`Say ${entry.hanzi}`}>
          <div className="deck-speak__head">
            <p className="deck-speak__title">
              Say <span className="hanzi" lang="zh-Hans">{entry.hanzi}</span>
              <span className="deck-speak__pinyin"> {entry.pinyin}</span>
            </p>
            <button
              type="button"
              className="icon-btn deck-speak__close"
              onClick={() => setSpeakOpen(false)}
              aria-label="Close speaking panel"
            >
              <X size={18} aria-hidden="true" />
            </button>
          </div>
          <div className="deck-speak__body">
            <ReadAloudMic
              key={`${entry.id}-${micKey}`}
              targets={[entry]}
              onResult={(result) => {
                setSpeakResult(result);
                setSpeakSelfRated(false);
              }}
              onSelfRated={() => {
                setSpeakResult(null);
                setSpeakSelfRated(true);
              }}
              idleTitle="Tap the mic and say it"
              idleSub="Say the whole word clearly. I will show what I heard and what to change."
            />
            {speakResult ? <SpeechScore result={speakResult} compact /> : null}
            {speakSelfRated ? (
              <p className="score-clear">Marked as practiced. Compare with the model whenever you like.</p>
            ) : null}
          </div>
        </section>
      ) : null}
    </div>
  );

  return createPortal(overlay, document.body);
}
