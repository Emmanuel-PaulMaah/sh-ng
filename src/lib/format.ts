const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

export function formatLongDate(input: Date = new Date()): string {
  return `${DAYS[input.getDay()]}, ${input.getDate()} ${MONTHS[input.getMonth()]}`;
}

export function formatShortDate(timestamp: number): string {
  const date = new Date(timestamp);
  return `${date.getDate()} ${MONTHS[date.getMonth()].slice(0, 3)}`;
}

export function formatDueIn(dueAt: number, now: number = Date.now()): string {
  const diff = dueAt - now;
  if (diff <= 0) return 'due now';
  const minutes = Math.ceil(diff / 60000);
  if (minutes < 60) return `in ${minutes} ${minutes === 1 ? 'minute' : 'minutes'}`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `in ${hours} ${hours === 1 ? 'hour' : 'hours'}`;
  const days = Math.round(hours / 24);
  if (days < 14) return `in ${days} ${days === 1 ? 'day' : 'days'}`;
  const weeks = Math.round(days / 7);
  return `in ${weeks} weeks`;
}

export function formatPercent(fraction: number): string {
  return `${Math.round(fraction * 100)}%`;
}

function clockTime(date: Date): string {
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
}

/** A concrete local time: "today at 14:30" or "tomorrow at 09:00". */
export function formatDueAt(dueAt: number, now: number = Date.now()): string {
  if (dueAt <= now) return 'due now';
  const due = new Date(dueAt);
  const today = new Date(now);
  const startToday = new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime();
  const startDue = new Date(due.getFullYear(), due.getMonth(), due.getDate()).getTime();
  const dayDiff = Math.round((startDue - startToday) / 86400000);
  if (dayDiff === 0) return `today at ${clockTime(due)}`;
  if (dayDiff === 1) return `tomorrow at ${clockTime(due)}`;
  if (dayDiff > 1 && dayDiff < 7) {
    return `${due.toLocaleDateString('en-US', { weekday: 'long' })} at ${clockTime(due)}`;
  }
  return `${formatShortDate(dueAt)} at ${clockTime(due)}`;
}

export function pluralize(count: number, singular: string, plural = `${singular}s`): string {
  return `${count} ${count === 1 ? singular : plural}`;
}
