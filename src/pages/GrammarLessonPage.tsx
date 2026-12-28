import { useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, CheckCircle2, RotateCcw, XCircle } from 'lucide-react';
import { MISSIONS } from '../data/course';
import {
  GRAMMAR_LESSONS,
  getGrammarLesson,
  grammarPatternCount,
  type GrammarBlock,
  type GrammarLesson,
  type GrammarQuestion,
} from '../data/grammar';
import { useProgress } from '../lib/ProgressContext';
import { navigate } from '../lib/router';
import { AiExamples } from '../components/AiExamples';
import { AiGrammarCoach } from '../components/AiGrammarCoach';
import { PinyinText } from '../components/PinyinText';
import { SpeakButton } from '../components/SpeakerButton';

interface GrammarLessonPageProps {
  lessonId: string;
}

export function GrammarLessonPage({ lessonId }: GrammarLessonPageProps) {
  const lesson = getGrammarLesson(lessonId);
  const { saveGrammar, progress } = useProgress();
  const [picks, setPicks] = useState<Record<string, number>>({});
  const [practiceDone, setPracticeDone] = useState(false);
  const recordedRef = useRef(false);

  if (!lesson) {
    return (
      <div className="page">
        <div className="empty-card card">
          <p className="eyebrow">Grammar desk</p>
          <h1 className="empty-card__title">That lesson isn&rsquo;t here.</h1>
          <p className="empty-card__body">Pick a lesson from the grammar desk and start there.</p>
          <button type="button" className="btn btn--primary" onClick={() => navigate('/grammar')}>
            All lessons
          </button>
        </div>
      </div>
    );
  }

  const index = GRAMMAR_LESSONS.findIndex((entry) => entry.id === lesson.id);
  const previous = index > 0 ? GRAMMAR_LESSONS[index - 1] : null;
  const next = index < GRAMMAR_LESSONS.length - 1 ? GRAMMAR_LESSONS[index + 1] : null;
  const patternCount = grammarPatternCount(lesson);

  const recordIfComplete = (quizAllCorrect: boolean, practiceComplete: boolean) => {
    if (!lesson || !quizAllCorrect || !practiceComplete || recordedRef.current) return;
    recordedRef.current = true;
    saveGrammar(lesson.id, lesson.quiz.length, lesson.quiz.length);
  };

  const handlePick = (questionId: string, answer: number, optionIndex: number) => {
    const nextPicks = { ...picks };
    if (picks[questionId] !== answer) nextPicks[questionId] = optionIndex;
    setPicks(nextPicks);
    const nextAllCorrect = lesson.quiz.every((question) => nextPicks[question.id] === question.answer);
    recordIfComplete(nextAllCorrect, practiceDone);
  };

  const answeredCount = lesson.quiz.filter((question) => typeof picks[question.id] === 'number').length;
  const allCorrect = lesson.quiz.every((question) => picks[question.id] === question.answer);
  const relatedMissions = lesson.relatedMissions
    .map((id) => MISSIONS.find((mission) => mission.id === id))
    .filter((mission): mission is (typeof MISSIONS)[number] => Boolean(mission));
  const alreadyDone = Boolean(progress.grammar[lesson.id]);

  return (
    <div className="page page--grammar page--lesson">
      <button type="button" className="text-btn reader-back" onClick={() => navigate('/grammar')}>
        <ArrowLeft size={16} aria-hidden="true" />
        All lessons
      </button>

      <header className="lesson-head">
        <p className="eyebrow">
          Lesson {lesson.number} of {GRAMMAR_LESSONS.length} · {lesson.minutes} min
          {alreadyDone ? ' · Complete' : ''}
        </p>
        <h1 className="lesson-title">
          <span className="hanzi lesson-title__hanzi" lang="zh-Hans">
            {lesson.title}
          </span>
          <PinyinText pinyin={lesson.titlePinyin} className="lesson-title__pinyin" />
        </h1>
        <p className="lesson-title__english">{lesson.english}</p>
        <p className="lesson-blurb">{lesson.blurb}</p>
        <p className="lesson-can-do">{lesson.canDo}</p>
        <p className="lesson-meta">
          <span>
            {patternCount} {patternCount === 1 ? 'pattern' : 'patterns'}
          </span>
          <span>1 sentence to build</span>
          <span>{lesson.quiz.length} quick checks</span>
        </p>
      </header>

      <div className="lesson-blocks">
        {lesson.blocks.map((block, blockIndex) => (
          <LessonBlock key={`${block.type}-${blockIndex}`} block={block} />
        ))}
      </div>

      <PracticeBuilder
        lesson={lesson}
        onDone={() => {
          setPracticeDone(true);
          recordIfComplete(allCorrect, true);
        }}
      />

      <section className="card lesson-ai" aria-labelledby="lesson-ai-title">
        <div className="section-head">
          <h2 id="lesson-ai-title" className="section-title section-title--sm">
            Say it your way
          </h2>
          <span className="section-meta">Optional · AI tutor</span>
        </div>
        <AiGrammarCoach lesson={lesson} />
        <AiExamples lesson={lesson} />
      </section>

      <section className="story-quiz card lesson-quiz" aria-labelledby="lesson-quiz-title">
        <div className="section-head">
          <h2 id="lesson-quiz-title" className="section-title section-title--sm">
            Check yourself
          </h2>
          <span className="section-meta">
            {allCorrect ? 'All correct' : `${answeredCount} of ${lesson.quiz.length} answered`}
          </span>
        </div>

        <ol className="quiz-list">
          {lesson.quiz.map((question, questionIndex) => (
            <QuizItem
              key={question.id}
              question={question}
              number={questionIndex + 1}
              picked={picks[question.id]}
              onPick={handlePick}
            />
          ))}
        </ol>

        <div className="story-quiz__foot">
          {answeredCount > 0 ? (
            <button
              type="button"
              className="btn btn--ghost"
              onClick={() => {
                setPicks({});
                recordedRef.current = false;
              }}
            >
              Try again
            </button>
          ) : null}
          {next ? (
            <button type="button" className="btn btn--primary" onClick={() => navigate(`/grammar/${next.id}`)}>
              Next: {next.title}
              <ArrowRight size={16} aria-hidden="true" />
            </button>
          ) : (
            <button type="button" className="btn btn--primary" onClick={() => navigate('/glossary')}>
              Open the glossary
              <ArrowRight size={16} aria-hidden="true" />
            </button>
          )}
        </div>
      </section>

      <section className="card lesson-links" aria-labelledby="lesson-links-title">
        <div className="section-head">
          <h2 id="lesson-links-title" className="section-title section-title--sm">
            Use it for real
          </h2>
          <span className="section-meta">Links to your course</span>
        </div>
        <p className="lesson-links__note">
          {lesson.promise} The words in this lesson come from these missions and practice rooms.
        </p>
        <div className="lesson-links__actions">
          {relatedMissions.map((mission) => (
            <button
              key={mission.id}
              type="button"
              className="btn btn--secondary"
              onClick={() => navigate(`/missions/${mission.id}`)}
            >
              Mission {mission.number} · <span className="hanzi" lang="zh-Hans">{mission.title}</span>
              <ArrowRight size={16} aria-hidden="true" />
            </button>
          ))}
          <button type="button" className="btn btn--primary" onClick={() => navigate(lesson.tryIt.to)}>
            {lesson.tryIt.label}
            <ArrowRight size={16} aria-hidden="true" />
          </button>
        </div>
      </section>

      <nav className="lesson-foot" aria-label="Lesson navigation">
        {previous ? (
          <button type="button" className="btn btn--secondary" onClick={() => navigate(`/grammar/${previous.id}`)}>
            <ArrowLeft size={16} aria-hidden="true" />
            {previous.title}
          </button>
        ) : (
          <span />
        )}
        {next ? (
          <button type="button" className="btn btn--secondary" onClick={() => navigate(`/grammar/${next.id}`)}>
            {next.title}
            <ArrowRight size={16} aria-hidden="true" />
          </button>
        ) : null}
      </nav>
    </div>
  );
}

function PracticeBuilder({ lesson, onDone }: { lesson: GrammarLesson; onDone: () => void }) {
  const practice = lesson.practice;
  const [picked, setPicked] = useState<number[]>([]);
  const [checked, setChecked] = useState(false);
  const [correct, setCorrect] = useState(false);
  const answer = picked.map((index) => practice.tokens[index]).join('');
  const isComplete = picked.length === practice.tokens.length;
  const used = new Set(picked);

  const addToken = (index: number) => {
    if (correct || used.has(index)) return;
    setPicked((current) => [...current, index]);
    setChecked(false);
  };

  const undo = () => {
    if (correct) return;
    setPicked((current) => current.slice(0, -1));
    setChecked(false);
  };

  const clear = () => {
    if (correct) return;
    setPicked([]);
    setChecked(false);
  };

  const check = () => {
    if (!isComplete || correct) return;
    const ok = answer === practice.answer;
    setChecked(true);
    setCorrect(ok);
    if (ok) onDone();
  };

  return (
    <section className="card lesson-practice" aria-labelledby="lesson-practice-title">
      <div className="section-head">
        <h2 id="lesson-practice-title" className="section-title section-title--sm">
          Build it yourself
        </h2>
        <span className="section-meta">One sentence</span>
      </div>
      <p className="lesson-practice__prompt">{practice.prompt}</p>

      <div className={`lesson-answer ${correct ? 'is-correct' : checked ? 'is-wrong' : ''}`.trim()} aria-live="polite">
        {picked.length === 0 ? (
          <span className="lesson-answer__placeholder">Tap the word chips below in the right order.</span>
        ) : (
          picked.map((index) => (
            <span key={`${index}-${practice.tokens[index]}`} className="lesson-token lesson-token--placed hanzi" lang="zh-Hans">
              {practice.tokens[index]}
            </span>
          ))
        )}
      </div>

      <div className="lesson-token-bank" role="group" aria-label="Word chips">
        {practice.tokens.map((token, index) => (
          <button
            key={`${token}-${index}`}
            type="button"
            className="lesson-token hanzi"
            lang="zh-Hans"
            disabled={used.has(index) || correct}
            onClick={() => addToken(index)}
          >
            {token}
          </button>
        ))}
      </div>

      {checked && !correct ? (
        <p className="lesson-practice__feedback is-wrong" role="status">
          Not this order yet. Check the pattern above, move one chip, and try again.
        </p>
      ) : null}
      {correct ? (
        <div className="lesson-practice__feedback is-correct" role="status">
          <p>
            <CheckCircle2 size={17} aria-hidden="true" /> {practice.answer} — {practice.english}
          </p>
          <p>{practice.explanation}</p>
        </div>
      ) : null}

      <div className="lesson-practice__actions">
        {!correct ? (
          <>
            <button type="button" className="btn btn--primary" onClick={check} disabled={!isComplete}>
              Check sentence
            </button>
            <button type="button" className="text-btn" onClick={undo} disabled={picked.length === 0}>
              <RotateCcw size={14} aria-hidden="true" />
              Undo last
            </button>
            <button type="button" className="text-btn text-btn--quiet" onClick={clear} disabled={picked.length === 0}>
              Clear
            </button>
          </>
        ) : (
          <span className="hint-text hint-text--success">Sentence built. Now try the quick checks below.</span>
        )}
      </div>
    </section>
  );
}

function LessonBlock({ block }: { block: GrammarBlock }) {
  if (block.type === 'text') {
    return <p className="lesson-text">{block.body}</p>;
  }

  if (block.type === 'pattern') {
    return (
      <article className="lesson-pattern card">
        <header className="lesson-pattern__head">
          <p className="lesson-pattern__formula">{block.formula}</p>
          <p className="lesson-pattern__meaning">{block.meaning}</p>
        </header>
        <ul className="lesson-examples">
          {block.examples.map((example) => (
            <li key={`${example.hanzi}-${example.pinyin}`} className="lesson-example">
              <SpeakButton
                text={example.hanzi}
                size="sm"
                variant="soft"
                className="lesson-example__play"
                ariaLabel={`Hear ${example.hanzi}`}
              />
              <div className="lesson-example__body">
                <p className="lesson-example__hanzi hanzi" lang="zh-Hans">
                  {example.hanzi}
                </p>
                <PinyinText pinyin={example.pinyin} className="lesson-example__pinyin" />
                <p className="lesson-example__english">{example.english}</p>
                {example.note ? <p className="lesson-example__note">{example.note}</p> : null}
              </div>
            </li>
          ))}
        </ul>
      </article>
    );
  }

  if (block.type === 'table') {
    return (
      <div className="lesson-table-card card">
        {block.caption ? <p className="lesson-table__caption">{block.caption}</p> : null}
        <div className="lesson-table-scroll">
          <table className="lesson-table">
            <thead>
              <tr>
                {block.headers.map((header) => (
                  <th key={header} scope="col">
                    {header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {block.rows.map((row) => (
                <tr key={row.join('|')}>
                  {row.map((cell, cellIndex) => (
                    <td
                      key={`${cell}-${cellIndex}`}
                      className={cellIndex === 0 ? 'hanzi lesson-table__chinese' : cellIndex === 1 ? 'lesson-table__pinyin' : undefined}
                      lang={cellIndex === 0 ? 'zh-Hans' : cellIndex === 1 ? 'zh-Latn-pinyin' : undefined}
                    >
                      {cell}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  if (block.type === 'trap') {
    return (
      <aside className="lesson-trap" aria-label="Common slip">
        <p className="lesson-trap__label">Common slip</p>
        <p className="lesson-trap__row lesson-trap__row--wrong">
          <XCircle size={17} aria-hidden="true" />
          <span className="hanzi lesson-trap__sentence" lang="zh-Hans">
            {block.wrong}
          </span>
        </p>
        <p className="lesson-trap__row lesson-trap__row--right">
          <CheckCircle2 size={17} aria-hidden="true" />
          <span className="hanzi lesson-trap__sentence" lang="zh-Hans">
            {block.right}
          </span>
        </p>
        <p className="lesson-trap__why">{block.why}</p>
      </aside>
    );
  }

  return (
    <p className="lesson-note">
      <strong>Good to know.</strong> {block.body}
    </p>
  );
}

function QuizItem({
  question,
  number,
  picked,
  onPick,
}: {
  question: GrammarQuestion;
  number: number;
  picked: number | undefined;
  onPick: (questionId: string, answer: number, optionIndex: number) => void;
}) {
  const hasPicked = typeof picked === 'number';
  const correct = picked === question.answer;

  return (
    <li className="quiz-item">
      <p className="quiz-item__prompt">
        <span className="quiz-item__num" aria-hidden="true">
          {number}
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
              onClick={() => onPick(question.id, question.answer, optionIndex)}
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
        <p className={`quiz-item__feedback ${correct ? 'is-correct' : 'is-wrong'}`} role="status">
          {correct ? 'Correct. ' : 'Not this one. '}
          {question.explanation}
        </p>
      ) : null}
    </li>
  );
}
