import { useRef, useState } from 'react';
import { Download, Upload } from 'lucide-react';
import { useProgress } from '../lib/ProgressContext';
import { exportProgressFile, importProgressFile, type Progress } from '../lib/progress';
import { ConfirmDialog } from './ConfirmDialog';
import { useToast } from './Toast';

function downloadText(filename: string, text: string): void {
  const blob = new Blob([text], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function downloadProgressBackup(progress: Progress): void {
  const stamp = new Date().toISOString().slice(0, 10);
  downloadText(`sheng-progress-${stamp}.json`, exportProgressFile(progress));
}

/** Export and import the browser-saved progress file. */
export function BackupControls({ compact = false }: { compact?: boolean }) {
  const { progress, importProgress, markBackupMade } = useProgress();
  const toast = useToast();
  const inputRef = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState<Progress | null>(null);

  const backup = () => {
    downloadProgressBackup(progress);
    markBackupMade();
    toast('Backup file downloaded. Keep it somewhere safe.');
  };

  const readFile = async (file: File | undefined) => {
    if (!file) return;
    const raw = await file.text();
    const next = importProgressFile(raw);
    if (!next) {
      toast('That file is not a shēng progress backup.');
      return;
    }
    setPending(next);
  };

  return (
    <div className={`backup-controls ${compact ? 'backup-controls--compact' : ''}`.trim()}>
      <button type="button" className="text-btn" onClick={backup}>
        <Download size={14} aria-hidden="true" />
        Export progress
      </button>
      <button type="button" className="text-btn" onClick={() => inputRef.current?.click()}>
        <Upload size={14} aria-hidden="true" />
        Import progress
      </button>
      <input
        ref={inputRef}
        type="file"
        accept="application/json,.json"
        className="sr-only"
        aria-label="Import a progress backup file"
        onChange={(event) => {
          void readFile(event.target.files?.[0]);
          event.target.value = '';
        }}
      />
      <ConfirmDialog
        open={pending !== null}
        title="Replace progress with this backup?"
        body="This replaces the missions, review schedule, and settings saved in this browser with the contents of the file. Export your current progress first if you are not sure."
        confirmLabel="Import and replace"
        cancelLabel="Keep current progress"
        onConfirm={() => {
          if (pending) {
            importProgress(pending);
            toast('Progress imported. Your schedule is back.');
          }
          setPending(null);
        }}
        onCancel={() => setPending(null)}
      />
    </div>
  );
}
