import { useCallback, useEffect, useRef, useState } from 'react';
import { startToneCapture, toneCheckReady, type ToneCapture, type ToneTarget } from './micTone';
import { scoreRecordedTone, type ToneFeedback } from './aiTutor';

export type MicTonePhase = 'idle' | 'checking' | 'done' | 'error';

export interface MicTone {
  /** True when a Gemini key is saved. */
  available: boolean;
  phase: MicTonePhase;
  feedback: ToneFeedback | null;
  error: string;
  /** Start the background capture for an attempt that is about to begin. */
  begin: () => void;
  /** End the attempt: stop the capture and send the same clip to Gemini. */
  finish: (target: ToneTarget) => void;
  /** Send an existing clip (used by the record-and-compare fallback). */
  check: (blob: Blob, target: ToneTarget) => void;
  /** Drop the capture and any feedback. */
  reset: () => void;
}

/**
 * Shares one mic attempt between the normal scorer and the optional Gemini
 * tone check. With no Gemini key saved it does nothing.
 */
export function useMicTone(): MicTone {
  const [available] = useState(() => toneCheckReady());
  const [phase, setPhase] = useState<MicTonePhase>('idle');
  const [feedback, setFeedback] = useState<ToneFeedback | null>(null);
  const [error, setError] = useState('');
  const captureRef = useRef<Promise<ToneCapture | null> | null>(null);
  const runRef = useRef(0);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      runRef.current += 1;
      const pending = captureRef.current;
      captureRef.current = null;
      if (pending) void pending.then((capture) => capture?.cancel());
    };
  }, []);

  const run = useCallback((clip: Promise<Blob | null>, target: ToneTarget) => {
    const runId = runRef.current + 1;
    runRef.current = runId;
    setError('');
    setFeedback(null);
    setPhase('checking');
    void clip.then((blob) => {
      if (!mountedRef.current || runRef.current !== runId) return;
      if (!blob) {
        setPhase('idle');
        return;
      }
      scoreRecordedTone(blob, target)
        .then((result) => {
          if (!mountedRef.current || runRef.current !== runId) return;
          setFeedback(result);
          setPhase('done');
        })
        .catch((caught: unknown) => {
          if (!mountedRef.current || runRef.current !== runId) return;
          setError(caught instanceof Error ? caught.message : 'The AI tone check failed.');
          setPhase('error');
        });
    });
  }, []);

  const reset = useCallback(() => {
    runRef.current += 1;
    const pending = captureRef.current;
    captureRef.current = null;
    if (pending) void pending.then((capture) => capture?.cancel());
    setPhase('idle');
    setFeedback(null);
    setError('');
  }, []);

  const begin = useCallback(() => {
    reset();
    if (!available) return;
    captureRef.current = startToneCapture();
  }, [available, reset]);

  const finish = useCallback(
    (target: ToneTarget) => {
      if (!available) return;
      const pending = captureRef.current;
      captureRef.current = null;
      if (!pending) return;
      run(
        pending.then((capture) => (capture ? capture.stop() : null)),
        target,
      );
    },
    [available, run],
  );

  const check = useCallback(
    (blob: Blob, target: ToneTarget) => {
      if (!available) return;
      run(Promise.resolve(blob), target);
    },
    [available, run],
  );

  return { available, phase, feedback, error, begin, finish, check, reset };
}
