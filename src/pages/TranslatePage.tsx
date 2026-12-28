import { useEffect, useRef, useState, type FormEvent } from 'react';
import { AlertCircle, Check, Copy, Languages, Loader2, RefreshCw, Trash2, X } from 'lucide-react';
import { PinyinText } from '../components/PinyinText';
import { Seal } from '../components/Seal';
import { SpeakButton } from '../components/SpeakerButton';
import { TranslateSay } from '../components/TranslateSay';
import { useToast } from '../components/Toast';
import {
  MAX_TRANSLATION_LENGTH,
  TranslationError,
  clearSavedTranslations,
  getSavedTranslations,
  saveTranslation,
  translateEnglish,
  type Translation,
  type TranslationSource,
} from '../lib/translate';

const EXAMPLES = [
  'Where is the train station?',
  'I would like a cup of tea.',
  'How much is this?',
  'Please speak slowly.',
];

const SOURCE_LABEL: Record<TranslationSource, string> = {
  phrasebook: 'Phrasebook · offline',
  google: 'Google Translate',
  ai: 'AI tutor',
  original: 'Already in Chinese',
};

const SOURCE_PILL: Record<TranslationSource, string> = {
  phrasebook: 'pill--jade',
  google: 'pill--jade',
  ai: 'pill--cobalt',
  original: 'pill--jade',
};

type Status = 'idle' | 'loading' | 'done' | 'error';

export function TranslatePage() {
  const toast = useToast();
  const [input, setInput] = useState('');
  const [status, setStatus] = useState<Status>('idle');
  const [result, setResult] = useState<Translation | null>(null);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState<Translation[]>(() => getSavedTranslations());
  const [copied, setCopied] = useState(false);
  const requestRef = useRef(0);
  const copyTimerRef = useRef(0);

  useEffect(
    () => () => {
      requestRef.current += 1;
      window.clearTimeout(copyTimerRef.current);
    },
    [],
  );

  const runTranslation = async (raw: string) => {
    const sentence = raw.replace(/\s+/g, ' ').trim();
    if (!sentence) return;

    const request = requestRef.current + 1;
    requestRef.current = request;
    setStatus('loading');
    setError('');
    setCopied(false);

    try {
      const translation = await translateEnglish(sentence);
      if (requestRef.current !== request) return;
      saveTranslation(translation);
      setResult(translation);
      setSaved(getSavedTranslations());
      setStatus('done');
    } catch (caught) {
      if (requestRef.current !== request) return;
      setError(
        caught instanceof TranslationError
          ? caught.message
          : 'Something went wrong while translating. Check your connection and try again.',
      );
      setStatus('error');
    }
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void runTranslation(input);
  };

  const handleInput = (value: string) => {
    setInput(value);
    if (status === 'error') {
      setStatus(result ? 'done' : 'idle');
      setError('');
    }
  };

  const tryExample = (example: string) => {
    setInput(example);
    void runTranslation(example);
  };

  const reset = () => {
    requestRef.current += 1;
    setInput('');
    setResult(null);
    setError('');
    setStatus('idle');
    setCopied(false);
  };

  const handleCopy = async () => {
    if (!result) return;
    try {
      if (!navigator.clipboard?.writeText) throw new Error('Clipboard unavailable');
      await navigator.clipboard.writeText(result.hanzi);
      setCopied(true);
      window.clearTimeout(copyTimerRef.current);
      copyTimerRef.current = window.setTimeout(() => setCopied(false), 1800);
      toast('Chinese characters copied.');
    } catch {
      toast('Couldn’t copy automatically. Select the Chinese text and copy it.');
    }
  };

  const clearRecent = () => {
    clearSavedTranslations();
    setSaved([]);
    toast('Recent translations cleared.');
  };

  return (
    <div className="page page--translate">
      <header className="page-head">
        <h1 className="page-title">Say it in Mandarin</h1>
        <p className="page-lede">
          Type an English sentence and see it in Chinese characters and pinyin. Press play to hear it, then press Say
          it to repeat the phrase and get a pronunciation score.
        </p>
      </header>

      <form className="translate-composer card" onSubmit={handleSubmit}>
        <label className="translate-composer__label" htmlFor="translate-input">
          English sentence
        </label>
        <textarea
          id="translate-input"
          className="translate-composer__input"
          placeholder="Type an English sentence, for example: Where is the train station?"
          value={input}
          onChange={(event) => handleInput(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) {
              event.preventDefault();
              event.currentTarget.form?.requestSubmit();
            }
          }}
          rows={3}
          maxLength={MAX_TRANSLATION_LENGTH}
          spellCheck
          autoComplete="off"
        />
        <div className="translate-composer__row">
          <span className="translate-composer__hint">
            {input.length} / {MAX_TRANSLATION_LENGTH} · Ctrl + Enter to translate
          </span>
          <div className="translate-composer__actions">
            {input ? (
              <button type="button" className="text-btn text-btn--quiet" onClick={reset}>
                <X size={15} aria-hidden="true" />
                Clear
              </button>
            ) : null}
            <button type="submit" className="btn btn--primary" disabled={!input.trim() || status === 'loading'}>
              {status === 'loading' ? (
                <Loader2 size={17} className="spin" aria-hidden="true" />
              ) : (
                <Languages size={17} aria-hidden="true" />
              )}
              {status === 'loading' ? 'Translating…' : 'Translate'}
            </button>
          </div>
        </div>
      </form>

      <div className="translate-examples" role="group" aria-label="Try an example sentence">
        <span className="translate-examples__label">Try:</span>
        {EXAMPLES.map((example) => (
          <button
            key={example}
            type="button"
            className="translate-example"
            onClick={() => tryExample(example)}
            disabled={status === 'loading'}
          >
            {example}
          </button>
        ))}
      </div>

      <section className="translate-stage" aria-live="polite" aria-busy={status === 'loading'}>
        {status === 'loading' ? (
          <div className="translate-result translate-loading card" role="status">
            <Loader2 size={24} className="spin" aria-hidden="true" />
            <div>
              <p className="translate-loading__title">Finding the words…</p>
                              <p className="translate-loading__body">Checking the phrasebook, then your AI tutor if a key is saved.</p>
            </div>
          </div>
        ) : null}

        {status === 'error' ? (
          <div className="translate-result translate-error card" role="alert">
            <span className="translate-error__icon" aria-hidden="true">
              <AlertCircle size={22} />
            </span>
            <div className="translate-error__body">
              <p className="translate-error__title">That didn’t come through.</p>
              <p className="translate-error__message">{error}</p>
              <button type="button" className="btn btn--secondary" onClick={() => void runTranslation(input)}>
                <RefreshCw size={16} aria-hidden="true" />
                Try again
              </button>
            </div>
          </div>
        ) : null}

        {status === 'done' && result ? (
          <TranslationCard
            key={`${result.hanzi}|${result.english}`}
            result={result}
            copied={copied}
            onCopy={() => void handleCopy()}
          />
        ) : null}

        {status === 'idle' ? (
          <div className="translate-idle card">
            <Seal char="译" tone="outline" size={56} />
            <div>
              <p className="translate-idle__title">Your sentence will land here.</p>
              <p className="translate-idle__body">
                Type above and press Translate. You’ll get Chinese characters, tone-coloured pinyin, and a Mandarin
                voice — with a slower replay if you want to shadow it.
              </p>
            </div>
          </div>
        ) : null}
      </section>

      {saved.length > 0 ? (
        <section className="translate-recent" aria-labelledby="translate-recent-title">
          <div className="translate-recent__head">
            <h2 id="translate-recent-title" className="translate-recent__title">
              Recent
            </h2>
            <button type="button" className="text-btn text-btn--quiet" onClick={clearRecent}>
              <Trash2 size={14} aria-hidden="true" />
              Clear recent
            </button>
          </div>
          <ul className="translate-recent__list">
            {saved.slice(0, 5).map((entry, index) => (
              <li key={`${entry.english}-${index}`}>
                <button
                  type="button"
                  className="translate-recent__item"
                  onClick={() => {
                    setInput(entry.english);
                    void runTranslation(entry.english);
                  }}
                >
                  <span className="translate-recent__en">{entry.english}</span>
                  <span className="translate-recent__zh hanzi" lang="zh-Hans">
                    {entry.hanzi}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <p className="translate-footnote">
        Course sentences and everyday basics come from a built-in phrasebook and work offline. Other sentences are sent
        to your saved AI key when one exists, or to Google Translate otherwise − check anything important with a native
        speaker.
      </p>
    </div>
  );
}

function TranslationCard({
  result,
  copied,
  onCopy,
}: {
  result: Translation;
  copied: boolean;
  onCopy: () => void;
}) {
  const length = result.hanzi.length;
  const sizeClass = length > 34 ? 'is-long' : length > 16 ? 'is-mid' : '';

  return (
    <article className="translate-result translate-result--done card">
      <header className="translate-result__head">
        <p className="eyebrow">In Mandarin</p>
        <span className={`pill ${SOURCE_PILL[result.source]}`}>{SOURCE_LABEL[result.source]}</span>
      </header>

      <p className="translate-result__source">
        <span className="translate-result__source-label">You typed</span>
        <span className="translate-result__source-text">{result.english}</span>
      </p>

      <p className={`hanzi translate-result__hanzi ${sizeClass}`.trim()} lang="zh-Hans">
        {result.hanzi}
      </p>

      <PinyinText pinyin={result.pinyin} className="translate-result__pinyin" />

      {result.words?.length ? (
        <div className="translate-words">
          <p className="translate-words__label">Word by word</p>
          <ul className="translate-words__list">
            {result.words.map((word, index) => (
              <li key={`${word.hanzi}-${index}`} className="translate-word">
                <span className="translate-word__hanzi hanzi" lang="zh-Hans">
                  {word.hanzi}
                </span>
                <PinyinText pinyin={word.pinyin} className="translate-word__pinyin" />
                <span className="translate-word__en">{word.english}</span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {result.tip ? <p className="translate-tip">{result.tip}</p> : null}

      <div className="translate-result__actions">
        <SpeakButton
          text={result.hanzi}
          label="Hear it"
          size="md"
          variant="solid"
          className="translate-result__play"
        />
        <SpeakButton
          text={result.hanzi}
          label="Play slowly"
          size="md"
          variant="ghost"
          rate={0.55}
          className="translate-result__play"
        />
        <button type="button" className="translate-copy-btn" onClick={onCopy}>
          {copied ? <Check size={17} aria-hidden="true" /> : <Copy size={17} aria-hidden="true" />}
          {copied ? 'Copied' : 'Copy characters'}
        </button>
      </div>

      <TranslateSay target={{ hanzi: result.hanzi, pinyin: result.pinyin }} />
    </article>
  );
}
