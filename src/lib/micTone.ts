import { loadAiConfig } from './ai';

/**
 * Background audio capture for the optional AI tone check.
 *
 * When a Gemini key is saved, a speaking attempt records a short clip at the
 * same time as the usual scoring. That one clip is sent to Gemini for tone
 * feedback, so the learner never records twice. Without a key, nothing starts.
 */

export interface ToneTarget {
  hanzi: string;
  pinyin: string;
}

/** True when a Gemini key is saved; only Gemini can listen to audio. */
export function toneCheckReady(): boolean {
  return Boolean(loadAiConfig().geminiKey);
}

export interface ToneCapture {
  /** Stops the capture and resolves with the clip, or null when nothing usable was captured. */
  stop(): Promise<Blob | null>;
  /** Stops the capture and drops the clip. */
  cancel(): void;
}

const MAX_CAPTURE_MS = 15000;

/**
 * Starts a silent recording. Never throws: returns null when a key is missing,
 * recording is not supported, or the microphone is busy or blocked.
 */
export async function startToneCapture(): Promise<ToneCapture | null> {
  if (!toneCheckReady()) return null;
  if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) return null;
  if (typeof MediaRecorder === 'undefined') return null;

  let stream: MediaStream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  } catch {
    return null;
  }

  const stopStream = () => stream.getTracks().forEach((track) => track.stop());

  let recorder: MediaRecorder;
  try {
    recorder = new MediaRecorder(stream);
  } catch {
    stopStream();
    return null;
  }

  const chunks: Blob[] = [];
  let stopped = false;
  let cancelled = false;
  let timer = 0;
  let settle: ((blob: Blob | null) => void) | null = null;

  const result = new Promise<Blob | null>((resolve) => {
    settle = resolve;
  });

  const finish = (blob: Blob | null) => {
    window.clearTimeout(timer);
    stopStream();
    if (settle) settle(cancelled ? null : blob);
    settle = null;
  };

  recorder.ondataavailable = (event) => {
    if (event.data && event.data.size > 0) chunks.push(event.data);
  };
  recorder.onstop = () => {
    const blob = chunks.length ? new Blob(chunks, { type: recorder.mimeType || 'audio/webm' }) : null;
    finish(blob && blob.size > 0 ? blob : null);
  };

  try {
    recorder.start();
  } catch {
    stopStream();
    return null;
  }

  timer = window.setTimeout(() => {
    if (recorder.state !== 'inactive') {
      try {
        recorder.stop();
      } catch {
        finish(null);
      }
    }
  }, MAX_CAPTURE_MS);

  return {
    stop: () => {
      if (stopped) return result;
      stopped = true;
      window.clearTimeout(timer);
      if (recorder.state !== 'inactive') {
        try {
          recorder.stop();
        } catch {
          finish(null);
        }
      } else {
        finish(null);
      }
      return result;
    },
    cancel: () => {
      if (stopped) {
        cancelled = true;
        return;
      }
      cancelled = true;
      stopped = true;
      window.clearTimeout(timer);
      if (recorder.state !== 'inactive') {
        try {
          recorder.stop();
        } catch {
          finish(null);
        }
      } else {
        finish(null);
      }
    },
  };
}
