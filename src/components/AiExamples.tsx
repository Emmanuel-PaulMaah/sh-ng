import { useState } from 'react';
import { LoaderCircle, RefreshCw, Sparkles } from 'lucide-react';
import type { GrammarLesson } from '../data/grammar';
import { hasAiKey } from '../lib/ai';
import { generateExamples, type AiExample } from '../lib/aiTutor';
import { PinyinText } from './PinyinText';
import { SpeakButton } from './SpeakerButton';

/**
 * AI example sentences on demand. Uses the lesson's pattern and a few words.
 * Every sentence is validated for Hanzi and gets pinyin from pinyin-pro.
 */
export function AiExamples({ lesson }: { lesson: GrammarLesson }) {
  const [examples, setExamples] = useState<AiExample[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  if (!hasAiKey()) return null;

  const pattern = lesson.blocks.find((block) => block.type === 'pattern');
  const words = lesson.practice.tokens.filter((token) => /\p{Script=Han}/u.test(token));

  const load = async () => {
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      setExamples(
        await generateExamples({
          pattern: pattern && pattern.type === 'pattern' ? pattern.formula : lesson.promise,
          words: [lesson.practice.answer, ...words],
          lesson: lesson.title,
        }),
      );
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'The AI tutor could not make examples now. Try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="ai-examples">
      <p className="ai-coach__lead">
        Want more practice with this pattern? Ask the AI tutor for three fresh, short examples, then hear each one.
      </p>
      <div className="ai-examples__actions">
        <button type="button" className="btn btn--secondary" onClick={() => void load()} disabled={busy}>
          {busy ? (
            <LoaderCircle size={16} className="spin" aria-hidden="true" />
          ) : examples.length ? (
            <RefreshCw size={16} aria-hidden="true" />
          ) : (
            <Sparkles size={16} aria-hidden="true" />
          )}
          {busy ? 'Writing examples…' : examples.length ? 'Three new examples' : 'Make three examples'}
        </button>
      </div>
      {error ? (
        <p className="ai-coach__error" role="alert">
          {error}
        </p>
      ) : null}
      {examples.length ? (
        <ul className="ai-examples__list">
          {examples.map((example, index) => (
            <li key={`${example.hanzi}-${index}`} className="ai-examples__item">
              <SpeakButton text={example.hanzi} size="sm" variant="soft" ariaLabel={`Hear ${example.hanzi}`} />
              <div className="ai-examples__body">
                <p className="ai-examples__hanzi hanzi" lang="zh-Hans">
                  {example.hanzi}
                </p>
                {example.pinyin ? <PinyinText pinyin={example.pinyin} className="ai-examples__pinyin" /> : null}
                <p className="ai-examples__english">{example.english}</p>
              </div>
            </li>
          ))}
        </ul>
      ) : null}
      <p className="privacy-note">AI examples are checked for shape, not by a teacher. Read them aloud and judge.</p>
    </div>
  );
}
