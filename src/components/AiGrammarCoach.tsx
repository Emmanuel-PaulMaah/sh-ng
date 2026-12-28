import { useMemo, useState, type FormEvent } from 'react';
import { CheckCircle2, LoaderCircle, Send, XCircle } from 'lucide-react';
import type { GrammarLesson } from '../data/grammar';
import { hasAiKey } from '../lib/ai';
import { checkGrammarAnswer, type GrammarFeedback } from '../lib/aiTutor';
import { toPinyin } from '../lib/translate';
import { PinyinText } from './PinyinText';
import { SpeakButton } from './SpeakerButton';

/**
 * Optional AI check for a sentence the learner writes themselves.
 * It accepts any natural correct sentence and shows at most three real errors.
 */
export function AiGrammarCoach({ lesson }: { lesson: GrammarLesson }) {
  const [sentence, setSentence] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState<(GrammarFeedback & { pinyin: string }) | null>(null);
  const aiAvailable = hasAiKey();

  const pattern = useMemo(
    () => lesson.blocks.find((block): block is Extract<typeof block, { type: 'pattern' }> => block.type === 'pattern'),
    [lesson.blocks],
  );

  const vocabulary = useMemo(() => {
    const words = new Set(lesson.practice.tokens.filter((token) => /\p{Script=Han}/u.test(token)));
    words.add(lesson.practice.answer);
    return [...words].slice(0, 24);
  }, [lesson.practice]);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const text = sentence.replace(/\s+/g, ' ').trim();
    if (!text || busy) return;
    setBusy(true);
    setError('');
    setFeedback(null);
    try {
      const result = await checkGrammarAnswer({
        prompt: lesson.practice.prompt,
        pattern: pattern ? `${pattern.formula} (${pattern.meaning})` : lesson.promise,
        lesson: lesson.title,
        learnerSentence: text,
        vocabulary,
      });
      setFeedback({ ...result, pinyin: await toPinyin(result.model) });
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'The AI tutor could not check that sentence. Try again.');
    } finally {
      setBusy(false);
    }
  };

  if (!aiAvailable) {
    return (
      <p className="ai-coach__empty">
        Add a Gemini or Groq key in <a href="#/more">More → Settings</a> to get AI feedback on your own sentences.
      </p>
    );
  }

  return (
    <div className="ai-coach">
      <p className="ai-coach__lead">
        Write your own sentence with <strong>{pattern?.formula ?? lesson.title}</strong>. The AI tutor checks the word
        order and particles, and accepts any natural correct answer.
      </p>
      <form className="ai-coach__form" onSubmit={(event) => void submit(event)}>
        <label className="ai-coach__label" htmlFor={`ai-coach-${lesson.id}`}>
          Your Chinese sentence
        </label>
        <div className="ai-coach__row">
          <input
            id={`ai-coach-${lesson.id}`}
            className="ai-coach__input hanzi"
            lang="zh-Hans"
            value={sentence}
            onChange={(event) => setSentence(event.target.value)}
            placeholder={lesson.practice.answer}
            maxLength={60}
            autoComplete="off"
          />
          <button type="submit" className="btn btn--secondary" disabled={!sentence.trim() || busy}>
            {busy ? <LoaderCircle size={16} className="spin" aria-hidden="true" /> : <Send size={16} aria-hidden="true" />}
            {busy ? 'Checking…' : 'Check sentence'}
          </button>
        </div>
        <p className="ai-coach__hint">
          Example words from this lesson: {lesson.practice.tokens.filter((token) => /\p{Script=Han}/u.test(token)).join(' ')}
        </p>
      </form>

      {error ? (
        <p className="ai-coach__error" role="alert">
          {error}
        </p>
      ) : null}

      {feedback ? (
        <div className={`ai-coach__result ${feedback.ok ? 'is-ok' : 'is-fix'}`} role="status">
          <p className="ai-coach__result-title">
            {feedback.ok ? (
              <>
                <CheckCircle2 size={17} aria-hidden="true" /> That sentence works.
              </>
            ) : (
              <>
                <XCircle size={17} aria-hidden="true" /> Almost — one or two fixes.
              </>
            )}
          </p>
          {feedback.errors.length ? (
            <ul className="ai-coach__errors">
              {feedback.errors.map((item, index) => (
                <li key={`${index}-${item.part}`}>
                  <span className="ai-coach__wrong hanzi" lang="zh-Hans">
                    {item.part}
                  </span>
                  {item.fix ? (
                    <>
                      {' → '}
                      <span className="ai-coach__fix hanzi" lang="zh-Hans">
                        {item.fix}
                      </span>
                    </>
                  ) : null}
                  <span className="ai-coach__why">{item.why}</span>
                </li>
              ))}
            </ul>
          ) : null}
          <div className="ai-coach__model">
            <p className="ai-coach__model-label">One natural answer</p>
            <div className="ai-coach__model-row">
              <span className="ai-coach__model-hanzi hanzi" lang="zh-Hans">
                {feedback.model}
              </span>
              <SpeakButton text={feedback.model} size="sm" variant="soft" ariaLabel={`Hear ${feedback.model}`} />
            </div>
            {feedback.pinyin ? <PinyinText pinyin={feedback.pinyin} className="ai-coach__model-pinyin" /> : null}
          </div>
          <p className="privacy-note">AI feedback is a helpful second look, not a grade.</p>
        </div>
      ) : null}
    </div>
  );
}
