import { useEffect, useRef, useState } from 'react';
import HanziWriter from 'hanzi-writer';
import { CheckCircle2, LoaderCircle, RotateCcw } from 'lucide-react';
import { PracticeGrid } from './PracticeGrid';

interface HanziTraceProps {
  char: string;
  onComplete: () => void;
}

type TracePhase = 'loading' | 'watching' | 'tracing' | 'done' | 'error';

/**
 * Interactive stroke-order quiz on a 米字格.
 * The first pass watches the character being drawn; the second pass asks the
 * learner to trace each stroke in order. Wrong strokes trigger a hint.
 */
export function HanziTrace({ char, onComplete }: HanziTraceProps) {
  const frameRef = useRef<HTMLDivElement>(null);
  const mountRef = useRef<HTMLDivElement>(null);
  const writerRef = useRef<HanziWriter | null>(null);
  const onCompleteRef = useRef(onComplete);
  const [phase, setPhase] = useState<TracePhase>('loading');
  const [round, setRound] = useState(0);
  const [totalStrokes, setTotalStrokes] = useState(0);
  const [strokesDone, setStrokesDone] = useState(0);
  const [hinted, setHinted] = useState(false);

  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  useEffect(() => {
    let cancelled = false;
    let observer: ResizeObserver | null = null;
    const frame = frameRef.current;
    const mount = mountRef.current;
    if (!frame || !mount) return;

    setPhase('loading');
    setStrokesDone(0);
    setHinted(false);
    mount.innerHTML = '';
    writerRef.current = null;

    const load = async () => {
      try {
        const response = await fetch(`${import.meta.env.BASE_URL}hanzi-data/${encodeURIComponent(char)}.json`);
        if (!response.ok) throw new Error(`No stroke data for ${char}`);
        const data = (await response.json()) as { strokes: string[]; medians: number[][][] };
        if (cancelled) return;

        const total = data.strokes.length;
        setTotalStrokes(total);
        const initialSize = Math.max(200, Math.round(frame.clientWidth || 340));

        const writer = HanziWriter.create(mount, char, {
          width: initialSize,
          height: initialSize,
          padding: 6,
          charDataLoader: () => data,
          showOutline: true,
          showCharacter: false,
          strokeColor: '#030303',
          radicalColor: '#030303',
          outlineColor: '#D4D4D4',
          highlightColor: '#3476D8',
          highlightCompleteColor: '#3476D8',
          drawingColor: '#B91C1C',
          drawingWidth: 7,
          strokeWidth: 2.4,
          outlineWidth: 1.4,
          strokeAnimationSpeed: 1.7,
          delayBetweenStrokes: 180,
          drawingFadeDuration: 250,
        });
        writerRef.current = writer;

        observer = new ResizeObserver(() => {
          const width = Math.round(frame.clientWidth);
          if (width > 0) writer.updateDimensions({ width, height: width, padding: 6 });
        });
        observer.observe(frame);

        const beginQuiz = () => {
          if (cancelled) return;
          setPhase('tracing');
          void writer.quiz({
            leniency: 1.15,
            showHintAfterMisses: 1,
            highlightOnComplete: true,
            acceptBackwardsStrokes: false,
            onMistake: () => {
              if (!cancelled) setHinted(true);
            },
            onCorrectStroke: (strokeData) => {
              if (cancelled) return;
              setHinted(false);
              setStrokesDone(Math.max(0, total - strokeData.strokesRemaining));
            },
            onComplete: () => {
              if (cancelled) return;
              setHinted(false);
              setStrokesDone(total);
              setPhase('done');
              onCompleteRef.current();
            },
          });
        };

        setPhase('watching');
        await writer.animateCharacter({
          onComplete: () => {
            if (!cancelled && writerRef.current === writer) beginQuiz();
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
      writerRef.current?.cancelQuiz();
      mount.innerHTML = '';
      writerRef.current = null;
    };
  }, [char, round]);

  const nextStroke = Math.min(totalStrokes, strokesDone + 1);
  let status = '';
  if (phase === 'loading') status = 'Loading strokes…';
  else if (phase === 'watching') status = `Watch ${char} being written.`;
  else if (phase === 'tracing') {
    status = hinted
      ? 'Not that stroke. Watch the red hint, then try again.'
      : `Trace stroke ${nextStroke} of ${totalStrokes}.`;
  } else if (phase === 'done') status = `${char} is complete.`;
  else status = 'Stroke data could not load. You can skip for now.';

  return (
    <div className="hanzi-trace">
      <div
        ref={frameRef}
        className="hanzi-trace__board"
        role="img"
        aria-label={`Practice writing ${char}. Trace each stroke in the numbered order shown by the outline.`}
      >
        <PracticeGrid />
        <div ref={mountRef} className="hanzi-trace__mount" aria-hidden="true" />
        {phase === 'loading' ? (
          <div className="hanzi-trace__overlay">
            <LoaderCircle size={22} className="spin" aria-hidden="true" />
            <span>Loading strokes…</span>
          </div>
        ) : null}
      </div>
      <div className="hanzi-trace__meta">
        <p className={`hanzi-trace__status ${phase === 'done' ? 'is-done' : ''} ${hinted ? 'is-hint' : ''}`.trim()} aria-live="polite">
          {phase === 'done' ? <CheckCircle2 size={18} aria-hidden="true" /> : null}
          <span>{status}</span>
        </p>
        {phase !== 'done' ? (
          <button
            type="button"
            className="text-btn"
            onClick={() => setRound((value) => value + 1)}
            disabled={phase === 'loading'}
          >
            <RotateCcw size={16} aria-hidden="true" />
            Watch again
          </button>
        ) : null}
      </div>
    </div>
  );
}
