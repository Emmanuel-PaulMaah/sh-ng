import { useEffect, useRef, useState, type ReactNode } from 'react';
import HanziWriter from 'hanzi-writer';
import { RotateCcw } from 'lucide-react';
import { usePrefersReducedMotion } from '../lib/hooks';
import { PracticeGrid } from './PracticeGrid';

interface HanziDemoProps {
  char: string;
  children?: ReactNode;
  ariaLabel?: string;
}

const WRITER_COLORS = {
  strokeColor: '#173F73',
  radicalColor: '#173F73',
  outlineColor: '#C4D1DF',
  highlightColor: '#BF3B2F',
  drawingColor: '#173F73',
};

/**
 * A non-interactive 米字格 that writes one character in stroke order.
 * In reduced-motion mode the finished character is shown immediately.
 */
export function HanziDemo({ char, children, ariaLabel }: HanziDemoProps) {
  const frameRef = useRef<HTMLDivElement>(null);
  const mountRef = useRef<HTMLDivElement>(null);
  const writerRef = useRef<HanziWriter | null>(null);
  const [phase, setPhase] = useState<'loading' | 'ready' | 'error'>('loading');
  const [playing, setPlaying] = useState(false);
  const reducedMotion = usePrefersReducedMotion();

  useEffect(() => {
    let cancelled = false;
    let observer: ResizeObserver | null = null;
    const frame = frameRef.current;
    const mount = mountRef.current;
    if (!frame || !mount) return;

    setPhase('loading');
    setPlaying(false);
    mount.innerHTML = '';
    writerRef.current = null;

    const load = async () => {
      try {
        const response = await fetch(`${import.meta.env.BASE_URL}hanzi-data/${encodeURIComponent(char)}.json`);
        if (!response.ok) throw new Error(`No stroke data for ${char}`);
        const data = (await response.json()) as { strokes: string[]; medians: number[][][] };
        if (cancelled) return;

        const initialSize = Math.max(160, Math.round(frame.clientWidth || 280));
        const writer = HanziWriter.create(mount, char, {
          width: initialSize,
          height: initialSize,
          padding: 4,
          charDataLoader: () => data,
          showOutline: true,
          showCharacter: false,
          ...WRITER_COLORS,
          strokeWidth: 2.2,
          outlineWidth: 1.3,
          strokeAnimationSpeed: 1.25,
          delayBetweenStrokes: 260,
        });
        writerRef.current = writer;
        setPhase('ready');

        observer = new ResizeObserver(() => {
          const width = Math.round(frame.clientWidth);
          if (width > 0) writer.updateDimensions({ width, height: width, padding: 4 });
        });
        observer.observe(frame);

        if (reducedMotion) {
          await writer.showCharacter({ duration: 0 });
        } else {
          setPlaying(true);
          await writer.animateCharacter({
            onComplete: () => {
              if (!cancelled && writerRef.current === writer) setPlaying(false);
            },
          });
        }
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
  }, [char, reducedMotion]);

  const replay = () => {
    const writer = writerRef.current;
    if (!writer || playing) return;
    setPlaying(true);
    void writer.animateCharacter({
      onComplete: () => {
        if (writerRef.current === writer) setPlaying(false);
      },
    });
  };

  return (
    <div className="hanzi-demo">
      <div
        ref={frameRef}
        className="hanzi-demo__frame"
        role="img"
        aria-label={ariaLabel ?? `Stroke-order demonstration for ${char}`}
      >
        <PracticeGrid />
        {phase === 'error' ? (
          <span className="hanzi-demo__fallback hanzi" aria-hidden="true">
            {char}
          </span>
        ) : (
          <div ref={mountRef} className="hanzi-demo__mount" aria-hidden="true" />
        )}
      </div>
      <div className="hanzi-demo__controls">
        {children}
        {phase !== 'error' ? (
          <button type="button" className="text-btn" onClick={replay} disabled={phase === 'loading' || playing}>
            <RotateCcw size={16} aria-hidden="true" />
            {playing ? 'Writing…' : 'Replay strokes'}
          </button>
        ) : null}
      </div>
    </div>
  );
}
