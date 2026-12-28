import { useState } from 'react';
import { CheckCircle2, CircleAlert, KeyRound, LoaderCircle, Trash2 } from 'lucide-react';
import {
  clearAiConfig,
  loadAiConfig,
  saveAiConfig,
  testAi,
  type AiProvider,
} from '../lib/ai';
import { useToast } from './Toast';

function maskKey(key: string): string {
  if (!key) return '';
  const tail = key.slice(-4);
  return `••••${tail}`;
}

/**
 * Lets the learner save a free Gemini and/or Groq key in this browser.
 * Keys stay on this device and are sent only to their own provider.
 */
export function AiSettings() {
  const toast = useToast();
  const [saved, setSaved] = useState(() => loadAiConfig());
  const [geminiInput, setGeminiInput] = useState('');
  const [groqInput, setGroqInput] = useState('');
  const [preferred, setPreferred] = useState<AiProvider>(() => loadAiConfig().preferred);
  const [status, setStatus] = useState<{ kind: 'idle' | 'ok' | 'error'; message: string }>({ kind: 'idle', message: '' });
  const [busy, setBusy] = useState(false);

  const commit = () => {
    const next = {
      ...saved,
      preferred,
      geminiKey: geminiInput.trim() || saved.geminiKey,
      groqKey: groqInput.trim() || saved.groqKey,
    };
    saveAiConfig(next);
    setSaved(next);
    setGeminiInput('');
    setGroqInput('');
    return next;
  };

  const handleSave = () => {
    const next = commit();
    if (!next.geminiKey && !next.groqKey) {
      setStatus({ kind: 'error', message: 'Add at least one key before saving.' });
      return;
    }
    setStatus({ kind: 'ok', message: 'Keys saved in this browser.' });
    toast('AI keys saved in this browser.');
  };

  const handleTest = async () => {
    commit();
    setBusy(true);
    setStatus({ kind: 'idle', message: 'Testing the saved key…' });
    const result = await testAi();
    setBusy(false);
    setStatus({ kind: result.ok ? 'ok' : 'error', message: result.message });
  };

  const handleClear = () => {
    clearAiConfig();
    const reset = loadAiConfig();
    setSaved(reset);
    setPreferred('gemini');
    setGeminiInput('');
    setGroqInput('');
    setStatus({ kind: 'idle', message: '' });
    toast('AI keys removed from this browser.');
  };

  const hasAnyKey = Boolean(saved.geminiKey || saved.groqKey);

  return (
    <div className="ai-settings">
      <div className="ai-settings__row">
        <label className="ai-settings__label" htmlFor="ai-gemini-key">
          Gemini API key {saved.geminiKey ? <span className="ai-settings__saved">Saved {maskKey(saved.geminiKey)}</span> : null}
        </label>
        <input
          id="ai-gemini-key"
          className="ai-settings__input"
          type="password"
          value={geminiInput}
          onChange={(event) => setGeminiInput(event.target.value)}
          placeholder={saved.geminiKey ? 'Leave blank to keep the saved key' : 'Paste a key from aistudio.google.com/apikey'}
          autoComplete="off"
          spellCheck={false}
        />
      </div>

      <div className="ai-settings__row">
        <label className="ai-settings__label" htmlFor="ai-groq-key">
          Groq API key {saved.groqKey ? <span className="ai-settings__saved">Saved {maskKey(saved.groqKey)}</span> : null}
        </label>
        <input
          id="ai-groq-key"
          className="ai-settings__input"
          type="password"
          value={groqInput}
          onChange={(event) => setGroqInput(event.target.value)}
          placeholder={saved.groqKey ? 'Leave blank to keep the saved key' : 'Paste a key from console.groq.com/keys'}
          autoComplete="off"
          spellCheck={false}
        />
      </div>

      <div className="ai-settings__row ai-settings__row--inline">
        <label className="ai-settings__label" htmlFor="ai-preferred">
          Try first
        </label>
        <select
          id="ai-preferred"
          className="ai-settings__input ai-settings__select"
          value={preferred}
          onChange={(event) => setPreferred(event.target.value === 'groq' ? 'groq' : 'gemini')}
        >
          <option value="gemini">Gemini (then Groq if it fails)</option>
          <option value="groq">Groq (then Gemini if it fails)</option>
        </select>
      </div>

      <div className="ai-settings__actions">
        <button type="button" className="btn btn--secondary" onClick={handleSave} disabled={busy}>
          <KeyRound size={16} aria-hidden="true" />
          Save keys
        </button>
        <button type="button" className="btn btn--secondary" onClick={() => void handleTest()} disabled={busy}>
          {busy ? <LoaderCircle size={16} className="spin" aria-hidden="true" /> : null}
          {busy ? 'Testing…' : 'Test connection'}
        </button>
        {hasAnyKey ? (
          <button type="button" className="text-btn text-btn--quiet" onClick={handleClear} disabled={busy}>
            <Trash2 size={14} aria-hidden="true" />
            Remove keys
          </button>
        ) : null}
      </div>

      {status.message ? (
        <p
          className={`ai-settings__status ${status.kind === 'ok' ? 'is-ok' : status.kind === 'error' ? 'is-error' : ''}`.trim()}
          role={status.kind === 'error' ? 'alert' : 'status'}
        >
          {status.kind === 'ok' ? <CheckCircle2 size={15} aria-hidden="true" /> : null}
          {status.kind === 'error' ? <CircleAlert size={15} aria-hidden="true" /> : null}
          {status.message}
        </p>
      ) : null}

      <p className="settings-block__note">
        Keys are kept in this browser only and are sent only to the provider that owns them. With a key, new
        translations use the AI tutor for natural spoken Mandarin, a word-by-word breakdown, and a short tip. Without
        one, the translator uses Google Translate, as before. Free keys:{' '}
        <a href="https://aistudio.google.com/apikey" target="_blank" rel="noreferrer">
          Google AI Studio
        </a>{' '}
        and{' '}
        <a href="https://console.groq.com/keys" target="_blank" rel="noreferrer">
          Groq console
        </a>
        .
      </p>
    </div>
  );
}
