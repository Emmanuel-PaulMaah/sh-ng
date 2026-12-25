import { useCallback, useEffect, useRef, useState } from 'react';
import { isSpeechSynthesisSupported, speakMandarin } from '../lib/speech';
import { useToast } from './Toast';

/** Small wrapper for page-level audio buttons (tone ladder, sound map, tone gym). */
export function useMandarinPlayer() {
  const [playing, setPlaying] = useState(false);
  const mountedRef = useRef(true);
  const toast = useToast();

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (isSpeechSynthesisSupported()) window.speechSynthesis.cancel();
    };
  }, []);

  const play = useCallback(
    (text: string, rate?: number) => {
      setPlaying(true);
      speakMandarin(text, {
        rate,
        onStart: () => {
          if (mountedRef.current) setPlaying(true);
        },
        onEnd: () => {
          if (mountedRef.current) setPlaying(false);
        },
        onError: (message) => {
          if (mountedRef.current) setPlaying(false);
          toast(message);
        },
      });
    },
    [toast],
  );

  return { playing, play };
}
