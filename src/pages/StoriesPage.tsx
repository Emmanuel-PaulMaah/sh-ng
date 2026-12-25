import { BookOpen, CheckCircle2, Mic } from 'lucide-react';
import {
  STORIES,
  STORY_LEVELS,
  type Story,
  type StoryLevel,
} from '../data/stories';
import { pluralize } from '../lib/format';
import { completedStoryCount } from '../lib/progress';
import { useProgress } from '../lib/ProgressContext';
import { navigate } from '../lib/router';
import { PinyinText } from '../components/PinyinText';

const LEVEL_ORDER: StoryLevel[] = [1, 2, 3];

export function StoriesPage() {
  const { progress } = useProgress();
  const done = completedStoryCount(progress);
  const percent = Math.round((done / STORIES.length) * 100);

  return (
    <div className="page page--stories">
      <header className="page-head">
        <p className="eyebrow">Reading room</p>
        <h1 className="page-title">Stories</h1>
        <p className="page-lede">
          Graded Mandarin you can actually finish. Read with pinyin and English beside you, listen to the whole piece,
          check what you understood, then read it aloud sentence by sentence for honest feedback.
        </p>
      </header>

      <section className="story-meter card" aria-label="Stories read aloud">
        <div className="story-meter__row">
          <span className="story-meter__label">Stories read aloud</span>
          <span className="story-meter__value">
            <strong>{done}</strong> of {STORIES.length}
          </span>
        </div>
        <div className="progress-track progress-track--slim" aria-hidden="true">
          <span className="progress-track__fill" style={{ width: `${percent}%` }} />
        </div>
        <p className="story-meter__note">
          Read mode is always open. Read-aloud mode scores each sentence at 80% or above in Chrome or Edge; without
          speech recognition it falls back to recording yourself and marking the sentence as practiced.
        </p>
      </section>

      {LEVEL_ORDER.map((level) => {
        const meta = STORY_LEVELS[level];
        const list = STORIES.filter((story) => story.level === level);
        if (list.length === 0) return null;
        return (
          <section key={level} className="story-level" aria-labelledby={`story-level-${level}`}>
            <div className="story-level__head">
              <div>
                <p className="eyebrow eyebrow--plain">{meta.label}</p>
                <h2 id={`story-level-${level}`} className="story-level__title">
                  {meta.name}
                </h2>
              </div>
              <p className="story-level__desc">{meta.description}</p>
            </div>

            <div className="story-grid">
              {list.map((story) => (
                <StoryCard key={story.id} story={story} savedScore={progress.stories[story.id]?.bestScore ?? null} done={Boolean(progress.stories[story.id])} />
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}

function StoryCard({
  story,
  done,
  savedScore,
}: {
  story: Story;
  done: boolean;
  savedScore: number | null;
}) {
  return (
    <article className={`story-card card ${done ? 'is-done' : ''}`.trim()}>
      <div className="story-card__top">
        <span className="pill pill--plain">{story.kind === 'dialogue' ? 'Dialogue' : 'Story'}</span>
        <span className="story-card__focus">{story.focus}</span>
      </div>

      <h3 className="story-card__title">
        <span className="hanzi story-card__hanzi" lang="zh-Hans">
          {story.title}
        </span>
        <PinyinText pinyin={story.titlePinyin} className="story-card__pinyin" />
        <span className="story-card__english">{story.titleEnglish}</span>
      </h3>

      <p className="story-card__blurb">{story.blurb}</p>
      <p className="story-card__can-do">{story.canDo}</p>

      <p className="story-card__meta">
        {pluralize(story.sentences.length, 'sentence')} · {pluralize(story.glossary.length, 'glossary word')} · about{' '}
        {story.minutes} min
      </p>

      {done ? (
        <p className="story-card__done">
          <CheckCircle2 size={15} aria-hidden="true" />
          {savedScore !== null
            ? `Read aloud complete · best first-read average ${savedScore}%`
            : 'Read aloud complete · self-rated'}
        </p>
      ) : null}

      <div className="story-card__actions">
        <button
          type="button"
          className={`btn ${done ? 'btn--secondary' : 'btn--primary'}`}
          onClick={() => navigate(`/stories/${story.id}`)}
        >
          <BookOpen size={17} aria-hidden="true" />
          Read
        </button>
        <button
          type="button"
          className="btn btn--ghost"
          onClick={() => navigate(`/stories/${story.id}?mode=aloud`)}
        >
          <Mic size={17} aria-hidden="true" />
          Read aloud
        </button>
      </div>
    </article>
  );
}
