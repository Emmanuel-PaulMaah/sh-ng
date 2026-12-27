import { useState } from 'react';
import { ArrowRight, CalendarCheck, CheckCircle2, Mic, PlayCircle, Repeat2 } from 'lucide-react';
import { getItem } from '../data/course';
import { formatDueAt, pluralize } from '../lib/format';
import {
  dueItemIds,
  learnedItemIdsByDue,
  nextMission,
  REVIEW_LIMIT,
  weakItemIds,
} from '../lib/progress';
import { useProgress } from '../lib/ProgressContext';
import { navigate } from '../lib/router';
import { REVIEW_MODE_LABEL, sessionSpecHref } from '../lib/sessionSpec';
import { PinyinText } from '../components/PinyinText';

export function ReviewPage() {
  const { progress } = useProgress();
  const now = Date.now();
  const [batchSize, setBatchSize] = useState(REVIEW_LIMIT);
  const dueIds = dueItemIds(progress, now);
  const learnedIds = learnedItemIdsByDue(progress);
  const due = dueIds.length;
  const learned = learnedIds.length;
  const take = Math.min(batchSize, due);
  const batch = dueIds.slice(0, take);
  const next = nextMission(progress);
  const weak = weakItemIds(progress).slice(0, 8);
  const saved = progress.session?.spec.type === 'review' ? progress.session : null;

  const nextDueAt = learnedIds
    .map((id) => progress.records[id]?.dueAt ?? 0)
    .filter((dueAt) => dueAt > now)
    .sort((a, b) => a - b)[0];

  return (
    <div className="page page--narrow page--review">
      <header className="page-head">
        <p className="eyebrow">Spaced review</p>
        <h1 className="page-title">Review</h1>
        <p className="page-lede">
          Words you meet come back on a schedule: ten minutes later, then after a day, three days, a week, two weeks,
          a month. Recall one and it moves further out.
        </p>
      </header>

      {saved ? (
        <section className="card hub-resume" aria-label="Continue review">
          <div>
            <p className="eyebrow eyebrow--plain">Continue where you left off</p>
            <p className="hub-resume__title">Review · {REVIEW_MODE_LABEL[saved.spec.type === 'review' ? saved.spec.mode : 'due']}</p>
            <p className="hub-resume__meta">
              Step {saved.index + 1} of {saved.itemIds?.length ?? '—'} · the same words are waiting
            </p>
          </div>
          <button
            type="button"
            className="btn btn--primary"
            onClick={() => navigate(sessionSpecHref(saved.spec))}
          >
            <PlayCircle size={17} aria-hidden="true" />
            Continue review
          </button>
        </section>
      ) : null}

      {due > 0 ? (
        <section className="card review-cta" aria-labelledby="review-cta-title">
          <div className="review-cta__top">
            <div>
              <h2 id="review-cta-title" className="review-cta__title">
                <span className="stat-number stat-number--xl">{due}</span>
                <span>{due === 1 ? 'word is ready' : 'words are ready'}</span>
              </h2>
              <p className="review-cta__body">
                {batch.length < due
                  ? `This session takes the ${batch.length} most overdue words. The rest stay queued for next time, so keep it short.`
                  : 'A quick recall check: choose the meaning, pick the pinyin, or say it out loud. About two minutes.'}
              </p>
            </div>
            <span className="review-cta__icon" aria-hidden="true">
              <Repeat2 size={24} />
            </span>
          </div>

          <ul className="due-chips" aria-label="Words due now">
            {batch.map((id) => {
              const item = getItem(id);
              return (
                <li key={id} className="due-chip">
                  <span className="hanzi due-chip__hanzi" lang="zh-Hans">
                    {item.hanzi}
                  </span>
                  <PinyinText pinyin={item.pinyin} />
                </li>
              );
            })}
          </ul>

          {due > 5 ? (
            <div className="batch-picker" role="group" aria-label="Session size">
              <span className="batch-picker__label">Do now:</span>
              {[5, 8, 12]
                .filter((size, index, list) => size <= due && (index === 0 || size > list[index - 1]))
                .map((size) => (
                  <button
                    key={size}
                    type="button"
                    className={`batch-picker__btn ${take === Math.min(size, due) ? 'is-active' : ''}`.trim()}
                    aria-pressed={take === Math.min(size, due)}
                    onClick={() => setBatchSize(size)}
                  >
                    {size} words
                  </button>
                ))}
              {due < 12 ? (
                <button
                  type="button"
                  className={`batch-picker__btn ${take === due ? 'is-active' : ''}`.trim()}
                  aria-pressed={take === due}
                  onClick={() => setBatchSize(due)}
                >
                  All {due}
                </button>
              ) : null}
            </div>
          ) : null}

          <div className="review-cta__actions">
            <button
              type="button"
              className="btn btn--primary btn--lg"
              onClick={() => navigate(`/session/review?mode=due&take=${take}`)}
            >
              Review {pluralize(batch.length, 'word')}
              <ArrowRight size={18} aria-hidden="true" />
            </button>
            {learned > 0 ? (
              <>
                <button
                  type="button"
                  className="btn btn--secondary"
                  onClick={() => navigate('/session/review?mode=all')}
                >
                  Practice all {learned} learned words
                </button>
                <button
                  type="button"
                  className="btn btn--secondary"
                  onClick={() => navigate(`/session/review?mode=speak&take=${Math.min(8, learned)}`)}
                >
                  <Mic size={16} aria-hidden="true" />
                  Speak {Math.min(8, learned)} words aloud
                </button>
              </>
            ) : null}
          </div>
        </section>
      ) : (
        <section className="card review-empty" aria-labelledby="review-empty-title">
          <span className="review-empty__icon" aria-hidden="true">
            {learned === 0 ? <CalendarCheck size={24} /> : <CheckCircle2 size={24} />}
          </span>
          <h2 id="review-empty-title" className="review-empty__title">
            {learned === 0 ? 'Your review queue starts with your first word.' : 'Nothing is due right now.'}
          </h2>
          <p className="review-empty__body">
            {learned === 0
              ? 'Finish a mission and its words land here ten minutes later. From there the gaps grow: a day, three days, a week, a month.'
              : `${nextDueAt ? `Your next word comes back ${formatDueAt(nextDueAt, now)}. ` : ''}You can wait for the schedule, or practice the ${learned} words you've met whenever you like.`}
          </p>
          <div className="review-empty__actions">
            {learned === 0 ? (
              <>
                <button type="button" className="btn btn--primary btn--lg" onClick={() => navigate('/missions/hello')}>
                  Start with 你好
                  <ArrowRight size={18} aria-hidden="true" />
                </button>
                <button type="button" className="btn btn--ghost" onClick={() => navigate('/missions')}>
                  See all missions
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  className="btn btn--primary btn--lg"
                  onClick={() => navigate('/session/review?mode=all')}
                >
                  Practice all {learned} words
                  <ArrowRight size={18} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  className="btn btn--secondary"
                  onClick={() => navigate(`/session/review?mode=speak&take=${Math.min(8, learned)}`)}
                >
                  <Mic size={16} aria-hidden="true" />
                  Speak {Math.min(8, learned)} words aloud
                </button>
                <button
                  type="button"
                  className="btn btn--ghost"
                  onClick={() => navigate(next ? `/missions/${next.id}` : '/today')}
                >
                  {next ? `Next mission: ${next.title}` : 'Back to Today'}
                </button>
              </>
            )}
          </div>
        </section>
      )}

      {weak.length > 0 ? (
        <section className="card weak-words-card" aria-labelledby="review-weak-title">
          <div className="card-head">
            <div>
              <h2 id="review-weak-title" className="card-title">
                Words to revisit
              </h2>
              <p className="review-weak__note">Words you have missed before. Practise these when you want a short round.</p>
            </div>
            <span className="card-count">{weak.length}</span>
          </div>
          <div className="due-chips" aria-label="Weak words">
            {weak.map((id) => {
              const item = getItem(id);
              return (
                <span key={id} className="due-chip">
                  <span className="hanzi due-chip__hanzi" lang="zh-Hans">
                    {item.hanzi}
                  </span>
                  <PinyinText pinyin={item.pinyin} />
                </span>
              );
            })}
          </div>
          <div className="review-cta__actions">
            <button
              type="button"
              className="btn btn--secondary"
              onClick={() => navigate('/session/review?mode=weak')}
            >
              <Repeat2 size={16} aria-hidden="true" />
              Practice weak words
            </button>
          </div>
        </section>
      ) : null}

      <section className="card schedule-card" aria-labelledby="schedule-title">
        <div className="card-head">
          <h2 id="schedule-title" className="card-title">
            Your words
          </h2>
          <span className="card-count">{learned}</span>
        </div>

        {learned === 0 ? (
          <p className="schedule-empty">
            No words yet. Everything you learn in a mission appears here with its next review time. After each
            successful recall the gap grows: 10 minutes, 1 day, 3 days, 7 days, 14 days, 30 days.
          </p>
        ) : (
          <ul className="schedule-list">
            {learnedIds.map((id) => {
              const item = getItem(id);
              const record = progress.records[id];
              const isDue = record.dueAt <= now;
              return (
                <li key={id} className={`schedule-row ${isDue ? 'is-due' : ''}`.trim()}>
                  <span className="hanzi schedule-row__hanzi" lang="zh-Hans">
                    {item.hanzi}
                  </span>
                  <span className="schedule-row__meta">
                    <PinyinText pinyin={item.pinyin} />
                    <span className="schedule-row__meaning">{item.meaning}</span>
                  </span>
                  <span className="schedule-row__due">
                    {isDue ? 'Due now' : formatDueAt(record.dueAt, now)}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <p className="today-footnote">
        Review draws only from words you&rsquo;ve met. Your schedule is stored in this browser, not on a server.
      </p>
    </div>
  );
}
