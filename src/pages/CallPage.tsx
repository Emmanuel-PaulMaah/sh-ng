import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  LoaderCircle,
  Mic,
  PhoneCall,
  PhoneOff,
  Repeat2,
  RotateCcw,
  Square,
  XCircle,
} from 'lucide-react';
import { CALLS, getCall, type CallScenario, type CallWord } from '../data/calls';
import {
  STATUS_LABEL,
  aggregateWeakSounds,
  scoreSpeech,
  type SpeechScoreResult,
} from '../lib/pronunciation';
import { isRecognitionSupported, listenMandarin, type RecognitionController } from '../lib/speech';
import { completedCallCount, reviewItemIdsForText } from '../lib/progress';
import { useProgress } from '../lib/ProgressContext';
import { navigate } from '../lib/router';
import { useMicTone } from '../lib/useMicTone';
import { FallbackRecorder } from '../components/FallbackRecorder';
import { PinyinText } from '../components/PinyinText';
import { MicToneFeedback } from '../components/ToneFeedback';
import { Seal } from '../components/Seal';
import { ScoreDial, SpeechScore } from '../components/SpeechScore';
import { useToast } from '../components/Toast';
import { WordChip } from '../components/WordChip';
import { XiaomanAvatar, type AvatarMood } from '../components/XiaomanAvatar';
import { useMandarinPlayer } from '../components/useMandarinPlayer';

/** A turn passes at 75% of the reference line. */
const PASS_SCORE = 75;

type Phase = 'ready' | 'active' | 'summary';
type MicPhase = 'idle' | 'listening' | 'checking' | 'error';

interface TurnOutcome {
  turnId: string;
  firstResult: SpeechScoreResult | null;
  passed: boolean;
  selfRated: boolean;
  attempts: number;
}

export function CallPage({ callId }: { callId?: string }) {
  if (!callId) return <CallLobby />;
  const call = getCall(callId);
  if (!call) return <CallNotFound />;
  return <CallRoom key={call.id} call={call} />;
}

// ---------------------------------------------------------------------------
// Lobby
// ---------------------------------------------------------------------------

function CallLobby() {
  const { progress } = useProgress();
  const done = completedCallCount(progress);

  return (
    <div className="page page--call">
      <header className="page-head">
        <h1 className="page-title">Call 小满</h1>
        <p className="page-lede">
          Four short role-play calls. You speak Mandarin; <span className="nowrap">小满</span> answers.
        </p>
      </header>

      <section className="call-lobby-hero card" aria-labelledby="call-lobby-title">
        <div className="call-lobby-hero__portrait">
          <XiaomanAvatar variant="portrait" mood="happy" label="Xiaoman, an illustrated Mandarin tutor" />
        </div>
        <div className="call-lobby-hero__body">
          <h2 id="call-lobby-title" className="call-lobby-hero__title">
            {done} of {CALLS.length} calls taken.
          </h2>
          <p>Each call is four turns. 小满 speaks her lines; you answer aloud and read the live transcript.</p>
          <ul className="call-lobby-hero__facts">
            <li>Pass mark {PASS_SCORE}%</li>
            <li>Live speech recognition: Chrome or Edge</li>
          </ul>
        </div>
      </section>

      <ol className="call-list">
        {CALLS.map((call, index) => {
          const saved = progress.calls[call.id];
          const doneCall = Boolean(saved);
          return (
            <li key={call.id}>
              <article className={`call-card card ${doneCall ? 'is-done' : ''}`.trim()}>
                <div className="call-card__seal">
                  <Seal char={call.numeral} tone={doneCall ? 'filled' : 'outline'} size={46} label={`Call ${index + 1}`} />
                </div>
                <div className="call-card__body">
                  <p className="call-card__kicker">
                    <span>Call {index + 1}</span>
                    <span className="pill pill--plain">{call.level}</span>
                    {doneCall ? (
                      <span className="pill pill--jade">
                        <CheckCircle2 size={13} aria-hidden="true" />
                        Taken
                      </span>
                    ) : null}
                  </p>
                  <h2 className="call-card__title">
                    <span className="hanzi call-card__hanzi" lang="zh-Hans">
                      {call.title}
                    </span>
                    <PinyinText pinyin={call.titlePinyin} className="call-card__pinyin" />
                    <span className="call-card__english">{call.titleEnglish}</span>
                  </h2>
                  <p className="call-card__blurb">{call.blurb}</p>
                  <p className="call-card__meta">
                    <span>{call.focus}</span>
                    <span>{call.turns.length} turns</span>
                    {saved && saved.bestScore !== null ? <span>Best {saved.bestScore}%</span> : null}
                  </p>
                </div>
                <div className="call-card__actions">
                  <button
                    type="button"
                    className={`btn ${doneCall ? 'btn--secondary' : 'btn--primary'}`}
                    onClick={() => navigate(`/call/${call.id}`)}
                  >
                    <PhoneCall size={17} aria-hidden="true" />
                    {doneCall ? 'Call again' : 'Start call'}
                  </button>
                </div>
              </article>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

function CallNotFound() {
  return (
    <div className="page page--call">
      <div className="empty-card card">
        <p className="eyebrow">Calls</p>
        <h1 className="empty-card__title">That call isn’t on the line.</h1>
        <p className="empty-card__body">The link may be old.</p>
        <div className="empty-card__actions">
          <button type="button" className="btn btn--primary" onClick={() => navigate('/call')}>
            <ArrowLeft size={17} aria-hidden="true" />
            All calls
          </button>
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Call room
// ---------------------------------------------------------------------------

function CallRoom({ call }: { call: CallScenario }) {
  const { progress, saveCall } = useProgress();
  const { play, playing } = useMandarinPlayer();
  const [phase, setPhase] = useState<Phase>('ready');
  const [turnIndex, setTurnIndex] = useState(0);
  const [outcomes, setOutcomes] = useState<TurnOutcome[]>([]);
  const [result, setResult] = useState<SpeechScoreResult | null>(null);
  const [selfRated, setSelfRated] = useState(false);
  const [heard, setHeard] = useState('');
  const [micPhase, setMicPhase] = useState<MicPhase>('idle');
  const [micError, setMicError] = useState('');
  const [attempts, setAttempts] = useState(0);
  const [seconds, setSeconds] = useState(0);
  const [fallback, setFallback] = useState(() => !isRecognitionSupported());
  const tone = useMicTone();

  const firstResultRef = useRef<SpeechScoreResult | null>(null);
  const attemptsRef = useRef(0);
  const savedCallRef = useRef(false);
  const controllerRef = useRef<RecognitionController | null>(null);
  const mountedRef = useRef(true);

  const turn = call.turns[turnIndex];
  const isLastTurn = turnIndex === call.turns.length - 1;
  const saved = progress.calls[call.id];
  const answered = Boolean(result) || selfRated;

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      controllerRef.current?.abort();
    };
  }, []);

  // The call opens at the top of the screen, even if the ready screen was scrolled.
  useEffect(() => {
    if (phase === 'active') window.scrollTo({ top: 0, behavior: 'auto' });
  }, [phase]);

  // Call timer.
  useEffect(() => {
    if (phase !== 'active') return;
    const timer = window.setInterval(() => setSeconds((value) => value + 1), 1000);
    return () => window.clearInterval(timer);
  }, [phase]);

  // Let Xiaoman open each turn.
  useEffect(() => {
    if (phase !== 'active') return;
    const current = call.turns[turnIndex];
    if (!current) return;
    const timer = window.setTimeout(() => {
      play(current.tutor.hanzi);
    }, 420);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, turnIndex, call.id]);

  // Stop listening when the turn changes or the call ends.
  useEffect(() => {
    return () => controllerRef.current?.abort();
  }, [turnIndex, phase]);

  const resetTurn = () => {
    controllerRef.current?.abort();
    tone.reset();
    firstResultRef.current = null;
    attemptsRef.current = 0;
    setResult(null);
    setSelfRated(false);
    setHeard('');
    setMicError('');
    setMicPhase('idle');
    setAttempts(0);
  };

  const switchToFallback = () => {
    controllerRef.current?.abort();
    controllerRef.current = null;
    setFallback(true);
    resetTurn();
  };

  const startCall = () => {
    savedCallRef.current = false;
    setTurnIndex(0);
    setOutcomes([]);
    setSeconds(0);
    setPhase('active');
    resetTurn();
  };

  const startListening = () => {
    if (answered) return;
    if (micPhase === 'listening') {
      controllerRef.current?.stop();
      return;
    }

    setHeard('');
    setMicError('');
    setMicPhase('listening');
    tone.begin();

    const controller = listenMandarin({
      onInterim: (text) => {
        if (mountedRef.current) setHeard(text);
      },
      onFinal: (alternatives) => {
        if (!mountedRef.current) return;
        setMicPhase('checking');
        setHeard(alternatives[0] ?? '');
        const modelLine = turn.answers[0];
        if (modelLine) tone.finish({ hanzi: modelLine.hanzi, pinyin: modelLine.pinyin });
        void scoreSpeech(alternatives, turn.answers)
          .then((scored) => {
            if (!mountedRef.current) return;
            attemptsRef.current += 1;
            setAttempts(attemptsRef.current);
            if (!firstResultRef.current) firstResultRef.current = scored;
            setHeard(scored.heardHanzi || scored.heard);
            setResult(scored);
            setMicPhase('idle');
          })
          .catch(() => {
            if (!mountedRef.current) return;
            setHeard('');
            setMicError('The scorer could not read that attempt. Try again.');
            setMicPhase('error');
          });
      },
      onError: (message, code) => {
        if (!mountedRef.current || code === 'aborted') return;
        tone.reset();
        setHeard('');
        setMicError(message);
        setMicPhase('error');
      },
      onEnd: () => {
        if (controllerRef.current === controller) controllerRef.current = null;
      },
    });
    controllerRef.current = controller;
  };

  const retry = () => {
    tone.reset();
    setResult(null);
    setHeard('');
    setMicError('');
    setMicPhase('idle');
  };

  const acceptSelfRated = () => {
    attemptsRef.current += 1;
    setAttempts(attemptsRef.current);
    setSelfRated(true);
  };

  const finishCall = (allOutcomes: TurnOutcome[]) => {
    const scored = allOutcomes.filter((entry): entry is TurnOutcome & { firstResult: SpeechScoreResult } =>
      Boolean(entry.firstResult),
    );
    const firstAvg =
      scored.length > 0
        ? Math.round(scored.reduce((sum, entry) => sum + entry.firstResult.score, 0) / scored.length)
        : null;
    const firstPasses = scored.filter((entry) => entry.firstResult.score >= PASS_SCORE).length;
    if (!savedCallRef.current) {
      savedCallRef.current = true;
      saveCall(call.id, {
        score: firstAvg,
        scored: scored.length,
        correct: firstPasses,
        total: call.turns.length,
      });
    }
    controllerRef.current?.abort();
    setPhase('summary');
  };

  const finalizeTurn = () => {
    if (!answered) return;
    const first = firstResultRef.current;
    const passed =
      Boolean(first && first.score >= PASS_SCORE) ||
      Boolean(result && result.score >= PASS_SCORE) ||
      (selfRated && !first);
    const outcome: TurnOutcome = {
      turnId: turn.id,
      firstResult: first,
      passed,
      selfRated: selfRated && !first,
      attempts: Math.max(1, attemptsRef.current),
    };
    const nextOutcomes = [...outcomes, outcome];
    setOutcomes(nextOutcomes);
    if (isLastTurn) {
      finishCall(nextOutcomes);
    } else {
      setTurnIndex(turnIndex + 1);
      resetTurn();
    }
  };

  if (phase === 'ready') {
    return (
      <div className="page page--call page--call-ready">
        <button type="button" className="text-btn call-back" onClick={() => navigate('/call')}>
          <ArrowLeft size={16} aria-hidden="true" />
          All calls
        </button>

        <section className="call-ready card" aria-labelledby="call-ready-title">
          <div className="call-ready__stage">
            <div className="call-portrait">
              <XiaomanAvatar variant="portrait" mood="happy" label="Xiaoman, an illustrated Mandarin tutor" />
            </div>
            <p className="call-ready__caption">
              <span className="hanzi" lang="zh-Hans">小满</span>
              <PinyinText pinyin="Xiǎo Mǎn" className="call-ready__caption-pinyin" />
            </p>
          </div>

          <div className="call-ready__body">
            <p className="eyebrow">
              Call {call.numeral} · {call.level} · {call.focus}
            </p>
            <h1 id="call-ready-title" className="call-ready__title">
              <span className="hanzi call-ready__hanzi" lang="zh-Hans">
                {call.title}
              </span>
              <PinyinText pinyin={call.titlePinyin} className="call-ready__pinyin" />
            </h1>
            <p className="call-ready__english">{call.titleEnglish}</p>

            <dl className="call-ready__facts">
              <div>
                <dt>Your goal</dt>
                <dd>{call.goal}</dd>
              </div>
              <div>
                <dt>Roles</dt>
                <dd>{call.roles}</dd>
              </div>
            </dl>

            {saved ? (
              <p className="call-ready__saved">
                {saved.bestScore !== null ? `Best so far: ${saved.bestScore}%.` : 'Practiced.'} {'·'}{' '}
                {call.turns.length} turns · pass mark {PASS_SCORE}%
              </p>
            ) : (
              <p className="call-ready__saved">
                {call.turns.length} turns · pass mark {PASS_SCORE}%
              </p>
            )}

            <div className="call-ready__guide">
              <p>
                <strong>How scoring works.</strong> A turn clears at {PASS_SCORE}%. Tap the mic, say your line, then
                see which characters the browser caught. A miss can simply mean the microphone did not catch you —
                your first try counts, so retry when you can.
              </p>
              <p>
                <strong>Mic check.</strong>{' '}
                {fallback
                  ? 'Live speech scoring is not available in this browser. Use record and compare instead; the call is marked self-rated and left out of your averages.'
                  : 'Speech scoring needs Chrome or Edge on localhost or HTTPS. If the mic is blocked, use record and compare on any turn.'}
              </p>
            </div>

            <div className="call-ready__actions">
              <button type="button" className="btn btn--primary btn--lg" onClick={startCall}>
                <PhoneCall size={18} aria-hidden="true" />
                Start call
              </button>
            </div>
          </div>
        </section>
      </div>
    );
  }

  if (phase === 'summary') {
    return <CallSummary call={call} outcomes={outcomes} onAgain={startCall} />;
  }

  const mood: AvatarMood = answered
    ? result && result.score >= PASS_SCORE
      ? 'happy'
      : selfRated
        ? 'happy'
        : 'thinking'
    : micPhase === 'listening'
      ? 'listening'
      : micPhase === 'checking' || micPhase === 'error'
        ? 'thinking'
        : playing
          ? 'speaking'
          : 'idle';

  const statusLine = answered
    ? result && result.score >= PASS_SCORE
      ? 'That landed'
      : selfRated
        ? 'Practiced'
        : 'One more try'
    : micPhase === 'listening'
      ? 'Listening…'
      : micPhase === 'checking'
        ? 'Checking…'
        : playing
          ? '小满 is speaking'
          : 'Your turn';

  const model = turn.answers[0];
  const clock = `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;

  const subtitle = answered
    ? result
      ? { speaker: 'You', hanzi: result.heardHanzi || result.heard || '…', pinyin: result.heardPinyin, note: `${result.score}%` }
      : { speaker: 'You', hanzi: model.hanzi, pinyin: model.pinyin, note: 'Practiced · not scored' }
    : micPhase === 'listening' || micPhase === 'checking'
      ? {
          speaker: 'You',
          hanzi: heard || '…',
          pinyin: '',
          note: micPhase === 'checking' ? 'Checking…' : 'Listening…',
        }
      : {
          speaker: '小满',
          hanzi: turn.tutor.hanzi,
          pinyin: turn.tutor.pinyin,
          note: turn.tutor.english,
        };

  return (
    <div className="page page--call page--call-room page--call-live">
      <section className="call-live__stage" aria-label="Call with Xiaoman">
        <XiaomanAvatar
          variant="portrait"
          mood={mood}
          className="call-live__avatar"
          label={`Xiaoman, ${statusLine}`}
        />

        <div className="call-live__top">
          <button type="button" className="call-live__back" onClick={() => navigate('/call')} aria-label="All calls">
            <ArrowLeft size={18} aria-hidden="true" />
          </button>
          <p className="call-live__who">
            <span className="hanzi" lang="zh-Hans">小满</span>
            <PinyinText pinyin="Xiǎo Mǎn" />
          </p>
          <span className="call-live__meta">
            {clock} · {turnIndex + 1}/{call.turns.length}
          </span>
        </div>

        <span className={`call-live__state call-live__state--${mood}`} aria-live="polite">
          <span className="call-live__dot" aria-hidden="true" />
          {statusLine}
        </span>

        <div className="call-live__self" aria-hidden="true">
          <span className="call-live__self-name hanzi" lang="zh-Hans">小明</span>
          <span className="call-live__self-label">You</span>
          <Mic size={13} className="call-live__self-mic" />
        </div>

        <div className="call-subtitles" aria-live="polite">
          <span className="call-subtitles__speaker">{subtitle.speaker}</span>
          <p className={`call-subtitles__hanzi hanzi ${subtitle.hanzi === '…' ? 'is-placeholder' : ''}`.trim()} lang="zh-Hans">
            {subtitle.hanzi}
          </p>
          {subtitle.pinyin ? <PinyinText pinyin={subtitle.pinyin} className="call-subtitles__pinyin" /> : null}
          <p className="call-subtitles__note">{subtitle.note}</p>
        </div>
      </section>

      <div className="call-dock card">
        <p className="call-dock__cue">{turn.cue}</p>

        <div className="word-chips call-dock__chips">
          {turn.words.map((word: CallWord) => (
            <WordChip key={word.hanzi} word={word} onPlay={play} />
          ))}
        </div>

        {answered && result ? (
          <div className={`call-verdict ${result.score >= PASS_SCORE ? 'is-pass' : 'is-retry'}`.trim()}>
            <ScoreDial score={result.score} size={52} label="Turn score" />
            <div className="call-verdict__line">
              <p className="call-verdict__hanzi hanzi" lang="zh-Hans">{model.hanzi}</p>
              <PinyinText pinyin={model.pinyin} className="call-verdict__pinyin" />
            </div>
            {result.score < PASS_SCORE ? (
              <div className="call-verdict__detail">
                <SpeechScore result={result} dial={false} compact />
                <p className="call-verdict__hint">
                  A miss can also mean the microphone did not catch you. Try again — retry is the fastest fix.
                </p>
              </div>
            ) : null}
            <div className="call-verdict__actions">
              {result.score >= PASS_SCORE ? (
                <button type="button" className="btn btn--primary" onClick={finalizeTurn}>
                  {isLastTurn ? 'Finish call' : 'Continue'}
                  <ArrowRight size={17} aria-hidden="true" />
                </button>
              ) : (
                <>
                  <button type="button" className="btn btn--primary" onClick={retry}>
                    <RotateCcw size={16} aria-hidden="true" />
                    Try again
                  </button>
                  <button type="button" className="btn btn--ghost" onClick={finalizeTurn}>
                    Continue
                  </button>
                </>
              )}
            </div>
          </div>
        ) : null}

        {selfRated ? (
          <div className="call-verdict is-pass">
            <CheckCircle2 size={22} aria-hidden="true" />
            <div className="call-verdict__line">
              <p className="call-verdict__hanzi hanzi" lang="zh-Hans">{model.hanzi}</p>
              <PinyinText pinyin={model.pinyin} className="call-verdict__pinyin" />
            </div>
            <div className="call-verdict__actions">
              <button type="button" className="btn btn--primary" onClick={finalizeTurn}>
                {isLastTurn ? 'Finish call' : 'Continue'}
                <ArrowRight size={17} aria-hidden="true" />
              </button>
            </div>
          </div>
        ) : null}

        {attempts > 1 && !answered ? (
          <p className="call-dock__note">Attempt {attempts}</p>
        ) : null}

        <div className="call-dock__bar">
          {fallback ? (
            <FallbackRecorder hanzi={model.hanzi} onAccepted={acceptSelfRated} toneTarget={model} />
          ) : answered ? (
            <span className="call-dock__hint">Turn {turnIndex + 1} answered</span>
          ) : (
            <>
              <button
                type="button"
                className={`call-mic ${micPhase === 'listening' ? 'is-listening' : ''}`.trim()}
                onClick={startListening}
                disabled={micPhase === 'checking'}
                aria-label={micPhase === 'listening' ? 'Stop listening' : 'Speak your line'}
              >
                {micPhase === 'checking' ? (
                  <LoaderCircle size={26} className="spin" aria-hidden="true" />
                ) : micPhase === 'listening' ? (
                  <Square size={22} fill="currentColor" aria-hidden="true" />
                ) : (
                  <Mic size={26} aria-hidden="true" />
                )}
              </button>
              <span className="call-dock__hint">
                {micPhase === 'listening'
                  ? 'Listening — tap to stop'
                  : micPhase === 'checking'
                    ? 'Checking…'
                    : 'Tap to speak'}
              </span>
            </>
          )}

          <button type="button" className="call-hangup" onClick={() => navigate('/call')} aria-label="End call">
            <PhoneOff size={22} aria-hidden="true" />
          </button>
        </div>

        {!fallback && isRecognitionSupported() && !answered && micPhase !== 'checking' ? (
          <button type="button" className="text-btn text-btn--quiet mic-fallback-link" onClick={switchToFallback}>
            Record and compare instead
          </button>
        ) : null}

        {!fallback && micPhase !== 'listening' && micPhase !== 'checking' && tone.phase !== 'idle' ? (
          <div className="ai-tone call-dock__tone">
            <MicToneFeedback tone={tone} />
          </div>
        ) : null}

        {micError ? (
          <p className="call-dock__error" role="alert">
            <XCircle size={15} aria-hidden="true" />
            {micError}
          </p>
        ) : null}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Summary
// ---------------------------------------------------------------------------

function CallSummary({
  call,
  outcomes,
  onAgain,
}: {
  call: CallScenario;
  outcomes: TurnOutcome[];
  onAgain: () => void;
}) {
  const scored = outcomes.filter(
    (entry): entry is TurnOutcome & { firstResult: SpeechScoreResult } => Boolean(entry.firstResult),
  );
  const firstAvg =
    scored.length > 0
      ? Math.round(scored.reduce((sum, entry) => sum + entry.firstResult.score, 0) / scored.length)
      : null;
  const firstPasses = scored.filter((entry) => entry.firstResult.score >= PASS_SCORE).length;
  const retries = outcomes.reduce((sum, entry) => sum + Math.max(0, entry.attempts - 1), 0);
  const weak = aggregateWeakSounds(outcomes.map((entry) => entry.firstResult));
  const { addToReview } = useProgress();
  const toast = useToast();
  const [queued, setQueued] = useState(false);
  const missedIds = Array.from(
    new Set(
      outcomes
        .filter((outcome) => outcome.firstResult && outcome.firstResult.score < PASS_SCORE)
        .flatMap((outcome) => {
          const turn = call.turns.find((item) => item.id === outcome.turnId);
          return turn ? reviewItemIdsForText(turn.answers[0]?.hanzi ?? '') : [];
        }),
    ),
  );

  const addMissed = () => {
    const count = addToReview(missedIds);
    setQueued(true);
    toast(
      count > 0
        ? `${count} ${count === 1 ? 'word' : 'words'} added to review. They will come back soon.`
        : 'Those words are already on your review schedule.',
    );
  };

  return (
    <div className="page page--call page--call-summary">
      <header className="page-head">
        <h1 className="page-title">
          <span className="hanzi" lang="zh-Hans">{call.title}</span> · {call.titleEnglish}
        </h1>
        <p className="page-lede">First-try average. Self-rated turns are left out.</p>
      </header>

      <section className="call-summary card" aria-label="Call results">
        <div className="call-summary__score">
          {firstAvg !== null ? (
            <ScoreDial score={firstAvg} size={136} label="First-try average" />
          ) : (
            <div className="call-summary__selfrated">
              <CheckCircle2 size={28} aria-hidden="true" />
              <span>Self-rated</span>
            </div>
          )}
          <div className="call-summary__copy">
            <p className="eyebrow eyebrow--plain">First-try average</p>
            <h2 className="call-summary__headline">
              {firstAvg === null
                ? 'Practiced without a live score.'
                : firstAvg >= PASS_SCORE
                  ? 'The call flowed.'
                  : 'A little more polish will get you there.'}
            </h2>
            <p>
              {firstAvg === null
                ? 'Speech recognition was not available.'
                : `Scored on ${scored.length} of ${outcomes.length} turns. Pass mark ${PASS_SCORE}%.`}
            </p>
          </div>
        </div>

        <dl className="call-summary__stats">
          <div>
            <dt>Clear on first try</dt>
            <dd>
              {firstPasses} / {scored.length || 0}
            </dd>
          </div>
          <div>
            <dt>Retries</dt>
            <dd>{retries}</dd>
          </div>
          <div>
            <dt>Self-rated</dt>
            <dd>{outcomes.filter((entry) => entry.selfRated && !entry.firstResult).length}</dd>
          </div>
        </dl>
      </section>

      <section className="call-recap" aria-labelledby="call-recap-title">
        <div className="section-head">
          <h2 id="call-recap-title" className="section-title">
            Turn by turn
          </h2>
        </div>
        <ol className="call-recap__list">
          {outcomes.map((outcome, index) => {
            const turn = call.turns.find((entry) => entry.id === outcome.turnId);
            if (!turn) return null;
            const model = turn.answers[0];
            const first = outcome.firstResult;
            const clearFirst = Boolean(first && first.score >= PASS_SCORE);
            return (
              <li key={outcome.turnId} className="call-recap__row card">
                <div className="call-recap__num" aria-hidden="true">
                  {index + 1}
                </div>
                <div className="call-recap__body">
                  <p className="call-recap__prompt">{turn.cue}</p>
                  <p className="call-recap__line">
                    <span className="hanzi" lang="zh-Hans">{model.hanzi}</span>
                    <PinyinText pinyin={model.pinyin} />
                    <span>{model.english}</span>
                  </p>
                </div>
                <div className="call-recap__result">
                  {first ? (
                    <>
                      <span className={`pill ${clearFirst ? 'pill--jade' : 'pill--amber'}`.trim()}>
                        {clearFirst ? 'First try clear' : outcome.passed ? 'Passed on retry' : 'Needs another pass'}
                      </span>
                      <span className="call-recap__score">{first.score}%</span>
                    </>
                  ) : (
                    <>
                      <span className="pill pill--plain">Self-rated</span>
                      <span className="call-recap__score">Not scored</span>
                    </>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
      </section>

      {weak.length > 0 ? (
        <section className="weak-sounds card" aria-labelledby="call-weak-title">
          <div className="section-head">
            <h2 id="call-weak-title" className="section-title section-title--sm">
              Sounds to revisit
            </h2>
          </div>
          <ul className="weak-sounds__list">
            {weak.map((entry) => (
              <li key={entry.key} className={`weak-sound weak-sound--${entry.status}`}>
                <span className="weak-sound__hanzi hanzi" lang="zh-Hans">
                  {entry.char}
                </span>
                <span className="weak-sound__pinyin" lang="zh-Latn-pinyin">
                  {entry.pinyin}
                </span>
                <span className="weak-sound__label">
                  {STATUS_LABEL[entry.status]}
                  {entry.count > 1 ? ` · ${entry.count}×` : ''}
                </span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {missedIds.length > 0 ? (
        <section className="card missed-review-card" aria-label="Review missed words">
          <div>
            <p className="missed-review-card__title">Keep the words you missed</p>
            <p className="missed-review-card__body">
              {missedIds.length} {missedIds.length === 1 ? 'word' : 'words'} from this call can join your review
              schedule so they come back in a short session.
            </p>
          </div>
          <button type="button" className="btn btn--secondary" onClick={addMissed} disabled={queued}>
            <Repeat2 size={16} aria-hidden="true" />
            {queued ? 'Added to review' : `Add ${missedIds.length} to review`}
          </button>
        </section>
      ) : null}

      <div className="call-summary__actions">
        <button type="button" className="btn btn--primary" onClick={onAgain}>
          <RotateCcw size={17} aria-hidden="true" />
          Call again
        </button>
        <button type="button" className="btn btn--secondary" onClick={() => navigate('/call')}>
          Back to calls
        </button>
      </div>
    </div>
  );
}
