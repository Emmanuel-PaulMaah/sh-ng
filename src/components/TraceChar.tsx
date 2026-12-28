import { useEffect, useRef, useState } from 'react';
import HanziWriter from 'hanzi-writer';
import { CheckCircle2, LoaderCircle } from 'lucide-react';
import { PracticeGrid } from './PracticeGrid';

interface TraceCharProps {
  char: string;
  /** CSS width for the square board, e.g. '120px'. */
  width?: string;
}

type TracePhase = 'loading' | 'tracing' | 'done' | 'error';

/**
 * A compact, directly traceable character board for flash-card decks.
 * The outline is visible from the start; each stroke is traced in order and a
 * wrong stroke shows the red hint. Touch events stay inside the board so the
 * deck swipe does not fire while tracing.
 */
export function TraceChar({ char, width = '120px' }: TraceCharProps) {
  const frameRef = useRef<HTMLDivElement>(null);
  const mountRef = useRef<HTMLDivElement>(null);
  const [phase, setPhase] = useState<TracePhase>('loading');
  const [hinted, setHinted] = useState(false);

  useEffect(() => {
    let cancelled = false;
    let observer: ResizeObserver | null = null;
    let writer: HanziWriter | null = null;
    const frame = frameRef.current;
    const mount = mountRef.current;
    if (!frame || !mount) return;

    setPhase('loading');
    setHinted(false);
    mount.innerHTML = '';

    const load = async () => {
      try {
        const response = await fetch(`${import.meta.env.BASE_URL}hanzi-data/${encodeURIComponent(char)}.json`);
        if (!response.ok) throw new Error(`No stroke data for ${char}`);
        const data = (await response.json()) as { strokes: string[]; medians: number[][][] };
        if (cancelled) return;

        const size = Math.max(44, Math.round(frame.clientWidth || 120));
        writer = HanziWriter.create(mount, char, {
          width: size,
          height: size,
          padding: 4,
          charDataLoader: () => data,
          showOutline: true,
          showCharacter: false,
          strokeColor: '#030303',
          radicalColor: '#030303',
          outlineColor: '#D4D4D4',
          highlightColor: '#3476D8',
          highlightCompleteColor: '#3476D8',
          drawingColor: '#B91C1C',
          drawingWidth: 6,
          strokeWidth: 2.2,
          outlineWidth: 1.6,
          drawingFadeDuration: 220,
        });

        observer = new ResizeObserver(() => {
          const nextWidth = Math.round(frame.clientWidth);
          if (nextWidth > 0 && writer) {
            writer.updateDimensions({ width: nextWidth, height: nextWidth, padding: 4 });
          }
        });
        observer.observe(frame);

        setPhase('tracing');
        void writer.quiz({
          leniency: 1.15,
          showHintAfterMisses: 1,
          highlightOnComplete: true,
          acceptBackwardsStrokes: false,
          onMistake: () => {
            if (!cancelled) setHinted(true);
          },
          onCorrectStroke: () => {
            if (!cancelled) setHinted(false);
          },
          onComplete: () => {
            if (!cancelled) {
              setHinted(false);
              setPhase('done');
            }
          },
        });
      } catch {
        if (!cancelled) setPhase('error');
      }
    };

    void load();

    return () => {
      cancelled = true;
      observer?.disconnect();
      try {
        writer?.cancelQuiz();
      } catch {
        // Writer already cleaned up.
      }
      mount.innerHTML = '';
    };
  }, [char]);

  return (
    <div
      ref={frameRef}
      className={`trace-char trace-char--${phase} ${hinted ? 'is-hinted' : ''}`.trim()}
      style={{ width }}
      data-no-swipe
      aria-label={`Trace ${char} in stroke order`}
    >
      <PracticeGrid />
      <div ref={mountRef} className="trace-char__mount" aria-hidden="true" />
      {phase === 'loading' ? (
        <span className="trace-char__overlay" aria-hidden="true">
          <LoaderCircle size={18} className="spin" />
        </span>
      ) : null}
      {phase === 'error' ? (
        <span className="trace-char__plain hanzi" lang="zh-Hans">
          {char}
        </span>
      ) : null}
      {phase === 'done' ? (
        <span className="trace-char__done" aria-hidden="true">
          <CheckCircle2 size={16} />
        </span>
      ) : null}
    </div>
  );
}
