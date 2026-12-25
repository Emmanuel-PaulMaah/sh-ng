import { Bell, BellOff } from 'lucide-react';
import { useProgress } from '../lib/ProgressContext';
import { useToast } from './Toast';

function permissionSupported(): boolean {
  return typeof window !== 'undefined' && 'Notification' in window;
}

/** Optional reminder setting. Reminders only fire while the app or browser is open. */
export function RemindersPanel() {
  const { progress, setReminders } = useProgress();
  const toast = useToast();
  const enabled = progress.reminders.enabled;
  const hour = progress.reminders.hour;
  const permission = permissionSupported() ? Notification.permission : 'unsupported';

  const toggle = async (next: boolean) => {
    if (next && permissionSupported() && Notification.permission === 'default') {
      try {
        await Notification.requestPermission();
      } catch {
        // The setting still works as an in-app reminder when the browser refuses.
      }
    }
    setReminders(next, hour);
    toast(
      next
        ? 'Reminders on. The app will remind you when it is open and words are ready.'
        : 'Reminders off.',
    );
  };

  return (
    <div className="reminders-panel">
      <div className="reminders-panel__row">
        <div>
          <p className="reminders-panel__title">
            {enabled ? <Bell size={16} aria-hidden="true" /> : <BellOff size={16} aria-hidden="true" />}
            Daily reminder
          </p>
          <p className="reminders-panel__note">
            Optional. Reminders show when the app is open or next opened. This app has no server, so it cannot
            message you while it is closed.
          </p>
        </div>
        <button
          type="button"
          className={`toggle-chip ${enabled ? 'is-on' : ''}`.trim()}
          aria-pressed={enabled}
          onClick={() => void toggle(!enabled)}
        >
          {enabled ? 'On' : 'Off'}
        </button>
      </div>
      {enabled ? (
        <label className="reminders-panel__time">
          <span>Remind me around</span>
          <select
            value={hour}
            onChange={(event) => setReminders(true, Number(event.target.value))}
            aria-label="Reminder hour"
          >
            {Array.from({ length: 24 }, (_, value) => value).map((value) => (
              <option key={value} value={value}>
                {String(value).padStart(2, '0')}:00
              </option>
            ))}
          </select>
        </label>
      ) : null}
      {enabled && permission === 'denied' ? (
        <p className="reminders-panel__note reminders-panel__note--warn">
          Your browser blocked notifications. You will still see a reminder inside the app when you open it.
        </p>
      ) : null}
      {enabled && permission === 'unsupported' ? (
        <p className="reminders-panel__note">
          This browser does not support system notifications. The in-app reminder still works.
        </p>
      ) : null}
    </div>
  );
}
