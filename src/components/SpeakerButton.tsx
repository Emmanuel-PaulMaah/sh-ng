import { useCallback, useEffect, useRef, useState } from 'react';
import { AudioLines, Volume2 } from 'lucide-react';
import { speakMandarin } from '../lib/speech';
import { useToast } from './Toast';

type SpeakVariant = 'solid' | 'soft' | 'text' | 'ghost';
type SpeakSize = 'sm' | 'md' | 'xl';

interface SpeakButtonProps {
  text: string;
  label?: string;
  size?: SpeakSize;
  variant?: SpeakVariant;
  className?: string;
  ariaLabel?: string;
  /** Speaking rate override, e.g. a slower 0.55 for close listening. */
  rate?: number;
  /** Optional extra handler when speech fails, e.g. to offer the fallback recorder. */
  onError?: () => void;
}

export function SpeakButton({
  text,
  label,
  size = 'sm',
  variant = 'soft',
  className = '',
  ariaLabel,
  rate,
  onError,
}: SpeakButtonProps) {
  const [speaking, setSpeaking] = useState(false);
  const mountedRef = useRef(true);
  const toast = useToast();

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const handleClick = useCallback(() => {
    setSpeaking(true);
    speakMandarin(text, {
      ...(rate !== undefined ? { rate } : {}),
      onStart: () => {
        if (mountedRef.current) setSpeaking(true);
      },
      onEnd: () => {
        if (mountedRef.current) setSpeaking(false);
      },
      onError: (message) => {
        if (mountedRef.current) setSpeaking(false);
        toast(message);
        onError?.();
      },
    });
  }, [text, rate, toast, onError]);

  const iconSize = size === 'xl' ? 32 : size === 'md' ? 20 : 18;
  const icon = speaking ? (
    <AudioLines size={iconSize} aria-hidden="true" />
  ) : (
    <Volume2 size={iconSize} aria-hidden="true" />
  );

  return (
    <button
      type="button"
      className={`speak-btn speak-btn--${size} speak-btn--${variant} ${speaking ? 'is-speaking' : ''} ${className}`.trim()}
      onClick={handleClick}
      aria-label={ariaLabel ?? (label ? undefined : `Hear ${text}`)}
    >
      {icon}
      {label ? <span>{speaking ? 'Playing…' : label}</span> : null}
    </button>
  );
}
