import { useEffect, useRef, useState, type ReactNode } from 'react';
import { CheckCircle2, CircleAlert, LoaderCircle, Mic, Square } from 'lucide-react';
import { useMicTone } from '../lib/useMicTone';
import { MicToneFeedback } from './ToneFeedback';

interface FallbackRecorderProps {
  hanzi: string;
  onAccepted: () => void;
  /** Target for the optional AI tone check; the same recording is reused, never recorded twice. */
  toneTarget?: { hanzi: string; pinyin: string };
  /** Optional custom review prompt; defaults to comparing with the model for `hanzi`. */
  prompt?: ReactNode;
}

type RecorderMode = 'idle' | 'starting' | 'recording' | 'review' | 'error';

/**
 * Recording fallback for browsers without SpeechRecognition.
 * The learner records themselves, plays it back next to the model, and marks
 * the attempt as practiced. Nothing is uploaded.
 */
export function FallbackRecorder({ hanzi, onAccepted, toneTarget, prompt }: FallbackRecorderProps) {
  const [mode, setMode] = useState<RecorderMode>('idle');
  const [url, setUrl] = useState('');
  const [error, setError] = useState('');
  const tone = useMicTone();
  const toneCheckRef = useRef(tone.check);
  toneCheckRef.current = tone.check;
  const toneTargetRef = useRef(toneTarget);
  toneTargetRef.current = toneTarget;
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);
  const urlRef = useRef('');
  const mountedRef = useRef(true);

  const clearTimer = () => {
    if (timerRef.current) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  };

  const stopStream = () => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
  };

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      clearTimer();
      const recorder = recorderRef.current;
      if (recorder && recorder.state !== 'inactive') {
        try {
          recorder.stop();
        } catch {
          // Already stopped.
        }
      }
      stopStream();
      if (urlRef.current) URL.revokeObjectURL(urlRef.current);
    };
  }, []);

  const stopRecording = () => {
    clearTimer();
    const recorder = recorderRef.current;
    if (recorder && recorder.state !== 'inactive') recorder.stop();
  };

  const startRecording = async () => {
    clearTimer();
    setError('');
    tone.reset();
    if (urlRef.current) {
      URL.revokeObjectURL(urlRef.current);
      urlRef.current = '';
      setUrl('');
    }

    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setError('Recording is not available in this browser. Practice aloud and mark it done below.');
      setMode('error');
      return;
    }

    setMode('starting');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!mountedRef.current) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      streamRef.current = stream;
      const preferred = typeof MediaRecorder.isTypeSupported === 'function' && MediaRecorder.isTypeSupported('audio/webm');
      const recorder = preferred ? new MediaRecorder(stream, { mimeType: 'audio/webm' }) : new MediaRecorder(stream);
      recorderRef.current = recorder;
      chunksRef.current = [];

      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) chunksRef.current.push(event.data);
      };
      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || 'audio/webm' });
        if (urlRef.current) URL.revokeObjectURL(urlRef.current);
        urlRef.current = URL.createObjectURL(blob);
        stopStream();
        if (mountedRef.current) {
          setUrl(urlRef.current);
          setMode('review');
        }
        const target = toneTargetRef.current;
        if (blob.size > 0 && target) toneCheckRef.current(blob, target);
      };

      recorder.start();
      setMode('recording');
      timerRef.current = window.setTimeout(() => {
        if (recorder.state !== 'inactive') recorder.stop();
      }, 8000);
    } catch {
      stopStream();
      if (!mountedRef.current) return;
      setError('Microphone access is blocked or no microphone was found. Allow the microphone, or practice aloud and mark it done below.');
      setMode('error');
    }
  };

  if (mode === 'starting') {
    return (
      <div className="recorder recorder--center">
        <LoaderCircle size={24} className="spin" aria-hidden="true" />
        <p className="mic-caption" aria-live="polite">
          Waiting for your microphone…
        </p>
      </div>
    );
  }

  if (mode === 'recording') {
    return (
      <div className="recorder">
        <button type="button" className="mic-btn is-listening" onClick={stopRecording} aria-label="Stop recording">
          <Square size={24} fill="currentColor" aria-hidden="true" />
        </button>
        <p className="mic-caption">
          <strong>Recording… tap to stop</strong>
          <span>Stops by itself after 8 seconds.</span>
        </p>
      </div>
    );
  }

  if (mode === 'review') {
    return (
      <div className="recorder recorder--review">
        <audio className="record-playback" controls src={url} aria-label="Your recording" />
        <p className="recorder__prompt">
          {prompt ?? (
            <>
              Play it back next to the model: did the tones land? Say <span className="hanzi-inline">{hanzi}</span> once
              more while you listen.
            </>
          )}
        </p>
        <div className="recorder__actions">
          <button type="button" className="btn btn--primary" onClick={onAccepted}>
            <CheckCircle2 size={18} aria-hidden="true" />
            Sounds right
          </button>
          <button type="button" className="btn btn--secondary" onClick={() => void startRecording()}>
            Record again
          </button>
        </div>
        <MicToneFeedback tone={tone} />
      </div>
    );
  }

  if (mode === 'error') {
    return (
      <div className="recorder">
        <div className="speak-result speak-result--wrong" role="alert">
          <div className="speak-result__head">
            <CircleAlert size={22} aria-hidden="true" />
            <span>Recording did not start</span>
          </div>
          <p>{error}</p>
          <div className="speak-result__actions">
            <button type="button" className="btn btn--secondary" onClick={() => void startRecording()}>
              Try recording again
            </button>
            <button type="button" className="btn btn--primary" onClick={onAccepted}>
              I practiced aloud
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="recorder">
      <button type="button" className="mic-btn" onClick={() => void startRecording()} aria-label="Record yourself speaking">
        <Mic size={28} aria-hidden="true" />
      </button>
      <p className="mic-caption">
        <strong>Record yourself speaking</strong>
        <span>Then play it back and compare with the model.</span>
      </p>
    </div>
  );
}
