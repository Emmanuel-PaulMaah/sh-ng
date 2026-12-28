import { useCallback, useEffect, useRef, useState } from 'react';
import { CircleAlert, Info, LoaderCircle, Mic, Square } from 'lucide-react';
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
import { SpeechScore } from './SpeechScore';
import { MicToneFeedback } from './ToneFeedback';

type SayStatus = 'idle' | 'listening' | 'checking' | 'error';

interface TranslateSayProps {
  target: ReadTarget;
}

/**
 * Say-it practice under a translation. The first click starts listening
 * directly; a scored result replaces the live panel with character feedback.
 */
export function TranslateSay({ target }: TranslateSayProps) {
  const [open, setOpen] = useState(false);
  const tone = useMicTone();
  const [fallback, setFallback] = useState(() => !isRecognitionSupported());
  const [status, setStatus] = useState<SayStatus>('idle');
  const [interim, setInterim] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [result, setResult] = useState<SpeechScoreResult | null>(null);
  const [attempts, setAttempts] = useState(0);
  const [selfRated, setSelfRated] = useState(false);
  const controllerRef = useRef<RecognitionController | null>(null);
  const attemptsRef = useRef(0);
  const mountedRef = useRef(true);
  const targetRef = useRef(target);
  targetRef.current = target;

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

    setOpen(true);
    setInterim('');
    setErrorMessage('');
    setResult(null);
    setSelfRated(false);
    setStatus('listening');
    tone.begin();

    const controller = listenMandarin({
      onInterim: (text) => {
        if (mountedRef.current) setInterim(text);
      },
      onFinal: (alternatives) => {
        if (!mountedRef.current) return;
        setStatus('checking');
        tone.finish({ hanzi: targetRef.current.hanzi, pinyin: targetRef.current.pinyin });
        void scoreSpeech(alternatives, [targetRef.current])
          .then((scored) => {
            if (!mountedRef.current) return;
            attemptsRef.current += 1;
            setAttempts(attemptsRef.current);
            setInterim('');
            setResult(scored);
            setStatus('idle');
          })
          .catch(() => {
            if (!mountedRef.current) return;
            setInterim('');
            setErrorMessage('The scorer could not read that attempt. Please try again.');
            setStatus('error');
          });
      },
      onError: (message, code) => {
        if (!mountedRef.current || code === 'aborted') return;
        controllerRef.current = null;
        tone.reset();
        setInterim('');
        setErrorMessage(message);
        setStatus('error');
      },
      onEnd: () => {
        if (controllerRef.current === controller) controllerRef.current = null;
      },
    });
    controllerRef.current = controller;
  }, [status]);

  const switchToFallback = () => {
    controllerRef.current?.abort();
    controllerRef.current = null;
    tone.reset();
    setInterim('');
    setErrorMessage('');
    setStatus('idle');
    setFallback(true);
  };

  const acceptSelfRated = () => {
    attemptsRef.current += 1;
    setAttempts(attemptsRef.current);
    setSelfRated(true);
  };

  const handleSay = () => {
    if (fallback) {
      setOpen(true);
      return;
    }
    if (!open || status === 'idle' || status === 'error') {
      startListening();
      return;
    }
    if (status === 'listening') startListening();
  };

  const label =
    status === 'listening'
      ? 'Stop'
      : status === 'checking'
        ? 'Checking…'
        : result || selfRated || attempts > 0
          ? 'Say it again'
          : 'Say it';
  const busy = status === 'listening' || status === 'checking';

  return (
    <div className="translate-say">
      {!fallback || !open ? (
        <div className="translate-say__bar">
          <button
            type="button"
            className={`translate-say-btn ${status === 'listening' ? 'is-listening' : ''}`.trim()}
            onClick={handleSay}
            disabled={status === 'checking'}
            aria-expanded={open}
            aria-controls="translate-say-panel"
          >
            {status === 'checking' ? (
              <LoaderCircle size={17} className="spin" aria-hidden="true" />
            ) : status === 'listening' ? (
              <Square size={15} fill="currentColor" aria-hidden="true" />
            ) : (
              <Mic size={17} aria-hidden="true" />
            )}
            {label}
          </button>
          <span className="translate-say__hint">
            Repeat the phrase out loud and get a score from the words the browser hears.
          </span>
        </div>
      ) : null}

      {open ? (
        <div id="translate-say-panel" className="translate-say__panel">
          {fallback ? (
            <>
              <div className="speak-note">
                <Info size={16} aria-hidden="true" />
                <span>
                  {isRecognitionSupported()
                    ? 'Record yourself and compare with the model.'
                    : 'Live scoring is not available in this browser. Chrome and Edge support Mandarin speech recognition; here you can record yourself and compare with the model.'}
                </span>
              </div>
              {selfRated ? (
                <div className="speak-result speak-result--success" role="status">
                  <div className="speak-result__head">Marked as practiced</div>
                  <p>Your browser cannot score this phrase. Compare your recording with the model whenever you like.</p>
                </div>
              ) : (
                <FallbackRecorder hanzi={target.hanzi} onAccepted={acceptSelfRated} toneTarget={target} />
              )}
            </>
          ) : status === 'error' ? (
            <div className="speak-result speak-result--wrong" role="alert">
              <div className="speak-result__head">
                <CircleAlert size={22} aria-hidden="true" />
                <span>Live scoring hit a snag</span>
              </div>
              <p>{errorMessage}</p>
              <div className="speak-result__actions">
                <button type="button" className="btn btn--secondary" onClick={startListening}>
                  <Mic size={18} aria-hidden="true" />
                  Say it again
                </button>
                <button type="button" className="text-btn" onClick={switchToFallback}>
                  Record and compare instead
                </button>
              </div>
            </div>
          ) : (
            <>
              {status === 'listening' ? (
                <div className="mic-live" aria-live="polite">
                  <span className="mic-live__label">
                    <span className="live-dot" aria-hidden="true" />
                    Listening… repeat the phrase now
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

              {status === 'idle' && result ? (
                <>
                  <SpeechScore result={result} dialLabel="Pronunciation score" />
                  <p className="translate-say__note">
                    Listen once more, then say it again. Each attempt is scored fresh.
                  </p>
                </>
              ) : null}

              {status === 'idle' && !result ? (
                <p className="mic-caption">
                  <strong>Tap Say it and repeat the phrase</strong>
                  <span>Listen to the model first if you need to.</span>
                </p>
              ) : null}

              {status === 'idle' && tone.phase !== 'idle' ? (
                <div className="ai-tone">
                  <MicToneFeedback tone={tone} />
                </div>
              ) : null}

              {!busy ? (
                <div className="translate-say__foot">
                  <button type="button" className="text-btn text-btn--quiet" onClick={switchToFallback}>
                    Record and compare instead
                  </button>
                  <p className="privacy-note">
                    Your browser’s speech service checks what you said. shēng does not store recordings.
                  </p>
                </div>
              ) : null}
            </>
          )}
        </div>
      ) : null}
    </div>
  );
}
