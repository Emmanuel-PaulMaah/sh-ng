import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Eye,
  EyeOff,
  Headphones,
  Info,
  Mic,
  Repeat2,
  RotateCcw,
  Square,
  Volume2,
  XCircle,
} from 'lucide-react';
import {
  STORIES,
  STORY_LEVELS,
  getStory,
  type Story,
  type StorySentence,
} from '../data/stories';
import { pluralize } from '../lib/format';
import { reviewItemIdsForText } from '../lib/progress';
import {
  STATUS_LABEL,
  aggregateWeakSounds,
  type ReadTarget,
  type SpeechScoreResult,
} from '../lib/pronunciation';
import {
  isSpeechSynthesisSupported,
  speakMandarin,
} from '../lib/speech';
import { useProgress } from '../lib/ProgressContext';
import { navigate } from '../lib/router';
import { ReadAloudMic } from '../components/ReadAloudMic';
import { PinyinText } from '../components/PinyinText';
import { ScoreDial, SpeechScore } from '../components/SpeechScore';
import { SpeakButton } from '../components/SpeakerButton';
import { useToast } from '../components/Toast';
import { WordChip } from '../components/WordChip';

/** A sentence is cleared at 80% of its characters. */
const STORY_PASS = 80;

type ReaderMode = 'read' | 'aloud';

interface AloudPanelState {
  result: SpeechScoreResult | null;
  passed: boolean;
  selfRated: boolean;
  attempts: number;
}

interface AloudOutcome {
  sentenceId: string;
  firstResult: SpeechScoreResult | null;
  passed: boolean;
  selfRated: boolean;
  attempts: number;
}

const SPEAKER_PREFIX = /^(小满|小明)[：:]\s*/;

/**
 * Dialogue lines carry a speaker label ("小满：…"). For reading aloud the
 * learner reads the line itself, so the label is shown separately and left out
 * of both the reference text and the model audio.
 */
function aloudParts(sentence: StorySentence): { speaker: string | null; target: ReadTarget } {
  const match = sentence.hanzi.match(SPEAKER_PREFIX);
  if (!match) {
    return { speaker: null, target: { hanzi: sentence.hanzi, pinyin: sentence.pinyin } };
  }
  return {
    speaker: match[1],
    target: {
      hanzi: sentence.hanzi.slice(match[0].length),
      pinyin: sentence.pinyin.replace(/^[^:：]*[:：]\s*/, ''),
    },
  };
}

export function StoryReaderPage({
  storyId,
  initialMode = 'read',
}: {
  storyId: string;
  initialMode?: ReaderMode;
}) {
  const story = getStory(storyId);
  if (!story) return <StoryNotFound />;
  return <StoryReader key={`${story.id}:${initialMode}`} story={story} initialMode={initialMode} />;
}

function StoryNotFound() {
  return (
    <div className="page page--stories">
      <div className="empty-card card">
        <p className="eyebrow">Stories</p>
        <h1 className="empty-card__title">That story isn’t on the shelf.</h1>
        <p className="empty-card__body">
          The link may be old. {STORIES.length} graded pieces are waiting in the reading room.
        </p>
        <div className="empty-card__actions">
          <button type="button" className="btn btn--primary" onClick={() => navigate('/stories')}>
            <ArrowLeft size={17} aria-hidden="true" />
            All stories
          </button>
        </div>
      </div>
    </div>
  );
}

function StoryReader({ story, initialMode }: { story: Story; initialMode: ReaderMode }) {
  const { saveStory, addToReview } = useProgress();
  const toast = useToast();
  const [queuedMissed, setQueuedMissed] = useState(false);
  const levelMeta = STORY_LEVELS[story.level];

  const [mode, setMode] = useState<ReaderMode>(initialMode);
  const [showPinyin, setShowPinyin] = useState(true);
  const [showEnglish, setShowEnglish] = useState(true);

  // Reading aloud — story playback
  const [playingId, setPlayingId] = useState<string | null>(null);
  const readTokenRef = useRef(0);
  const mountedRef = useRef(true);

  // Comprehension
  const [quizPicks, setQuizPicks] = useState<Record<string, number>>({});
  const solvedCount = story.questions.filter((question) => quizPicks[question.id] === question.answer).length;

  // Read-aloud guided mode
  const [aloudIndex, setAloudIndex] = useState(0);
  const [aloudOutcomes, setAloudOutcomes] = useState<AloudOutcome[]>([]);
  const [aloudPanel, setAloudPanel] = useState<AloudPanelState | null>(null);
  const [aloudFirst, setAloudFirst] = useState<SpeechScoreResult | null>(null);
  const [aloudMicKey, setAloudMicKey] = useState(0);
  const [aloudAttempts, setAloudAttempts] = useState(0);
  const [aloudPhase, setAloudPhase] = useState<'reading' | 'summary'>('reading');
  const aloudFirstRef = useRef<SpeechScoreResult | null>(null);
  const aloudAttemptsRef = useRef(0);
  const aloudSavedRef = useRef(false);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      readTokenRef.current += 1;
      if (isSpeechSynthesisSupported()) window.speechSynthesis.cancel();
    };
  }, []);

  // -------------------------------------------------------------------------
  // Story audio
  // -------------------------------------------------------------------------

  const stopAudio = () => {
    readTokenRef.current += 1;
    setPlayingId(null);
    if (isSpeechSynthesisSupported()) window.speechSynthesis.cancel();
  };

  const playText = (text: string, id: string) => {
    readTokenRef.current += 1;
    const token = readTokenRef.current;
    setPlayingId(id);
    speakMandarin(text, {
      onEnd: () => {
        if (mountedRef.current && readTokenRef.current === token) setPlayingId(null);
      },
      onError: (message) => {
        if (mountedRef.current && readTokenRef.current === token) {
          setPlayingId(null);
          toast(message);
        }
      },
    });
  };

  const playWholeStory = () => {
    readTokenRef.current += 1;
    const token = readTokenRef.current;
    const lines = story.sentences;
    const step = (index: number) => {
      if (!mountedRef.current || readTokenRef.current !== token) return;
      const sentence = lines[index];
      if (!sentence) {
        setPlayingId(null);
        return;
      }
      setPlayingId(sentence.id);
      speakMandarin(sentence.hanzi, {
        onEnd: () => {
          if (!mountedRef.current || readTokenRef.current !== token) return;
          if (index + 1 >= lines.length) {
            setPlayingId(null);
            return;
          }
          window.setTimeout(() => {
            if (mountedRef.current && readTokenRef.current === token) step(index + 1);
          }, 240);
        },
        onError: (message) => {
          if (mountedRef.current && readTokenRef.current === token) {
            setPlayingId(null);
            toast(message);
          }
        },
      });
    };
    step(0);
  };

  const toggleSentence = (sentence: StorySentence) => {
    if (playingId === sentence.id) stopAudio();
    else playText(sentence.hanzi, sentence.id);
  };

  const toggleGlossaryWord = (wordId: string, hanzi: string) => {
    if (playingId === wordId) stopAudio();
    else playText(hanzi, wordId);
  };

  // -------------------------------------------------------------------------
  // Mode switching
  // -------------------------------------------------------------------------

  const resetAloudTurn = () => {
    aloudFirstRef.current = null;
    aloudAttemptsRef.current = 0;
    setAloudFirst(null);
    setAloudAttempts(0);
    setAloudPanel(null);
    setAloudMicKey((value) => value + 1);
  };

  const resetAloud = () => {
    aloudSavedRef.current = false;
    setAloudIndex(0);
    setAloudOutcomes([]);
    setAloudPhase('reading');
    resetAloudTurn();
  };

  const switchMode = (next: ReaderMode) => {
    if (next === mode) return;
    stopAudio();
    setMode(next);
    if (next === 'aloud') resetAloud();
  };

  // -------------------------------------------------------------------------
  // Read-aloud scoring
  // -------------------------------------------------------------------------

  const handleAloudResult = (result: SpeechScoreResult, meta: { attempts: number }) => {
    aloudAttemptsRef.current += 1;
    setAloudAttempts(aloudAttemptsRef.current);
    if (!aloudFirstRef.current) {
      aloudFirstRef.current = result;
      setAloudFirst(result);
    }
    setAloudPanel({
      result,
      passed: result.score >= STORY_PASS,
      selfRated: false,
      attempts: meta.attempts,
    });
  };

  const handleAloudSelfRated = () => {
    aloudAttemptsRef.current += 1;
    setAloudAttempts(aloudAttemptsRef.current);
    setAloudPanel({ result: null, passed: false, selfRated: true, attempts: 0 });
  };

  const retryAloud = () => {
    setAloudPanel(null);
    setAloudMicKey((value) => value + 1);
  };

  const finalizeAloud = () => {
    if (!aloudPanel) return;
    const sentence = story.sentences[aloudIndex];
    if (!sentence) return;
    const first = aloudFirstRef.current;
    const passed = aloudPanel.passed || (first !== null && first.score >= STORY_PASS) || (aloudPanel.selfRated && !first);
    const outcome: AloudOutcome = {
      sentenceId: sentence.id,
      firstResult: first,
      passed,
      selfRated: aloudPanel.selfRated,
      attempts: Math.max(1, aloudAttemptsRef.current),
    };
    const nextOutcomes = [...aloudOutcomes, outcome];
    setAloudOutcomes(nextOutcomes);

    if (aloudIndex + 1 >= story.sentences.length) {
      const scored = nextOutcomes.filter(
        (entry): entry is AloudOutcome & { firstResult: SpeechScoreResult } => Boolean(entry.firstResult),
      );
      const firstAvg =
        scored.length > 0
          ? Math.round(scored.reduce((sum, entry) => sum + entry.firstResult.score, 0) / scored.length)
          : null;
      const firstPasses = scored.filter((entry) => entry.firstResult.score >= STORY_PASS).length;
      if (!aloudSavedRef.current) {
        aloudSavedRef.current = true;
        saveStory(story.id, {
          score: firstAvg,
          scored: scored.length,
          correct: firstPasses,
          total: story.sentences.length,
        });
      }
      setAloudPhase('summary');
    } else {
      setAloudIndex(aloudIndex + 1);
      resetAloudTurn();
    }
  };

  const handlePick = (questionId: string, answer: number, optionIndex: number) => {
    setQuizPicks((current) => {
      if (current[questionId] === answer) return current;
      return { ...current, [questionId]: optionIndex };
    });
  };

  // -------------------------------------------------------------------------
  // Render helpers
  // -------------------------------------------------------------------------

  const sentence = story.sentences[aloudIndex];
  const parts = sentence ? aloudParts(sentence) : null;
  const isLastSentence = aloudIndex === story.sentences.length - 1;

  const scoredOutcomes = aloudOutcomes.filter(
    (entry): entry is AloudOutcome & { firstResult: SpeechScoreResult } => Boolean(entry.firstResult),
  );
  const aloudAverage =
    scoredOutcomes.length > 0
      ? Math.round(scoredOutcomes.reduce((sum, entry) => sum + entry.firstResult.score, 0) / scoredOutcomes.length)
      : null;
  const aloudFirstPasses = scoredOutcomes.filter((entry) => entry.firstResult.score >= STORY_PASS).length;
  const aloudCleared = aloudOutcomes.filter((entry) =>
    entry.firstResult ? entry.firstResult.score >= STORY_PASS || entry.passed : entry.selfRated,
  ).length;
  const aloudRetries = aloudOutcomes.reduce((sum, entry) => sum + Math.max(0, entry.attempts - 1), 0);
  const aloudWeak = aggregateWeakSounds(aloudOutcomes.map((entry) => entry.firstResult));
  const aloudMissedIds = Array.from(
    new Set(
      aloudOutcomes
        .filter((outcome) => outcome.firstResult && outcome.firstResult.score < STORY_PASS)
        .flatMap((outcome) => {
          const sentenceEntry = story.sentences.find((item) => item.id === outcome.sentenceId);
          return sentenceEntry ? reviewItemIdsForText(aloudParts(sentenceEntry).target.hanzi) : [];
        }),
    ),
  );

  const addMissedWords = () => {
    const count = addToReview(aloudMissedIds);
    setQueuedMissed(true);
    toast(
      count > 0
        ? `${count} ${count === 1 ? 'word' : 'words'} added to review. They will come back soon.`
        : 'Those words are already on your review schedule.',
    );
  };

  const pinyinToggleLabel = showPinyin ? 'Pinyin on' : 'Pinyin off';
  const englishToggleLabel = showEnglish ? 'English on' : 'English off';

  return (
    <div className="page page--stories page--reader">
      <button type="button" className="text-btn reader-back" onClick={() => navigate('/stories')}>
        <ArrowLeft size={16} aria-hidden="true" />
        All stories
      </button>

      <header className="reader-head">
        <p className="eyebrow">
          {levelMeta.label} · {levelMeta.name} · {story.focus}
        </p>
        <h1 className="reader-title">
          <span className="hanzi reader-title__hanzi" lang="zh-Hans">
            {story.title}
          </span>
          <PinyinText pinyin={story.titlePinyin} className="reader-title__pinyin" />
        </h1>
        <p className="reader-title__english">{story.titleEnglish}</p>
        <p className="reader-blurb">{story.blurb}</p>
        <p className="reader-can-do">
          <strong>When you finish:</strong> {story.canDo}
        </p>
        <p className="reader-meta">
          <span>{story.kind === 'dialogue' ? 'Dialogue' : 'Short story'}</span>
          <span>{pluralize(story.sentences.length, 'sentence')}</span>
          <span>{pluralize(story.glossary.length, 'glossary word')}</span>
          <span>about {story.minutes} min</span>
        </p>
      </header>

      <div className="reader-toolbar card">
        <div className="segmented" role="group" aria-label="Reading mode">
          <button
            type="button"
            className={`segmented__btn ${mode === 'read' ? 'is-active' : ''}`.trim()}
            aria-pressed={mode === 'read'}
            onClick={() => switchMode('read')}
          >
            <BookOpen size={16} aria-hidden="true" />
            Read
          </button>
          <button
            type="button"
            className={`segmented__btn ${mode === 'aloud' ? 'is-active' : ''}`.trim()}
            aria-pressed={mode === 'aloud'}
            onClick={() => switchMode('aloud')}
          >
            <Mic size={16} aria-hidden="true" />
            Read aloud
          </button>
        </div>

        <div className="reader-toggles">
          <button
            type="button"
            className={`toggle-chip ${showPinyin ? 'is-on' : ''}`.trim()}
            aria-pressed={showPinyin}
            onClick={() => setShowPinyin((value) => !value)}
          >
            {showPinyin ? <Eye size={15} aria-hidden="true" /> : <EyeOff size={15} aria-hidden="true" />}
            {pinyinToggleLabel}
          </button>
          <button
            type="button"
            className={`toggle-chip ${showEnglish ? 'is-on' : ''}`.trim()}
            aria-pressed={showEnglish}
            onClick={() => setShowEnglish((value) => !value)}
          >
            {showEnglish ? <Eye size={15} aria-hidden="true" /> : <EyeOff size={15} aria-hidden="true" />}
            {englishToggleLabel}
          </button>
        </div>
      </div>

      {mode === 'read' ? (
        <div className="reader-read">
          <div className="reader-listen card">
            <div className="reader-listen__copy">
              <p className="eyebrow eyebrow--plain">Listen first</p>
              <p>Play the whole piece with each line lit as it is spoken, or tap a line to hear it alone.</p>
            </div>
            <button
              type="button"
              className={`btn ${playingId ? 'btn--secondary' : 'btn--primary'}`}
              onClick={playingId ? stopAudio : playWholeStory}
            >
              {playingId ? (
                <Square size={15} fill="currentColor" aria-hidden="true" />
              ) : (
                <Headphones size={18} aria-hidden="true" />
              )}
              {playingId ? 'Stop listening' : 'Listen to the whole story'}
            </button>
          </div>

          <ol className="story-lines" aria-label="Story text">
            {story.sentences.map((entry, index) => {
              const playing = playingId === entry.id;
              return (
                <li
                  key={entry.id}
                  className={`story-line ${playing ? 'is-playing' : ''}`.trim()}
                  data-sentence={entry.id}
                >
                  <button
                    type="button"
                    className={`story-line__play ${playing ? 'is-playing' : ''}`.trim()}
                    onClick={() => toggleSentence(entry)}
                    aria-label={playing ? `Stop sentence ${index + 1}` : `Play sentence ${index + 1}`}
                  >
                    {playing ? (
                      <Square size={15} fill="currentColor" aria-hidden="true" />
                    ) : (
                      <Volume2 size={18} aria-hidden="true" />
                    )}
                  </button>
                  <div className="story-line__body">
                    <p className="story-line__hanzi hanzi" lang="zh-Hans">
                      {entry.hanzi}
                    </p>
                    {showPinyin ? (
                      <PinyinText pinyin={entry.pinyin} className="story-line__pinyin" />
                    ) : null}
                    {showEnglish ? <p className="story-line__english">{entry.english}</p> : null}
                    {entry.note ? <p className="story-line__note">{entry.note}</p> : null}
                  </div>
                  <span className="story-line__num" aria-hidden="true">
                    {index + 1}
                  </span>
                </li>
              );
            })}
          </ol>

          <section className="reader-glossary card" aria-labelledby="reader-glossary-title">
            <div className="section-head">
              <h2 id="reader-glossary-title" className="section-title section-title--sm">
                Glossary
              </h2>
              <span className="section-meta">Tap a word to hear it</span>
            </div>
            <div className="word-chips">
              {story.glossary.map((word) => {
                const wordId = `gloss:${word.hanzi}`;
                return (
                  <WordChip
                    key={word.hanzi}
                    word={word}
                    onPlay={(text) => toggleGlossaryWord(wordId, text)}
                  />
                );
              })}
            </div>
            {story.glossary.some((word) => word.note) ? (
              <ul className="glossary-notes" aria-label="Glossary notes">
                {story.glossary
                  .filter((word) => word.note)
                  .map((word) => (
                    <li key={word.hanzi}>
                      <span className="hanzi glossary-notes__word" lang="zh-Hans">
                        {word.hanzi}
                      </span>
                      {word.note}
                    </li>
                  ))}
              </ul>
            ) : null}
          </section>

          <section className="story-quiz card" aria-labelledby="story-quiz-title">
            <div className="section-head">
              <h2 id="story-quiz-title" className="section-title section-title--sm">
                Did it land?
              </h2>
              <span className="section-meta">
                {solvedCount} of {story.questions.length} answered
              </span>
            </div>

            <ol className="quiz-list">
              {story.questions.map((question, questionIndex) => {
                const picked = quizPicks[question.id];
                const hasPicked = typeof picked === 'number';
                const correct = picked === question.answer;
                return (
                  <li key={question.id} className="quiz-item">
                    <p className="quiz-item__prompt">
                      <span className="quiz-item__num" aria-hidden="true">
                        {questionIndex + 1}
                      </span>
                      {question.prompt}
                    </p>
                    <div className="quiz-item__options" role="group" aria-label={question.prompt}>
                      {question.options.map((option, optionIndex) => {
                        const isPicked = picked === optionIndex;
                        const classNames = ['quiz-option'];
                        if (correct && isPicked) classNames.push('is-correct');
                        else if (hasPicked && isPicked && !correct) classNames.push('is-wrong');
                        if (correct && !isPicked) classNames.push('is-dimmed');
                        return (
                          <button
                            key={option}
                            type="button"
                            className={classNames.join(' ')}
                            onClick={() => handlePick(question.id, question.answer, optionIndex)}
                            disabled={correct}
                            aria-pressed={isPicked}
                          >
                            <span className="quiz-option__text hanzi" lang="zh-Hans">
                              {option}
                            </span>
                            {isPicked && correct ? <CheckCircle2 size={18} aria-hidden="true" /> : null}
                            {isPicked && !correct ? <XCircle size={18} aria-hidden="true" /> : null}
                          </button>
                        );
                      })}
                    </div>
                    {hasPicked ? (
                      <p
                        className={`quiz-item__feedback ${correct ? 'is-correct' : 'is-wrong'}`}
                        role="status"
                      >
                        {correct ? 'Correct. ' : 'Not this one. '}
                        {question.explanation}
                      </p>
                    ) : null}
                  </li>
                );
              })}
            </ol>

            <div className="story-quiz__foot">
              <button type="button" className="btn btn--primary" onClick={() => switchMode('aloud')}>
                <Mic size={17} aria-hidden="true" />
                Read it aloud
              </button>
              <button type="button" className="btn btn--ghost" onClick={() => navigate('/stories')}>
                Back to stories
              </button>
            </div>
          </section>
        </div>
      ) : aloudPhase === 'summary' ? (
        <div className="aloud-summary">
          <section className="call-summary card" aria-labelledby="aloud-summary-title">
            <div className="call-summary__score">
              {aloudAverage !== null ? (
                <ScoreDial score={aloudAverage} size={136} label="First-read average" />
              ) : (
                <div className="call-summary__selfrated">
                  <CheckCircle2 size={28} aria-hidden="true" />
                  <span>Self-rated</span>
                </div>
              )}
              <div className="call-summary__copy">
                <p className="eyebrow eyebrow--plain">First-read average</p>
                <h2 id="aloud-summary-title" className="call-summary__headline">
                  {aloudAverage === null
                    ? 'Read aloud, self-rated.'
                    : aloudAverage >= STORY_PASS
                      ? 'The story came through.'
                      : 'A solid first read — a little more polish next time.'}
                </h2>
                <p>
                  {aloudAverage === null
                    ? 'Speech recognition was not available, so every sentence was self-rated. Nothing was faked: there is no score to average.'
                    : `Averaged from the first scored read of ${scoredOutcomes.length} of ${aloudOutcomes.length} sentences. Pass mark ${STORY_PASS}%.`}
                </p>
              </div>
            </div>

            <dl className="call-summary__stats">
              <div>
                <dt>Sentences cleared</dt>
                <dd>
                  {aloudCleared} / {aloudOutcomes.length}
                </dd>
              </div>
              <div>
                <dt>Clear on first read</dt>
                <dd>
                  {aloudFirstPasses} / {scoredOutcomes.length || 0}
                </dd>
              </div>
              <div>
                <dt>Retries</dt>
                <dd>{aloudRetries}</dd>
              </div>
              <div>
                <dt>Self-rated</dt>
                <dd>{aloudOutcomes.filter((entry) => entry.selfRated && !entry.firstResult).length}</dd>
              </div>
            </dl>
          </section>

          <section className="call-recap" aria-labelledby="aloud-recap-title">
            <div className="section-head">
              <h2 id="aloud-recap-title" className="section-title">
                Sentence by sentence
              </h2>
              <span className="section-meta">First read and final result</span>
            </div>
            <ol className="call-recap__list">
              {aloudOutcomes.map((outcome, index) => {
                const entry = story.sentences.find((item) => item.id === outcome.sentenceId);
                if (!entry) return null;
                const entryParts = aloudParts(entry);
                const first = outcome.firstResult;
                const clearFirst = Boolean(first && first.score >= STORY_PASS);
                return (
                  <li key={outcome.sentenceId} className="call-recap__row card">
                    <div className="call-recap__num" aria-hidden="true">
                      {index + 1}
                    </div>
                    <div className="call-recap__body">
                      <p className="call-recap__prompt">
                        {entryParts.speaker ? `${entryParts.speaker} says` : entry.english}
                      </p>
                      <p className="call-recap__line">
                        <span className="hanzi" lang="zh-Hans">
                          {entryParts.target.hanzi}
                        </span>
                        <PinyinText pinyin={entryParts.target.pinyin} />
                      </p>
                    </div>
                    <div className="call-recap__result">
                      {first ? (
                        <>
                          <span className={`pill ${clearFirst ? 'pill--jade' : 'pill--amber'}`.trim()}>
                            {clearFirst ? 'First read clear' : outcome.passed ? 'Passed on retry' : 'Needs another read'}
                          </span>
                          <span className="call-recap__score">
                            {first.score}% first read
                            {outcome.attempts > 1 ? ` · ${outcome.attempts} attempts` : ''}
                          </span>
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

          {aloudWeak.length > 0 ? (
            <section className="weak-sounds card" aria-labelledby="aloud-weak-title">
              <div className="section-head">
                <h2 id="aloud-weak-title" className="section-title section-title--sm">
                  Sounds to revisit
                </h2>
                <span className="section-meta">From your first scored read of each sentence</span>
              </div>
              <ul className="weak-sounds__list">
                {aloudWeak.map((entry) => (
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
              <p className="weak-sounds__note">
                A missed character can also mean the microphone never caught it. Replay the model line, then read the
                sentence once more with the tone shapes in mind.
              </p>
            </section>
          ) : null}

          {aloudMissedIds.length > 0 ? (
            <section className="card missed-review-card" aria-label="Review missed words">
              <div>
                <p className="missed-review-card__title">Keep the words you missed</p>
                <p className="missed-review-card__body">
                  {aloudMissedIds.length} {aloudMissedIds.length === 1 ? 'word' : 'words'} from the lines you missed can
                  join your review schedule so they come back in a short session.
                </p>
              </div>
              <button
                type="button"
                className="btn btn--secondary"
                onClick={addMissedWords}
                disabled={queuedMissed}
              >
                <Repeat2 size={16} aria-hidden="true" />
                {queuedMissed ? 'Added to review' : `Add ${aloudMissedIds.length} to review`}
              </button>
            </section>
          ) : null}

          <div className="call-summary__actions">
            <button type="button" className="btn btn--primary" onClick={resetAloud}>
              <RotateCcw size={17} aria-hidden="true" />
              Read again
            </button>
            <button type="button" className="btn btn--secondary" onClick={() => switchMode('read')}>
              <BookOpen size={17} aria-hidden="true" />
              Back to the text
            </button>
            <button type="button" className="btn btn--ghost" onClick={() => navigate('/stories')}>
              All stories
            </button>
          </div>

          <p className="call-disclaimer">
            <Info size={14} aria-hidden="true" />
            <span>
              Scores reflect the characters your browser recognized in each sentence. Tones are inferred from those
              characters, not measured from pitch.
            </span>
          </p>
        </div>
      ) : sentence && parts ? (
        <div className="reader-aloud">
          <div className="aloud-progress card">
            <div className="aloud-progress__row">
              <span className="eyebrow eyebrow--plain">Read aloud</span>
              <span className="aloud-progress__count">
                Sentence {aloudIndex + 1} of {story.sentences.length}
              </span>
            </div>
            <div
              className="progress-track progress-track--slim"
              role="progressbar"
              aria-label="Sentences read"
              aria-valuemin={1}
              aria-valuemax={story.sentences.length}
              aria-valuenow={aloudIndex + 1}
            >
              <span
                className="progress-track__fill"
                style={{
                  width: `${Math.round(((aloudIndex + (aloudPanel ? 1 : 0.35)) / story.sentences.length) * 100)}%`,
                }}
              />
            </div>
          </div>

          <article className="aloud-card card" aria-label={`Sentence ${aloudIndex + 1}`}>
            <div className="aloud-card__head">
              <div>
                {parts.speaker ? (
                  <p className="aloud-speaker">
                    <span className="hanzi" lang="zh-Hans">
                      {parts.speaker}
                    </span>{' '}
                    says
                  </p>
                ) : null}
                <p className="aloud-instruction">Read the line aloud. Pass mark: {STORY_PASS}%.</p>
              </div>
              <SpeakButton text={parts.target.hanzi} size="md" variant="soft" label="Hear the model" />
            </div>

            <div className="aloud-line">
              <p className="aloud-line__hanzi hanzi" lang="zh-Hans">
                {parts.target.hanzi}
              </p>
              {showPinyin ? <PinyinText pinyin={parts.target.pinyin} className="aloud-line__pinyin" /> : null}
              {showEnglish ? <p className="aloud-line__english">{sentence.english}</p> : null}
              {sentence.note ? <p className="aloud-line__note">{sentence.note}</p> : null}
            </div>

            <div className="aloud-response">
              {!aloudPanel ? (
                <div className="read-mic-host">
                  <ReadAloudMic
                    key={`${sentence.id}-${aloudMicKey}`}
                    targets={[parts.target]}
                    onResult={handleAloudResult}
                    onSelfRated={handleAloudSelfRated}
                    idleTitle={aloudAttempts > 0 ? 'Tap the mic to read it again' : 'Tap the mic and read the line'}
                    idleSub="One sentence, at a natural pace. The model button above plays the line."
                  />
                  {aloudFirst && aloudAttempts > 0 ? (
                    <p className="call-retry-note">
                      First read scored {aloudFirst.score}%. The pass mark is {STORY_PASS}%.
                    </p>
                  ) : null}
                </div>
              ) : aloudPanel.selfRated ? (
                <div className="aloud-panel">
                  <div className="speak-result speak-result--success" role="status">
                    <div className="speak-result__head">
                      <CheckCircle2 size={22} aria-hidden="true" />
                      <span>Marked as practiced</span>
                    </div>
                    <p>
                      This browser could not live-score the read, so this sentence is self-rated and left out of your
                      first-read average. Play the model again and compare whenever you like.
                    </p>
                  </div>
                  <div className="call-actions">
                    <button type="button" className="btn btn--primary" onClick={finalizeAloud}>
                      {isLastSentence ? 'Finish and see results' : 'Next sentence'}
                      <ArrowRight size={18} aria-hidden="true" />
                    </button>
                  </div>
                </div>
              ) : aloudPanel.result ? (
                <div
                  className={`aloud-panel ${aloudPanel.passed ? 'call-panel--passed' : 'call-panel--retry'}`.trim()}
                >
                  <div
                    className={`speak-result ${aloudPanel.passed ? 'speak-result--success' : 'speak-result--wrong'}`.trim()}
                    role="status"
                  >
                    <div className="speak-result__head">
                      {aloudPanel.passed ? (
                        <CheckCircle2 size={22} aria-hidden="true" />
                      ) : (
                        <XCircle size={22} aria-hidden="true" />
                      )}
                      <span>
                        {aloudPanel.passed
                          ? 'Clear reading.'
                          : `Not quite yet — ${STORY_PASS}% clears a sentence.`}
                      </span>
                    </div>
                    <p>
                      {aloudPanel.passed
                        ? 'That sentence is yours. Read the breakdown, then move on.'
                        : 'Listen to the model once more and try again. A miss can also mean the mic did not catch you. Retry is the fastest fix; continuing still shows it in your summary.'}
                    </p>
                  </div>

                  <SpeechScore
                    result={aloudPanel.result}
                    dial
                    dialLabel="Sentence score"
                    dialTone={aloudPanel.passed ? 'jade' : undefined}
                  />

                  <div className="call-actions">
                    {aloudPanel.passed ? (
                      <button type="button" className="btn btn--primary" onClick={finalizeAloud}>
                        {isLastSentence ? 'Finish and see results' : 'Next sentence'}
                        <ArrowRight size={18} aria-hidden="true" />
                      </button>
                    ) : (
                      <>
                        <button type="button" className="btn btn--primary" onClick={retryAloud}>
                          <RotateCcw size={17} aria-hidden="true" />
                          Try again
                        </button>
                        <button type="button" className="btn btn--ghost" onClick={finalizeAloud}>
                          Continue anyway
                        </button>
                      </>
                    )}
                  </div>
                  {aloudFirst && (!aloudPanel.passed || aloudAttempts > 1) ? (
                    <p className="call-retry-note">
                      Your first read ({aloudFirst.score}%) is what counts toward the first-read average.
                    </p>
                  ) : null}
                </div>
              ) : null}
            </div>
          </article>

          <div className="aloud-foot">
            <p className="aloud-tip">
              <Info size={14} aria-hidden="true" />
              <span>
                Scores come from the characters the browser recognized for this sentence. Background noise, a soft mic,
                or a rush at the start can drop a character even when your tones were right.
              </span>
            </p>
            <button type="button" className="text-btn text-btn--quiet" onClick={() => switchMode('read')}>
              <BookOpen size={15} aria-hidden="true" />
              Back to the text
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
