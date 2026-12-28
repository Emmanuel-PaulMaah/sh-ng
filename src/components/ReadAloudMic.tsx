import { useCallback, useEffect, useRef, useState } from 'react';
import { CircleAlert, LoaderCircle, Mic, Square } from 'lucide-react';
import {
  isRecognitionSupported,
  listenMandarin,
  type RecognitionController,
} from '../lib/speech';
import {
  scoreSpeech,
  type ReadTarget,
  type SpeechScoreResult,
} from '../lib/pronunciation';
import { useMicTone } from '../lib/useMicTone';
import { FallbackRecorder } from './FallbackRecorder';
import { MicToneFeedback } from './ToneFeedback';

export type MicState = 'idle' | 'listening' | 'checking' | 'error';

interface ReadAloudMicProps {
  /** Acceptable answers; the first is the model. */
  targets: readonly ReadTarget[];
  onResult: (result: SpeechScoreResult, meta: { attempts: number }) => void;
  /** Called when the learner uses the record-and-compare fallback and accepts their attempt. */
  onSelfRated: () => void;
  onStateChange?: (state: MicState) => void;
  idleTitle?: string;
  idleSub?: string;
  privacyNote?: string;
  className?: string;
}

/**
 * Microphone + live transcript + honest fallback for read-aloud tasks.
 * Mount with a fresh `key` whenever the target line changes.
 */
export function ReadAloudMic({
  targets,
  onResult,
  onSelfRated,
  onStateChange,
  idleTitle = 'Tap the mic to speak',
  idleSub = 'Say the line at a natural pace.',
  privacyNote = 'Your browser’s speech service checks what you said. shēng does not store recordings.',
  className = '',
}: ReadAloudMicProps) {
  const [fallback, setFallback] = useState(() => !isRecognitionSupported());
  const tone = useMicTone();
  const [status, setStatus] = useState<MicState>('idle');
  const [interim, setInterim] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [attempts, setAttempts] = useState(0);
  const controllerRef = useRef<RecognitionController | null>(null);
  const attemptsRef = useRef(0);
  const targetsRef = useRef(targets);
  const onResultRef = useRef(onResult);
  const mountedRef = useRef(true);
  targetsRef.current = targets;
  onResultRef.current = onResult;

  const report = useCallback(
    (next: MicState) => {
      setStatus(next);
      onStateChange?.(next);
    },
    [onStateChange],
  );

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      controllerRef.current?.abort();
      controllerRef.current = null;
    };
  }, []);

  const startListening = useCallback(() => {
    if (status === 'checking') return;
    if (status === 'listening') {
      controllerRef.current?.stop();
      return;
    }

    setInterim('');
    setErrorMessage('');
    report('listening');
    tone.begin();

    const controller = listenMandarin({
      onInterim: (text) => {
        if (mountedRef.current) setInterim(text);
      },
      onFinal: (alternatives) => {
        if (!mountedRef.current) return;
        report('checking');
        const first = targetsRef.current[0];
        if (first) tone.finish({ hanzi: first.hanzi, pinyin: first.pinyin });
        void scoreSpeech(alternatives, targetsRef.current)
          .then((result) => {
            if (!mountedRef.current) return;
            attemptsRef.current += 1;
            setAttempts(attemptsRef.current);
            setInterim('');
            report('idle');
            onResultRef.current(result, { attempts: attemptsRef.current });
          })
          .catch(() => {
            if (!mountedRef.current) return;
            setInterim('');
            setErrorMessage('The scorer could not read that attempt. Please try again.');
            report('error');
          });
      },
      onError: (message, code) => {
        if (!mountedRef.current || code === 'aborted') return;
        tone.reset();
        setInterim('');
        setErrorMessage(message);
        report('error');
      },
      onEnd: () => {
        if (controllerRef.current === controller) controllerRef.current = null;
      },
    });
    controllerRef.current = controller;
  }, [report, status]);

  const switchToFallback = () => {
    controllerRef.current?.abort();
    controllerRef.current = null;
    tone.reset();
    setInterim('');
    setErrorMessage('');
    report('idle');
    setFallback(true);
  };

  const acceptSelfRated = () => {
    attemptsRef.current += 1;
    setAttempts(attemptsRef.current);
    onSelfRated();
  };

  if (fallback) {
    return (
      <div className={`read-mic read-mic--fallback ${className}`.trim()}>
        <div className="speak-note">
          <span>
            {isRecognitionSupported()
              ? 'Record yourself and compare with the model.'
              : 'Live scoring is not available in this browser. Chrome and Edge support Mandarin speech recognition; here you can record yourself and compare with the model.'}
          </span>
        </div>
        <FallbackRecorder hanzi={targets[0]?.hanzi ?? ''} onAccepted={acceptSelfRated} toneTarget={targets[0]} />
      </div>
    );
  }

  const label =
    status === 'listening'
      ? 'Stop listening'
      : status === 'checking'
        ? 'Checking what you said'
        : attempts > 0
          ? 'Try speaking again'
          : 'Start speaking';

  return (
    <div className={`read-mic ${className}`.trim()}>
      {status === 'error' ? (
        <div className="speak-result speak-result--wrong" role="alert">
          <div className="speak-result__head">
            <CircleAlert size={22} aria-hidden="true" />
            <span>Live scoring hit a snag</span>
          </div>
          <p>{errorMessage}</p>
          <div className="speak-result__actions">
            <button type="button" className="btn btn--secondary" onClick={startListening}>
              <Mic size={18} aria-hidden="true" />
              Try again
            </button>
            <button type="button" className="text-btn" onClick={switchToFallback}>
              Record and compare instead
            </button>
          </div>
        </div>
      ) : (
        <>
          <button
            type="button"
            className={`mic-btn ${status === 'listening' ? 'is-listening' : ''}`.trim()}
            onClick={startListening}
            disabled={status === 'checking'}
            aria-label={label}
          >
            {status === 'checking' ? (
              <LoaderCircle size={28} className="spin" aria-hidden="true" />
            ) : status === 'listening' ? (
              <Square size={24} fill="currentColor" aria-hidden="true" />
            ) : (
              <Mic size={28} aria-hidden="true" />
            )}
          </button>

          {status === 'listening' ? (
            <div className="mic-live" aria-live="polite">
              <span className="mic-live__label">
                <span className="live-dot" aria-hidden="true" />
                Listening… say it now
              </span>
              <div className={`mic-live__transcript ${interim ? '' : 'is-empty'}`.trim()}>
                {interim || 'Waiting for your voice'}
              </div>
            </div>
          ) : null}

          {status === 'checking' ? (
            <p className="mic-caption" aria-live="polite">
              <strong>Checking what I heard…</strong>
            </p>
          ) : null}

          {status === 'idle' ? (
            <p className="mic-caption">
              <strong>{attempts > 0 ? 'Tap the mic to try again' : idleTitle}</strong>
              <span>{attempts > 0 ? 'Take a breath, listen once more, and go slower.' : idleSub}</span>
            </p>
          ) : null}

          {status === 'idle' && isRecognitionSupported() ? (
            <button type="button" className="text-btn text-btn--quiet mic-fallback-link" onClick={switchToFallback}>
              Record and compare instead
            </button>
          ) : null}

          {status === 'idle' && tone.phase !== 'idle' ? (
            <div className="ai-tone">
              <MicToneFeedback tone={tone} />
            </div>
          ) : null}

          {status !== 'checking' ? <p className="privacy-note">{privacyNote}</p> : null}
        </>
      )}
    </div>
  );
}
