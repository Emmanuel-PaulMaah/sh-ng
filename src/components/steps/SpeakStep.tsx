import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  CircleAlert,
  Info,
  LoaderCircle,
  Mic,
  Square,
  XCircle,
} from 'lucide-react';
import type { SessionStep } from '../../lib/session';
import type { StepResult } from '../../lib/types';
import {
  checkSpeech,
  isRecognitionSupported,
  listenMandarin,
  type RecognitionController,
} from '../../lib/speech';
import { hanziCount } from '../../lib/pinyin';
import { FallbackRecorder } from '../FallbackRecorder';
import { PinyinText } from '../PinyinText';
import { SpeakButton } from '../SpeakerButton';

type SpeakStatus = 'idle' | 'listening' | 'checking' | 'success' | 'wrong' | 'error';

type SpeakStepData = Extract<SessionStep, { kind: 'speak' }>;

interface SpeakStepProps {
  step: SpeakStepData;
  onDone: (result: StepResult) => void;
}

export function SpeakStep({ step, onDone }: SpeakStepProps) {
  const { item } = step;
  const [fallback, setFallback] = useState(() => !isRecognitionSupported());
  const [status, setStatus] = useState<SpeakStatus>('idle');
  const [interim, setInterim] = useState('');
  const [heard, setHeard] = useState('');
  const [exact, setExact] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [attempts, setAttempts] = useState(0);
  const [selfRated, setSelfRated] = useState(false);
  const controllerRef = useRef<RecognitionController | null>(null);
  const attemptsRef = useRef(0);
  const mountedRef = useRef(true);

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

    setStatus('listening');
    setInterim('');
    setHeard('');
    setExact(false);
    setErrorMessage('');
    setSelfRated(false);

    controllerRef.current = listenMandarin({
      onInterim: (text) => {
        if (mountedRef.current) setInterim(text);
      },
      onFinal: (alternatives) => {
        if (!mountedRef.current) return;
        setStatus('checking');
        void (async () => {
          const check = await checkSpeech(alternatives, item);
          if (!mountedRef.current) return;
          attemptsRef.current += 1;
          setAttempts(attemptsRef.current);
          setHeard(check.heard);
          setExact(check.exact);
          setInterim('');
          setStatus(check.ok ? 'success' : 'wrong');
        })();
      },
      onError: (message, code) => {
        if (!mountedRef.current || code === 'aborted') return;
        setInterim('');
        setErrorMessage(message);
        setStatus('error');
      },
      onEnd: () => {
        if (mountedRef.current) controllerRef.current = null;
      },
    });
  }, [item, status]);

  const switchToFallback = () => {
    controllerRef.current?.abort();
    controllerRef.current = null;
    setInterim('');
    setErrorMessage('');
    setStatus('idle');
    setFallback(true);
  };

  const finish = () => {
    onDone({
      kind: 'speak',
      status: 'correct',
      itemId: item.id,
      firstTry: attemptsRef.current <= 1,
      attempts: attemptsRef.current,
    });
  };

  const skip = () => {
    controllerRef.current?.abort();
    controllerRef.current = null;
    onDone({
      kind: 'speak',
      status: 'skipped',
      itemId: item.id,
      attempts: attemptsRef.current,
    });
  };

  const handleSelfRated = () => {
    attemptsRef.current += 1;
    setAttempts(attemptsRef.current);
    setSelfRated(true);
    setStatus('success');
  };

  const isLong = hanziCount(item.hanzi) > 3;
  const isBusy = status === 'listening' || status === 'checking';

  return (
    <div className="activity activity--speak">
      <div className="activity__head">
        <div className="activity-tags">
          <span className="activity-tag">
            <Mic size={16} aria-hidden="true" />
            Speak
          </span>
          <span className="activity-skill">Production</span>
        </div>
        <h1 className="activity__title">Say it out loud.</h1>
        <p className="activity__sub">Tap the mic and say the phrase. Listen to the model again whenever you need it.</p>
      </div>

      <div className="card speak-card">
        <div className="speak-word">
          <div className={`hanzi speak-word__hanzi ${isLong ? 'hanzi--long' : ''}`.trim()} lang="zh-Hans">
            {item.hanzi}
          </div>
          <PinyinText pinyin={item.pinyin} className="pinyin-display pinyin-display--sm" />
          <div className="speak-word__meaning">{item.meaning}</div>
          <SpeakButton text={item.hanzi} size="md" variant="soft" label="Hear the model" />
        </div>

        <div className="speak-panel">
          {status === 'success' ? (
            <div className="speak-result speak-result--success" role="status">
              <div className="speak-result__head">
                <CheckCircle2 size={22} aria-hidden="true" />
                <span>{selfRated ? 'Marked as practiced' : 'Understood'}</span>
              </div>
              {selfRated ? (
                <p>Compare your recording with the model whenever you like. Your browser will not score this one.</p>
              ) : exact ? (
                <p>
                  I heard <strong className="hanzi-inline">{heard}</strong>.
                </p>
              ) : (
                <p>
                  I heard <strong className="hanzi-inline">{heard}</strong> — the right Mandarin sounds. Listen back to the
                  model to keep polishing the tones.
                </p>
              )}
            </div>
          ) : fallback ? (
            <>
              <div className="speak-note">
                <Info size={16} aria-hidden="true" />
                <span>
                  {isRecognitionSupported()
                    ? 'Record yourself and compare with the model.'
                    : 'Live scoring is not available in this browser. Chrome and Edge support Mandarin speech recognition; here you can record yourself and compare with the model.'}
                </span>
              </div>
              <FallbackRecorder hanzi={item.hanzi} onAccepted={handleSelfRated} />
            </>
          ) : (
            <>
              {status !== 'error' && status !== 'wrong' ? (
                <button
                  type="button"
                  className={`mic-btn ${status === 'listening' ? 'is-listening' : ''}`.trim()}
                  onClick={startListening}
                  disabled={status === 'checking'}
                  aria-label={
                    status === 'listening'
                      ? 'Stop listening'
                      : status === 'checking'
                        ? 'Checking what you said'
                        : attempts > 0
                          ? 'Try speaking again'
                          : 'Start speaking'
                  }
                >
                  {status === 'checking' ? (
                    <LoaderCircle size={28} className="spin" aria-hidden="true" />
                  ) : status === 'listening' ? (
                    <Square size={24} fill="currentColor" aria-hidden="true" />
                  ) : (
                    <Mic size={28} aria-hidden="true" />
                  )}
                </button>
              ) : null}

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
                  Checking what I heard…
                </p>
              ) : null}

              {status === 'idle' ? (
                <>
                  <p className="mic-caption">
                    <strong>{attempts > 0 ? 'Tap the mic to try again' : 'Tap the mic to speak'}</strong>
                    <span>One phrase, at a natural pace.</span>
                  </p>
                  {isRecognitionSupported() ? (
                    <button type="button" className="text-btn text-btn--quiet mic-fallback-link" onClick={switchToFallback}>
                      Record and compare instead
                    </button>
                  ) : null}
                </>
              ) : null}

              {status === 'wrong' ? (
                <div className="speak-result speak-result--wrong" role="status">
                  <div className="speak-result__head">
                    <XCircle size={22} aria-hidden="true" />
                    <span>Not quite yet</span>
                  </div>
                  <p>
                    {heard ? (
                      <>
                        I heard <strong className="hanzi-inline">{heard}</strong>. Listen to the model once more, then try
                        again.
                      </>
                    ) : (
                      'I did not catch a Mandarin phrase. Listen to the model once more, then try again.'
                    )}
                  </p>
                  <div className="speak-result__actions">
                    <button type="button" className="btn btn--primary" onClick={startListening}>
                      <Mic size={18} aria-hidden="true" />
                      Try again
                    </button>
                    <SpeakButton text={item.hanzi} size="md" variant="ghost" label="Hear the model" />
                  </div>
                  <p className="speak-result__hint">
                    A miss can also mean the microphone did not catch you. Try again, or record and compare
                    yourself.
                  </p>
                  {isRecognitionSupported() ? (
                    <button type="button" className="text-btn text-btn--quiet" onClick={switchToFallback}>
                      Record and compare instead
                    </button>
                  ) : null}
                </div>
              ) : null}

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
              ) : null}

              {!isBusy ? (
                <p className="privacy-note">
                  Your browser’s speech service checks what you said. shēng does not store recordings.
                </p>
              ) : null}
            </>
          )}
        </div>
      </div>

      <div className="activity__actions activity__actions--split">
        {status === 'success' ? (
          <>
            <span className="hint-text hint-text--success">
              {selfRated ? 'One more phrase practiced.' : 'One more phrase you can say.'}
            </span>
            <button type="button" className="btn btn--primary" onClick={finish}>
              Continue
              <ArrowRight size={18} aria-hidden="true" />
            </button>
          </>
        ) : (
          <>
            <button type="button" className="text-btn text-btn--quiet" onClick={skip}>
              Skip speaking for now
            </button>
            <span className="hint-text">Retry as many times as you need.</span>
          </>
        )}
      </div>
    </div>
  );
}
