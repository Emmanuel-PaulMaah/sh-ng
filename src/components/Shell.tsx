import { Fragment, useState } from 'react';
import { Flame, RotateCcw, Route } from 'lucide-react';
import { GRAMMAR_LESSONS } from '../data/grammar';
import { GLOSSARY } from '../data/glossary';
import { MISSIONS } from '../data/course';
import { CALLS } from '../data/calls';
import { STORIES } from '../data/stories';
import {
  dateKey,
  getStreak,
  getWeek,
  dueCount,
  completedCallCount,
  completedStoryCount,
  completedGrammarCount,
  type Progress,
} from '../lib/progress';
import { useProgress } from '../lib/ProgressContext';
import { navigate } from '../lib/router';
import { BackupControls } from './BackupControls';
import { InstallButton } from './InstallButton';
import { Brand } from './Brand';
import { ThemeToggle } from './ThemeToggle';
import { ConfirmDialog } from './ConfirmDialog';
import { useToast } from './Toast';

export type NavId =
  | 'today'
  | 'learn'
  | 'more'
  | 'missions'
  | 'pinyin'
  | 'translate'
  | 'call'
  | 'stories'
  | 'grammar'
  | 'glossary'
  | 'review'
  | 'progress';

export interface NavItem {
  id: NavId;
  href: string;
  label: string;
  active: boolean;
  meta?: string;
  badge?: number;
  group?: string;
}

export function buildNavItems(routePath: string, progress: Progress, now: number = Date.now()): NavItem[] {
  const due = dueCount(progress, now);
  const completedCount = Object.keys(progress.completed).length;
  const callsDone = completedCallCount(progress);
  const storiesDone = completedStoryCount(progress);
  const grammarDone = completedGrammarCount(progress);
  return [
    {
      id: 'today',
      href: '#/today',
      label: 'Today',
      active: routePath === '/today' || routePath === '/',
    },
    {
      id: 'missions',
      href: '#/missions',
      label: 'Missions',
      active: routePath === '/missions' || /^\/missions\/[^/]+$/.test(routePath),
      meta: `${completedCount}/${MISSIONS.length}`,
      group: 'Learn',
    },
    {
      id: 'grammar',
      href: '#/grammar',
      label: 'Grammar',
      active: routePath === '/grammar' || /^\/grammar\/[^/]+$/.test(routePath),
      meta: `${grammarDone}/${GRAMMAR_LESSONS.length}`,
      group: 'Learn',
    },
    {
      id: 'pinyin',
      href: '#/pinyin',
      label: 'Pinyin lab',
      active: routePath === '/pinyin',
      group: 'Learn',
    },
    {
      id: 'review',
      href: '#/review',
      label: 'Review',
      active: routePath === '/review',
      badge: due > 0 ? due : undefined,
      group: 'Practice',
    },
    {
      id: 'call',
      href: '#/call',
      label: 'Call',
      active: routePath === '/call' || /^\/call\/[^/]+$/.test(routePath),
      meta: `${callsDone}/${CALLS.length}`,
      group: 'Practice',
    },
    {
      id: 'stories',
      href: '#/stories',
      label: 'Stories',
      active: routePath === '/stories' || /^\/stories\/[^/]+$/.test(routePath),
      meta: `${storiesDone}/${STORIES.length}`,
      group: 'Practice',
    },
    {
      id: 'glossary',
      href: '#/glossary',
      label: 'Glossary',
      active: routePath === '/glossary',
      meta: `${GLOSSARY.length} cards`,
      group: 'Word bank',
    },
    {
      id: 'translate',
      href: '#/translate',
      label: 'Translate',
      active: routePath === '/translate',
      group: 'Word bank',
    },
    {
      id: 'progress',
      href: '#/progress',
      label: 'Progress',
      active: routePath === '/progress',
      group: 'You',
    },
    {
      id: 'more',
      href: '#/more',
      label: 'Settings',
      active: routePath === '/more',
      group: 'You',
    },
  ];
}

export function buildMobileTabs(routePath: string, progress: Progress, now: number = Date.now()): NavItem[] {
  const due = dueCount(progress, now);
  const learnActive = /^\/(learn|missions|grammar|pinyin)/.test(routePath);
  const moreActive = /^\/(more|call|stories|translate|progress)/.test(routePath);
  return [
    { id: 'today', href: '#/today', label: 'Today', active: routePath === '/today' || routePath === '/' },
    { id: 'learn', href: '#/learn', label: 'Learn', active: learnActive },
    { id: 'review', href: '#/review', label: 'Review', active: routePath === '/review', badge: due > 0 ? due : undefined },
    { id: 'glossary', href: '#/glossary', label: 'Words', active: routePath === '/glossary' },
    { id: 'more', href: '#/more', label: 'More', active: moreActive },
  ];
}

export function WeekStrip({ progress, now = Date.now(), showStreak = true }: { progress: Progress; now?: number; showStreak?: boolean }) {
  const week = getWeek(progress, now);
  const streak = getStreak(progress, now);
  return (
    <div className="week-strip">
      {showStreak ? (
        <div className="week-strip__head">
          <span className={`week-strip__streak ${streak > 0 ? 'is-lit' : ''}`.trim()}>
            <Flame size={15} aria-hidden="true" />
            {streak > 0 ? `${streak}-day streak` : 'Start a streak'}
          </span>
          <span className="week-strip__label">This week</span>
        </div>
      ) : null}
      <ol className="week-strip__days" aria-label="Practice days this week">
        {week.map((day, index) => (
          <li
            key={`${day.key}-${index}`}
            className={`week-day ${day.active ? 'is-active' : ''} ${day.isToday ? 'is-today' : ''} ${day.isFuture ? 'is-future' : ''}`.trim()}
            aria-label={`${day.key}: ${day.active ? 'practiced' : day.isFuture ? 'upcoming' : 'not practiced'}${day.isToday ? ', today' : ''}`}
            aria-current={day.isToday ? 'date' : undefined}
          >
            <span className="week-day__dot" aria-hidden="true" />
            <span className="week-day__label" aria-hidden="true">
              {day.label}
            </span>
          </li>
        ))}
      </ol>
      <span className="sr-only">Today is {dateKey(now)}.</span>
    </div>
  );
}

export function Sidebar({ routePath }: { routePath: string }) {
  const { progress, resetProgress } = useProgress();
  const [confirmReset, setConfirmReset] = useState(false);
  const toast = useToast();
  const items = buildNavItems(routePath, progress);

  const confirm = () => {
    resetProgress();
    setConfirmReset(false);
    toast('Progress reset. Today is a fresh page.');
    if (routePath !== '/today' && routePath !== '/pinyin') navigate('/today');
  };

  return (
    <aside className="sidebar">
      <div className="sidebar__top">
        <Brand />
        <ThemeToggle />
      </div>

      <nav className="sidebar__nav" aria-label="Primary">
        <ul>
          {items.map((item, index) => (
            <Fragment key={item.id}>
              {item.group && items[index - 1]?.group !== item.group ? (
                <li className="nav-group__label" aria-hidden="true">
                  {item.group}
                </li>
              ) : null}
              <li>
                <a
                  href={item.href}
                  className={`nav-link ${item.active ? 'is-active' : ''}`.trim()}
                  aria-current={item.active ? 'page' : undefined}
                >
                  <NavIcon id={item.id} />
                  <span className="nav-link__label">{item.label}</span>
                  {item.meta ? <span className="nav-link__meta">{item.meta}</span> : null}
                  {item.badge ? (
                    <span className="nav-link__badge" aria-label={`${item.badge} due`}>
                      {item.badge}
                    </span>
                  ) : null}
                </a>
              </li>
            </Fragment>
          ))}
        </ul>
      </nav>

      <div className="sidebar__spacer" />

      <div className="sidebar__foot">
        <WeekStrip progress={progress} />
        <div className="sidebar__storage">
          <p>Progress is saved in this browser only. Export a backup before you clear site data.</p>
          <BackupControls compact />
          <InstallButton />
          <button type="button" className="text-btn text-btn--quiet" onClick={() => setConfirmReset(true)}>
            <RotateCcw size={14} aria-hidden="true" />
            Reset progress
          </button>
        </div>
      </div>

      <ConfirmDialog
        open={confirmReset}
        title="Reset all progress?"
        body="This clears completed missions, review history, tone practice, grammar lessons, call results, story results, bookmarks, and settings from this browser. It cannot be undone. Export a backup first if you may want it back."
        confirmLabel="Reset progress"
        cancelLabel="Keep my progress"
        onConfirm={confirm}
        onCancel={() => setConfirmReset(false)}
      />
    </aside>
  );
}

export function MobileHeader({ routePath }: { routePath: string }) {
  const { progress } = useProgress();
  const due = dueCount(progress);
  return (
    <header className="mobile-header">
      <Brand compact />
      <div className="mobile-header__actions">
        {due > 0 && routePath !== '/review' ? (
          <a className="mobile-header__due" href="#/review" onClick={(event) => { event.preventDefault(); navigate('/review'); }}>
            <span className="mobile-header__due-dot" aria-hidden="true" />
            {due} to review
          </a>
        ) : (
          <span className="mobile-header__note">
            <Route size={15} aria-hidden="true" />
            No account needed
          </span>
        )}
        <ThemeToggle />
      </div>
    </header>
  );
}

export function MobileNav({ routePath }: { routePath: string }) {
  const { progress } = useProgress();
  const items = buildMobileTabs(routePath, progress);
  return (
    <nav className="mobile-nav" aria-label="Primary mobile">
      {items.map((item) => (
        <a
          key={item.id}
          href={item.href}
          className={`mobile-nav__link ${item.active ? 'is-active' : ''}`.trim()}
          aria-current={item.active ? 'page' : undefined}
        >
          <span className="mobile-nav__icon">
            <NavIcon id={item.id} />
            {item.badge ? <span className="mobile-nav__badge" aria-hidden="true">{item.badge}</span> : null}
          </span>
          <span>{item.label}</span>
        </a>
      ))}
    </nav>
  );
}

function NavIcon({ id }: { id: NavItem['id'] }) {
  const size = 18;
  if (id === 'today') {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M4 10.5 12 4l8 6.5" />
        <path d="M6 9.5V20h12V9.5" />
        <path d="M10 20v-5h4v5" />
      </svg>
    );
  }
  if (id === 'missions') {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M4 6.5 9 4.5l6 2 5-2v13l-5 2-6-2-5 2z" />
        <path d="M9 4.5v13M15 6.5v13" />
      </svg>
    );
  }
  if (id === 'pinyin') {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M4 13v-2M8 17V7M12 20V4M16 16V8M20 13v-2" />
      </svg>
    );
  }
  if (id === 'translate') {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M4 5.5h7M7.5 3.5v2c0 3.8-1.8 6.2-4.5 7.5" />
        <path d="M6 9c1 2 2.7 3.8 4.7 5" />
        <path d="M13.5 20.5l3.8-9 3.8 9" />
        <path d="M14.8 17.6h5" />
      </svg>
    );
  }
  if (id === 'call') {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M21 16.9v2.6a1.9 1.9 0 0 1-2.1 1.9 18.8 18.8 0 0 1-8.2-2.9 18.5 18.5 0 0 1-5.7-5.7A18.8 18.8 0 0 1 2.1 4.6 1.9 1.9 0 0 1 4 2.5h2.6a1.9 1.9 0 0 1 1.9 1.6c.1.9.3 1.8.7 2.7a1.9 1.9 0 0 1-.4 2L7.7 9.9a15 15 0 0 0 5.7 5.7l1.1-1.1a1.9 1.9 0 0 1 2-.4c.9.4 1.8.6 2.7.7a1.9 1.9 0 0 1 1.8 2.1z" />
      </svg>
    );
  }
  if (id === 'stories') {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M12 7C10.4 5.6 8.3 5 5.5 5H3v13.5h2.5c2.8 0 4.9.6 6.5 2 1.6-1.4 3.7-2 6.5-2H21V5h-2.5c-2.8 0-4.9.6-6.5 2z" />
        <path d="M12 7v13.5" />
      </svg>
    );
  }
  if (id === 'grammar') {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M4 5.5h7M4 12h5M4 18.5h7" />
        <path d="M14 5.5h6M14 12h6M14 18.5h4" />
      </svg>
    );
  }
  if (id === 'glossary') {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect x="4" y="4" width="12" height="16" rx="2" />
        <path d="M18 7v11a2 2 0 0 1-2 2H8" />
        <path d="M8 9h4M8 13h4" />
      </svg>
    );
  }
  if (id === 'learn') {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M4 5.5 11 3l7 2.5v6.2c0 4-2.8 7.2-7 9.3-4.2-2.1-7-5.3-7-9.3z" />
        <path d="M8.5 11.5 11 14l4.5-5" />
      </svg>
    );
  }
  if (id === 'more') {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <circle cx="5" cy="12" r="1" />
        <circle cx="12" cy="12" r="1" />
        <circle cx="19" cy="12" r="1" />
      </svg>
    );
  }
  if (id === 'progress') {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M5 20V10M12 20V4M19 20v-7" />
      </svg>
    );
  }
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 11a8 8 0 0 1 14-5.3" />
      <path d="M18 3v4h-4" />
      <path d="M20 13a8 8 0 0 1-14 5.3" />
      <path d="M6 21v-4h4" />
    </svg>
  );
}
