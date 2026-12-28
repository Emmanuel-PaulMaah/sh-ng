/**
 * Optional AI layer for shēng.
 *
 * The learner may save a free Gemini and/or Groq API key in this browser.
 * Keys live only in localStorage on this device and are sent only to the
 * provider that owns them. When no key is saved, every AI feature is skipped
 * and the app keeps working as before.
 *
 * For a public launch, move these calls behind a small proxy so the key does
 * not sit in the browser. See docs/ai-teaching-plan.md.
 */

export type AiProvider = 'gemini' | 'groq';

export interface AiConfig {
  geminiKey: string;
  groqKey: string;
  /** Which provider to try first. The other provider is the fallback. */
  preferred: AiProvider;
  geminiModel: string;
  groqModel: string;
}

export const DEFAULT_GEMINI_MODEL = 'gemini-3.5-flash-lite';

/** Old Gemini models that Google has retired for new users. */
const RETIRED_GEMINI_MODELS = new Set(['gemini-2.5-flash', 'gemini-2.5-pro', 'gemini-2.0-flash']);

function normalizeGeminiModel(value: string): string {
  const model = value.trim().replace(/^models\//, '');
  if (!model || RETIRED_GEMINI_MODELS.has(model)) return DEFAULT_GEMINI_MODEL;
  return model;
}
export const DEFAULT_GROQ_MODEL = 'llama-3.3-70b-versatile';

const STORAGE_KEY = 'sheng-ai-v1';
const REQUEST_TIMEOUT_MS = 16000;

export class AiError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'AiError';
  }
}

export function defaultAiConfig(): AiConfig {
  return {
    geminiKey: '',
    groqKey: '',
    preferred: 'gemini',
    geminiModel: DEFAULT_GEMINI_MODEL,
    groqModel: DEFAULT_GROQ_MODEL,
  };
}

export function loadAiConfig(): AiConfig {
  if (typeof window === 'undefined') return defaultAiConfig();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultAiConfig();
    const parsed = JSON.parse(raw) as Partial<AiConfig>;
    return {
      geminiKey: typeof parsed.geminiKey === 'string' ? parsed.geminiKey.trim() : '',
      groqKey: typeof parsed.groqKey === 'string' ? parsed.groqKey.trim() : '',
      preferred: parsed.preferred === 'groq' ? 'groq' : 'gemini',
      geminiModel:
        typeof parsed.geminiModel === 'string' ? normalizeGeminiModel(parsed.geminiModel) : DEFAULT_GEMINI_MODEL,
      groqModel:
        typeof parsed.groqModel === 'string' && parsed.groqModel.trim()
          ? parsed.groqModel.trim()
          : DEFAULT_GROQ_MODEL,
    };
  } catch {
    return defaultAiConfig();
  }
}

export function saveAiConfig(config: AiConfig): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
  } catch {
    // Storage can be full or blocked; the current call still works.
  }
}

export function clearAiConfig(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Nothing to clear.
  }
}

function keyFor(config: AiConfig, provider: AiProvider): string {
  return provider === 'gemini' ? config.geminiKey : config.groqKey;
}

export function hasAiKey(config: AiConfig = loadAiConfig()): boolean {
  return Boolean(config.geminiKey || config.groqKey);
}

/** Providers that have a key, in the order they should be tried. */
export function providerOrder(config: AiConfig = loadAiConfig()): AiProvider[] {
  const all: AiProvider[] = config.preferred === 'groq' ? ['groq', 'gemini'] : ['gemini', 'groq'];
  return all.filter((provider) => Boolean(keyFor(config, provider)));
}

export interface AiJsonRequest {
  system: string;
  user: string;
  /** Return a cleaned value, or null when the shape is not usable. */
  validate: (value: unknown) => unknown | null;
}

function extractJsonText(text: string): string {
  const trimmed = text.trim();
  const fenced = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  const body = fenced ? fenced[1] : trimmed;
  const start = body.indexOf('{');
  const end = body.lastIndexOf('}');
  if (start >= 0 && end > start) return body.slice(start, end + 1);
  return body;
}

async function fetchJsonResponse(url: string, init: RequestInit): Promise<unknown> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const response = await fetch(url, { ...init, signal: controller.signal });
    const body = (await response.json().catch(() => null)) as unknown;
    if (!response.ok) {
      const message =
        body && typeof body === 'object'
          ? ((body as { error?: { message?: string } }).error?.message ?? '')
          : '';
      throw new AiError(`Provider error (${response.status})${message ? `: ${message}` : ''}`);
    }
    return body;
  } catch (error) {
    if ((error as { name?: string } | null)?.name === 'AbortError') {
      throw new AiError(`The provider took longer than ${Math.round(REQUEST_TIMEOUT_MS / 1000)} seconds to answer.`);
    }
    throw error;
  } finally {
    window.clearTimeout(timer);
  }
}

async function callGemini(config: AiConfig, request: AiJsonRequest): Promise<string> {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(config.geminiModel)}:generateContent`;
  const body = await fetchJsonResponse(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-goog-api-key': config.geminiKey,
    },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: request.system }] },
      contents: [{ role: 'user', parts: [{ text: request.user }] }],
      generationConfig: {
        temperature: 0.4,
        responseMimeType: 'application/json',
      },
    }),
  });

  const text = (body as { candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }> })
    ?.candidates?.[0]?.content?.parts?.map((part) => part.text ?? '')
    .join('');
  if (!text) throw new AiError('Gemini returned an empty answer.');
  return text;
}

async function callGroq(config: AiConfig, request: AiJsonRequest): Promise<string> {
  const body = await fetchJsonResponse('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${config.groqKey}`,
    },
    body: JSON.stringify({
      model: config.groqModel,
      temperature: 0.4,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: request.system },
        { role: 'user', content: request.user },
      ],
    }),
  });

  const text = (body as { choices?: Array<{ message?: { content?: string } }> })?.choices?.[0]?.message?.content;
  if (!text) throw new AiError('Groq returned an empty answer.');
  return text;
}

async function callProvider(provider: AiProvider, config: AiConfig, request: AiJsonRequest): Promise<string> {
  return provider === 'gemini' ? callGemini(config, request) : callGroq(config, request);
}

function parseAndValidate<T>(text: string, request: AiJsonRequest): T | null {
  try {
    const parsed = JSON.parse(extractJsonText(text)) as unknown;
    return (request.validate(parsed) as T | null) ?? null;
  } catch {
    return null;
  }
}

/**
 * Asks the first available provider for a JSON answer. If that provider fails
 * or returns an unusable answer, the next provider with a key is tried.
 */
export async function askAiJson<T>(request: AiJsonRequest): Promise<T> {
  const config = loadAiConfig();
  const providers = providerOrder(config);
  if (!providers.length) throw new AiError('No AI key is saved in this browser.');

  let lastError: unknown = null;
  for (const provider of providers) {
    try {
      const text = await callProvider(provider, config, request);
      const value = parseAndValidate<T>(text, request);
      if (value !== null) return value;
      lastError = new AiError('The answer did not match the expected shape.');
    } catch (error) {
      lastError = error;
    }
  }

  if (lastError instanceof AiError) throw lastError;
  throw new AiError('Could not reach the AI provider. Check your connection and key, then try again.');
}

export interface AiAudioRequest extends AiJsonRequest {
  /** Raw audio bytes as base64 (no data: prefix). */
  base64: string;
  mimeType: string;
}

/**
 * Sends one audio clip plus a text instruction to Gemini and expects JSON.
 * Audio understanding needs Gemini; Groq is not used for this call.
 */
export async function askGeminiJsonWithAudio<T>(request: AiAudioRequest): Promise<T> {
  const config = loadAiConfig();
  if (!config.geminiKey) {
    throw new AiError('An audio tone check needs a Gemini key. Add one in More → Settings.');
  }

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(config.geminiModel)}:generateContent`;
  const body = await fetchJsonResponse(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-goog-api-key': config.geminiKey,
    },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: request.system }] },
      contents: [
        {
          role: 'user',
          parts: [
            { text: request.user },
            { inline_data: { mime_type: request.mimeType, data: request.base64 } },
          ],
        },
      ],
      generationConfig: {
        temperature: 0.2,
        responseMimeType: 'application/json',
      },
    }),
  });

  const text = (body as { candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }> })
    ?.candidates?.[0]?.content?.parts?.map((part) => part.text ?? '')
    .join('');
  if (!text) throw new AiError('Gemini returned an empty answer.');

  const value = parseAndValidate<T>(text, request);
  if (value === null) throw new AiError('Gemini’s answer did not match the expected shape.');
  return value;
}

export interface AiTestResult {
  ok: boolean;
  message: string;
}

/** Sends one tiny request to check that the saved key and model work. */
export async function testAi(): Promise<AiTestResult> {
  const config = loadAiConfig();
  const providers = providerOrder(config);
  if (!providers.length) {
    return { ok: false, message: 'Add a Gemini or Groq key first, then save it.' };
  }

  const errors: string[] = [];
  const request: AiJsonRequest = {
    system: 'Reply with JSON only.',
    user: 'Return {"ok": true}.',
    validate: (value) => {
      const ok = (value as { ok?: unknown } | null)?.ok;
      return ok === true ? { ok: true } : null;
    },
  };
  for (const provider of providers) {
    try {
      const text = await callProvider(provider, config, request);
      if (parseAndValidate(text, request)) {
        return { ok: true, message: `${provider === 'gemini' ? 'Gemini' : 'Groq'} answered correctly.` };
      }
      errors.push(`${provider === 'gemini' ? 'Gemini' : 'Groq'} returned an unusable answer.`);
    } catch (error) {
      errors.push(error instanceof Error ? error.message : 'Unknown error');
    }
  }
  return { ok: false, message: errors[0] ?? 'The provider did not answer.' };
}
