import type { ReviewMode, SessionSpec } from './types';

export function sessionSpecHref(spec: SessionSpec): string {
  if (spec.type === 'mission') return `/session/mission/${encodeURIComponent(spec.missionId)}`;
  const params = new URLSearchParams();
  params.set('mode', spec.mode);
  if (spec.take) params.set('take', String(spec.take));
  if (spec.ids?.length) params.set('ids', spec.ids.join(','));
  return `/session/review?${params.toString()}`;
}

/** Two route specs point at the same resumable session when their kind and target match. */
export function sameSessionSpec(a: SessionSpec, b: SessionSpec): boolean {
  if (a.type !== b.type) return false;
  if (a.type === 'mission' && b.type === 'mission') return a.missionId === b.missionId;
  if (a.type === 'review' && b.type === 'review') {
    if (a.mode !== b.mode) return false;
    if (a.mode === 'missed' && a.ids?.length && b.ids?.length) {
      return a.ids.join(',') === b.ids.join(',');
    }
    return true;
  }
  return false;
}

export const REVIEW_MODE_LABEL: Record<ReviewMode, string> = {
  due: 'Due words',
  all: 'All learned words',
  weak: 'Weak words',
  missed: 'Words you missed',
  speak: 'Speaking practice',
};
