import { ArrowRight, BookMarked, CheckCircle2 } from 'lucide-react';
import { GRAMMAR_LESSONS, grammarPatternCount, type GrammarLesson } from '../data/grammar';
import { useProgress } from '../lib/ProgressContext';
import { navigate } from '../lib/router';
import { PinyinText } from '../components/PinyinText';
import { Seal } from '../components/Seal';

const GROUP_ORDER = ['Say what happens', 'Ask and locate', 'Describe things'];

export function GrammarPage() {
  const { progress } = useProgress();
  const groups = GROUP_ORDER.map((group) => ({
    name: group,
    lessons: GRAMMAR_LESSONS.filter((lesson) => lesson.canDoGroup === group),
  })).filter((group) => group.lessons.length > 0);

  return (
    <div className="page page--grammar">
      <header className="page-head">
        <p className="eyebrow">Grammar desk</p>
        <h1 className="page-title">How sentences work</h1>
        <p className="page-lede">
          Seven short lessons on the mechanics of Mandarin. Each lesson ends with a sentence you build yourself,
          then a quick check. No verb endings or gender to memorise — just word order and a few linking words.
        </p>
      </header>

      <section className="grammar-cheatsheet card" aria-label="Three patterns that explain most sentences">
        <p className="grammar-cheatsheet__title">Three ideas to start</p>
        <ul className="grammar-cheatsheet__list">
          <li>
            <span className="grammar-cheatsheet__formula">Subject + Verb + Object</span>
            <span className="grammar-cheatsheet__gloss">谁 + 做什么 + 什么 — 我喝茶。</span>
          </li>
          <li>
            <span className="grammar-cheatsheet__formula">A + 是 + B</span>
            <span className="grammar-cheatsheet__gloss">A equals B — 我是美国人。</span>
          </li>
          <li>
            <span className="grammar-cheatsheet__formula">Statement + 吗？</span>
            <span className="grammar-cheatsheet__gloss">Turn any statement into a question — 你喝茶吗？</span>
          </li>
        </ul>
      </section>

      {groups.map((group) => (
        <section key={group.name} className="grammar-group" aria-labelledby={`grammar-group-${group.name}`}>
          <div className="section-head">
            <h2 id={`grammar-group-${group.name}`} className="section-title section-title--sm">
              {group.name}
            </h2>
            <span className="section-meta">
              {group.lessons.length} {group.lessons.length === 1 ? 'lesson' : 'lessons'}
            </span>
          </div>
          <ol className="grammar-list">
            {group.lessons.map((lesson) => (
              <GrammarCard
                key={lesson.id}
                lesson={lesson}
                done={Boolean(progress.grammar[lesson.id])}
              />
            ))}
          </ol>
        </section>
      ))}

      <p className="grammar-footnote">
        Words you meet in the lessons live in the glossary. Every card shows the Chinese, pinyin, and English side
        by side. Finished a lesson? Open the call or mission linked at the end to use the pattern for real.
      </p>
    </div>
  );
}

function GrammarCard({ lesson, done }: { lesson: GrammarLesson; done: boolean }) {
  const patternCount = grammarPatternCount(lesson);
  return (
    <li>
      <article className={`grammar-card card ${done ? 'is-done' : ''}`.trim()}>
        <span className="grammar-card__seal">
          <Seal char={lesson.numeral} tone={done ? 'filled' : 'outline'} size={40} label={`Lesson ${lesson.number}`} />
        </span>
        <div className="grammar-card__body">
          <p className="grammar-card__kicker">
            Lesson {lesson.number} · {lesson.minutes} min
            {done ? (
              <span className="pill pill--jade">
                <CheckCircle2 size={13} aria-hidden="true" />
                Complete
              </span>
            ) : null}
          </p>
          <h3 className="grammar-card__title">
            <span className="hanzi grammar-card__hanzi" lang="zh-Hans">
              {lesson.title}
            </span>
            <PinyinText pinyin={lesson.titlePinyin} className="grammar-card__pinyin" />
            <span className="grammar-card__english">{lesson.english}</span>
          </h3>
          <p className="grammar-card__promise">{lesson.blurb}</p>
          <p className="grammar-card__can-do">You will be able to: {lesson.canDo}</p>
          <p className="grammar-card__meta">
            {patternCount} {patternCount === 1 ? 'pattern' : 'patterns'} · 1 sentence to build · {lesson.quiz.length}{' '}
            quick checks
          </p>
        </div>
        <div className="grammar-card__actions">
          <button
            type="button"
            className={`btn ${done ? 'btn--secondary' : 'btn--primary'}`}
            onClick={() => navigate(`/grammar/${lesson.id}`)}
          >
            <BookMarked size={17} aria-hidden="true" />
            {done ? 'Review lesson' : 'Read lesson'}
            <ArrowRight size={16} aria-hidden="true" />
          </button>
        </div>
      </article>
    </li>
  );
}
