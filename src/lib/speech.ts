import { tonelessPinyin } from './pinyin';

function speakFailureMessage(code: string): string {
  switch (code) {
    case 'not-allowed':
    case 'service-not-allowed':
      return 'Microphone access is blocked. Allow the microphone in your browser, or use the recording option.';
    case 'no-speech':
      return 'I did not hear anything. Try again a little closer to the microphone.';
    case 'audio-capture':
      return 'No microphone was found. Connect one and try again.';
    case 'network':
      return 'Live speech scoring needs an internet connection. You can still record yourself and compare.';
    case 'language-not-supported':
      return 'This browser does not support Mandarin speech recognition. Try Chrome or Edge, or record yourself instead.';
    case 'aborted':
      return 'Listening stopped before anything was heard.';
    default:
      return 'Speech recognition stopped unexpectedly. Try again, or record yourself instead.';
  }
}

export function isSpeechSynthesisSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined';
}

let cachedVoices: SpeechSynthesisVoice[] = [];

function refreshVoices(): SpeechSynthesisVoice[] {
  if (!isSpeechSynthesisSupported()) return [];
  try {
    cachedVoices = window.speechSynthesis.getVoices() ?? [];
  } catch {
    cachedVoices = [];
  }
  return cachedVoices;
}

if (isSpeechSynthesisSupported()) {
  refreshVoices();
  window.speechSynthesis.addEventListener?.('voiceschanged', refreshVoices);
}

function voiceScore(voice: SpeechSynthesisVoice): number {
  const lang = (voice.lang || '').toLowerCase().replace('_', '-');
  const name = voice.name || '';
  let score = 0;

  if (lang === 'zh-cn' || lang === 'zh-hans' || lang.startsWith('cmn')) score += 60;
  else if (lang.startsWith('zh-tw') || lang.startsWith('zh-hant')) score += 26;
  else if (lang.startsWith('zh-hk') || lang.startsWith('yue')) score += 8;
  else if (lang.startsWith('zh')) score += 20;
  else return -1;

  if (/natural|neural|online/i.test(name)) score += 12;
  if (/xiaoxiao|xiaoyi|yunxi|yunyang|xiaomo/i.test(name)) score += 8;
  if (/google/i.test(name)) score += 6;
  if (/huihui|yaoyao|kangkang|ting-?ting|meijia/i.test(name)) score += 5;
  if (voice.localService) score += 3;
  if (/premium|enhanced/i.test(name)) score += 4;
  return score;
}

function pickMandarinVoice(): SpeechSynthesisVoice | null {
  const voices = refreshVoices().length ? cachedVoices : refreshVoices();
  const ranked = voices
    .map((voice) => ({ voice, score: voiceScore(voice) }))
    .filter((entry) => entry.score >= 0)
    .sort((a, b) => b.score - a.score);
  return ranked[0]?.voice ?? null;
}

export interface SpeakOptions {
  rate?: number;
  onStart?: () => void;
  onEnd?: () => void;
  onError?: (message: string) => void;
}

/**
 * Speaks Mandarin with the best zh voice the browser exposes.
 * Safe to call from a click handler; calling it again cancels the previous utterance.
 */
export function speakMandarin(text: string, options: SpeakOptions = {}): void {
  if (!isSpeechSynthesisSupported()) {
    options.onError?.('This browser has no speech voice. Try Chrome or Edge.');
    return;
  }

  const synth = window.speechSynthesis;
  const voices = refreshVoices();
  const voice = pickMandarinVoice();
  if (voices.length > 0 && !voice) {
    options.onError?.('No Mandarin voice is installed in this browser. Try Chrome or Edge, or add a Chinese voice in your system settings.');
    return;
  }

  synth.cancel();

  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = voice?.lang || 'zh-CN';
  utterance.rate = options.rate ?? (text.length > 5 ? 0.82 : 0.78);
  utterance.pitch = 1;
  if (voice) utterance.voice = voice;

  let settled = false;
  let safetyTimer = 0;

  const finish = (error?: string) => {
    if (settled) return;
    settled = true;
    window.clearTimeout(safetyTimer);
    if (error) options.onError?.(error);
    else options.onEnd?.();
  };

  utterance.onstart = () => options.onStart?.();
  utterance.onend = () => finish();
  utterance.onerror = (event) => {
    const code = (event as SpeechSynthesisErrorEvent).error;
    if (code === 'interrupted' || code === 'canceled') finish();
    else finish('The Mandarin voice could not play. Check your speakers or try another browser.');
  };

  safetyTimer = window.setTimeout(() => finish(), 9000 + text.length * 900);

  // Calling speak immediately after cancel can be ignored by some Chromium builds.
  window.setTimeout(() => {
    if (settled) return;
    try {
      synth.speak(utterance);
    } catch {
      finish('The Mandarin voice could not play. Check your speakers or try another browser.');
    }
  }, 30);
}

// ---------------------------------------------------------------------------
// Speech recognition
// ---------------------------------------------------------------------------

interface RecognitionAlternative {
  transcript: string;
  confidence?: number;
}

interface RecognitionResult {
  isFinal: boolean;
  length: number;
  [index: number]: RecognitionAlternative;
}

interface RecognitionEvent {
  resultIndex: number;
  results: ArrayLike<RecognitionResult>;
}

interface RecognitionErrorEvent {
  error: string;
}

interface RecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: RecognitionEvent) => void) | null;
  onerror: ((event: RecognitionErrorEvent) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}

type RecognitionConstructor = new () => RecognitionLike;

export function getRecognitionConstructor(): RecognitionConstructor | null {
  if (typeof window === 'undefined') return null;
  const candidate = window as unknown as {
    SpeechRecognition?: RecognitionConstructor;
    webkitSpeechRecognition?: RecognitionConstructor;
  };
  return candidate.SpeechRecognition ?? candidate.webkitSpeechRecognition ?? null;
}

export function isRecognitionSupported(): boolean {
  return getRecognitionConstructor() !== null;
}

export interface RecognitionHandlers {
  onInterim?: (transcript: string) => void;
  onFinal: (alternatives: string[]) => void;
  onError: (message: string, code: string) => void;
  onEnd?: () => void;
  timeoutMs?: number;
}

export interface RecognitionController {
  stop: () => void;
  abort: () => void;
}

export function listenMandarin(handlers: RecognitionHandlers): RecognitionController | null {
  const Constructor = getRecognitionConstructor();
  if (!Constructor) {
    handlers.onError('This browser does not support live speech recognition. Try Chrome or Edge, or record yourself instead.', 'unsupported');
    return null;
  }

  let recognition: RecognitionLike;
  try {
    recognition = new Constructor();
  } catch {
    handlers.onError('Speech recognition could not start. Try Chrome or Edge, or record yourself instead.', 'unsupported');
    return null;
  }

  let finalSent = false;
  let errorSent = false;
  let lastInterim = '';
  let timer = 0;

  const clearSafetyTimer = () => window.clearTimeout(timer);

  recognition.lang = 'zh-CN';
  recognition.continuous = false;
  recognition.interimResults = true;
  recognition.maxAlternatives = 5;

  recognition.onresult = (event) => {
    let interim = '';
    for (let i = event.resultIndex; i < event.results.length; i += 1) {
      const result = event.results[i];
      if (!result) continue;
      if (result.isFinal) {
        const alternatives: string[] = [];
        for (let j = 0; j < result.length; j += 1) {
          const transcript = result[j]?.transcript?.trim();
          if (transcript) alternatives.push(transcript);
        }
        if (alternatives.length) {
          finalSent = true;
          clearSafetyTimer();
          handlers.onFinal(alternatives);
          try {
            recognition.stop();
          } catch {
            // Already stopped.
          }
          return;
        }
      } else if (result[0]?.transcript) {
        interim += result[0].transcript;
      }
    }
    if (interim.trim()) {
      lastInterim = interim.trim();
      handlers.onInterim?.(lastInterim);
    }
  };

  recognition.onerror = (event) => {
    if (event.error === 'aborted' && finalSent) return;
    errorSent = true;
    clearSafetyTimer();
    if (event.error === 'no-speech' && lastInterim) {
      finalSent = true;
      handlers.onFinal([lastInterim]);
      return;
    }
    handlers.onError(speakFailureMessage(event.error), event.error);
  };

  recognition.onend = () => {
    clearSafetyTimer();
    if (!finalSent && !errorSent) {
      if (lastInterim) {
        finalSent = true;
        handlers.onFinal([lastInterim]);
      } else {
        handlers.onError(speakFailureMessage('no-speech'), 'no-speech');
      }
    }
    handlers.onEnd?.();
  };

  try {
    recognition.start();
  } catch {
    handlers.onError('Speech recognition is already busy. Wait a moment, then try again.', 'start-failed');
    return null;
  }

  timer = window.setTimeout(() => {
    if (finalSent) return;
    try {
      recognition.stop();
    } catch {
      // Already stopped.
    }
  }, handlers.timeoutMs ?? 9000);

  return {
    stop: () => {
      try {
        recognition.stop();
      } catch {
        // Already stopped.
      }
    },
    abort: () => {
      finalSent = true;
      errorSent = true;
      clearSafetyTimer();
      try {
        recognition.abort();
      } catch {
        // Already stopped.
      }
    },
  };
}

export function recognitionErrorMessage(code: string): string {
  return speakFailureMessage(code);
}

// ---------------------------------------------------------------------------
// Scoring what the recogniser heard
// ---------------------------------------------------------------------------

export function stripToHan(text: string): string {
  return (text.match(/\p{Script=Han}/gu) ?? []).join('');
}

export interface SpeechCheck {
  ok: boolean;
  exact: boolean;
  heard: string;
  heardPinyin: string;
}

function compact(value: string): string {
  return value.replace(/\s+/g, '');
}

function similarity(a: string, b: string): number {
  if (!a || !b) return 0;
  const left = compact(a);
  const right = compact(b);
  if (left === right) return 1;
  const longer = Math.max(left.length, right.length);
  const shorter = Math.min(left.length, right.length);
  let same = 0;
  for (let i = 0; i < shorter; i += 1) same += left[i] === right[i] ? 1 : 0;
  return same / longer;
}

/**
 * Checks whether any recognised alternative matches the target.
 * Exact Hanzi is a perfect match; homophones with the same toneless syllables
 * (e.g. 小名 for 小明) are accepted because they are the same spoken Mandarin.
 * Tone is therefore not separately graded here — the Tone Gym trains perception.
 */
export async function checkSpeech(
  alternatives: string[],
  target: { hanzi: string; pinyin: string },
): Promise<SpeechCheck> {
  const { pinyin } = await import('pinyin-pro');
  const targetHan = stripToHan(target.hanzi);
  const targetSound = compact(tonelessPinyin(target.pinyin));

  const candidates = alternatives.map((raw) => raw.trim()).filter(Boolean);
  let best: SpeechCheck = { ok: false, exact: false, heard: '', heardPinyin: '' };
  let bestScore = -1;

  for (const raw of candidates) {
    const han = stripToHan(raw);
    let heardPinyin = '';
    if (han) {
      try {
        const reading = pinyin(han, { toneType: 'symbol', type: 'array', toneSandhi: false });
        heardPinyin = Array.isArray(reading) ? reading.join(' ') : String(reading);
      } catch {
        heardPinyin = '';
      }
    }

    const exact = han.length > 0 && han === targetHan;
    const sound = compact(tonelessPinyin(heardPinyin));
    const soundsRight = sound.length > 0 && sound === targetSound;

    if (exact || soundsRight) {
      return { ok: true, exact, heard: raw, heardPinyin };
    }

    const score = similarity(sound, targetSound);
    if (score > bestScore) {
      bestScore = score;
      best = { ok: false, exact: false, heard: raw, heardPinyin };
    }
  }

  return best;
}
