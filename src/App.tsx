import { lazy, Suspense, useEffect, useRef } from 'react';
import { ProgressProvider, useProgress } from './lib/ProgressContext';
import { ToastProvider, useToast } from './components/Toast';
import { ThemeProvider } from './lib/theme';
import { useRoute, type Route } from './lib/router';
import { dateKey, dueCount } from './lib/progress';
import type { ReviewMode } from './lib/types';
import { MobileHeader, MobileNav, Sidebar } from './components/Shell';
import { TodayPage } from './pages/TodayPage';
import { MissionsPage } from './pages/MissionsPage';
import { MissionDetailPage } from './pages/MissionDetailPage';
import { SessionPage } from './pages/SessionPage';
import { navigate } from './lib/router';
import type { SessionSpec } from './lib/types';

const OnboardingPage = lazy(() => import('./pages/OnboardingPage').then((m) => ({ default: m.OnboardingPage })));
const ReviewPage = lazy(() => import('./pages/ReviewPage').then((m) => ({ default: m.ReviewPage })));
const PinyinLabPage = lazy(() => import('./pages/PinyinLabPage').then((m) => ({ default: m.PinyinLabPage })));
const CallPage = lazy(() => import('./pages/CallPage').then((m) => ({ default: m.CallPage })));
const StoriesPage = lazy(() => import('./pages/StoriesPage').then((m) => ({ default: m.StoriesPage })));
const StoryReaderPage = lazy(() => import('./pages/StoryReaderPage').then((m) => ({ default: m.StoryReaderPage })));
const GrammarPage = lazy(() => import('./pages/GrammarPage').then((m) => ({ default: m.GrammarPage })));
const GrammarLessonPage = lazy(() => import('./pages/GrammarLessonPage').then((m) => ({ default: m.GrammarLessonPage })));
const GlossaryPage = lazy(() => import('./pages/GlossaryPage').then((m) => ({ default: m.GlossaryPage })));
const TranslatePage = lazy(() => import('./pages/TranslatePage').then((m) => ({ default: m.TranslatePage })));
const LearnPage = lazy(() => import('./pages/LearnPage').then((m) => ({ default: m.LearnPage })));
const MorePage = lazy(() => import('./pages/MorePage').then((m) => ({ default: m.MorePage })));
const ProgressPage = lazy(() => import('./pages/ProgressPage').then((m) => ({ default: m.ProgressPage })));

const RouteFallback = () => (
  <div className="page" role="status" aria-live="polite">
    <div className="card route-loading">Opening this room…</div>
  </div>
);

function safeDecode(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

const REVIEW_MODES: ReviewMode[] = ['due', 'all', 'weak', 'missed', 'speak'];

function sessionSpecFor(route: Route): SessionSpec | null {
  const missionMatch = route.path.match(/^\/session\/mission\/([^/]+)$/);
  if (missionMatch) return { type: 'mission', missionId: safeDecode(missionMatch[1]) };
  if (route.path === '/session/review') {
    const rawMode = route.query.get('mode') as ReviewMode | null;
    const mode = rawMode && REVIEW_MODES.includes(rawMode) ? rawMode : 'due';
    const rawTake = Number(route.query.get('take'));
    const take = Number.isFinite(rawTake) && rawTake > 0 ? Math.min(20, Math.floor(rawTake)) : undefined;
    const ids = route.query
      .get('ids')
      ?.split(',')
      .map((id) => id.trim())
      .filter(Boolean);
    return { type: 'review', mode, take, ids: ids?.length ? ids : undefined };
  }
  return null;
}

function renderPage(route: Route) {
  const { path, query } = route;
  if (path === '/start') return <OnboardingPage />;
  if (path === '/learn') return <LearnPage />;
  if (path === '/more') return <MorePage />;
  if (path === '/progress') return <ProgressPage />;
  if (path === '/today' || path === '/') return <TodayPage />;
  if (path === '/missions') return <MissionsPage />;
  const missionMatch = path.match(/^\/missions\/([^/]+)$/);
  if (missionMatch) return <MissionDetailPage missionId={safeDecode(missionMatch[1])} />;
  if (path === '/pinyin') return <PinyinLabPage focusGym={query.get('focus') === 'tone-gym'} />;
  if (path === '/call') return <CallPage />;
  const callMatch = path.match(/^\/call\/([^/]+)$/);
  if (callMatch) return <CallPage callId={safeDecode(callMatch[1])} />;
  if (path === '/stories') return <StoriesPage />;
  const storyMatch = path.match(/^\/stories\/([^/]+)$/);
  if (storyMatch) {
    return (
      <StoryReaderPage
        storyId={safeDecode(storyMatch[1])}
        initialMode={query.get('mode') === 'aloud' ? 'aloud' : 'read'}
      />
    );
  }
  if (path === '/grammar') return <GrammarPage />;
  const grammarMatch = path.match(/^\/grammar\/([^/]+)$/);
  if (grammarMatch) return <GrammarLessonPage lessonId={safeDecode(grammarMatch[1])} />;
  if (path === '/glossary') return <GlossaryPage />;
  if (path === '/translate') return <TranslatePage />;
  if (path === '/review') return <ReviewPage />;
  return <NotFoundPage />;
}

function NotFoundPage() {
  return (
    <div className="page">
      <div className="empty-card card">
        <p className="eyebrow">404</p>
        <h1 className="empty-card__title">This page isn&rsquo;t here.</h1>
        <p className="empty-card__body">The link may be old or mistyped. Your lessons are right where you left them.</p>
        <button type="button" className="btn btn--primary" onClick={() => navigate('/today')}>
          Back to Today
        </button>
      </div>
    </div>
  );
}

function AppRoutes() {
  const route = useRoute();
  const { progress } = useProgress();
  const toast = useToast();
  const queryString = route.query.toString();
  const spec = sessionSpecFor(route);
  const focusGym = route.path === '/pinyin' && route.query.get('focus') === 'tone-gym';
  const firstRender = useRef(true);
  const reminderKeyRef = useRef<string | null>(null);

  // A new learner gets a two-minute first win before the full Today desk.
  useEffect(() => {
    if (route.path !== '/' && route.path !== '/today') return;
    if (progress.onboardingDone || Object.keys(progress.records).length > 0 || Object.keys(progress.completed).length > 0) {
      return;
    }
    navigate('/start');
  }, [route.path, progress.onboardingDone, progress.records, progress.completed]);

  // Optional reminder: fires when the app is open and words are ready, at most once a day.
  useEffect(() => {
    if (!progress.reminders.enabled) return;
    const today = dateKey();
    if (reminderKeyRef.current === today) return;
    const key = `sheng-reminder-${today}`;
    try {
      if (window.localStorage.getItem(key)) return;
      window.localStorage.setItem(key, '1');
    } catch {
      // Storage blocked: still show the in-app reminder once for this visit.
    }
    reminderKeyRef.current = today;
    const due = dueCount(progress);
    if (due <= 0) return;
    const message = `${due} ${due === 1 ? 'word is' : 'words are'} ready for review.`;
    toast(`Reminder: ${message}`);
    try {
      if ('Notification' in window && Notification.permission === 'granted') {
        new Notification('shēng · time for a quick review', { body: message });
      }
    } catch {
      // Notifications are optional; the toast above still shows.
    }
  }, [progress, toast]);

  useEffect(() => {
    const isFirst = firstRender.current;
    firstRender.current = false;
    if (spec) return;
    if (!focusGym) window.scrollTo(0, 0);
    if (!isFirst) {
      // Move focus to the content without yanking the scroll position back down.
      window.requestAnimationFrame(() => {
        document.getElementById('main')?.focus({ preventScroll: true });
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [route.path, queryString]);

  if (spec) {
    return <SessionPage key={`${route.path}?${queryString}`} spec={spec} />;
  }

  if (route.path === '/start') {
    return (
      <main id="main" className="app-main app-main--onboarding" tabIndex={-1}>
        <div className="route-view" key={route.path}>
          <Suspense fallback={<RouteFallback />}>{renderPage(route)}</Suspense>
        </div>
      </main>
    );
  }

  return (
    <div className="app-shell">
      <button
        type="button"
        className="skip-link"
        onClick={() => document.getElementById('main')?.focus()}
      >
        Skip to content
      </button>
      <Sidebar routePath={route.path} />
      <div className="app-frame">
        <MobileHeader routePath={route.path} />
        <main id="main" className="app-main" tabIndex={-1}>
          <div className="route-view" key={route.path}>
            <Suspense fallback={<RouteFallback />}>{renderPage(route)}</Suspense>
          </div>
        </main>
      </div>
      <MobileNav routePath={route.path} />
    </div>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <ToastProvider>
        <ProgressProvider>
          <AppRoutes />
        </ProgressProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}
