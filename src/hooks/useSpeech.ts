import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useProgress } from '../store/ProgressContext';
import {
  getBrowserVoices,
  isSpeechSupported,
  resolveVoice,
  speak as speakText,
  stopSpeaking,
} from '../lib/speech';

/** Голоса Web Speech API: браузер отдаёт их асинхронно, поэтому слушаем voiceschanged. */
export function useSpeech() {
  const { state } = useProgress();
  const { settings } = state;
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [speaking, setSpeaking] = useState(false);
  const supported = isSpeechSupported();
  const settingsRef = useRef(settings);

  useEffect(() => {
    settingsRef.current = settings;
  }, [settings]);

  useEffect(() => {
    if (!supported) return undefined;
    const update = () => setVoices(getBrowserVoices());
    update();
    const synth = window.speechSynthesis;
    synth.addEventListener?.('voiceschanged', update);
    const timers = [150, 400, 900, 1800].map((delay) => window.setTimeout(update, delay));
    return () => {
      synth.removeEventListener?.('voiceschanged', update);
      timers.forEach((t) => window.clearTimeout(t));
    };
  }, [supported]);

  const activeVoice = useMemo(() => resolveVoice(settings, voices), [settings, voices]);

  const speak = useCallback(
    (text: string, opts?: { rate?: number; onEnd?: () => void }) => {
      if (!text.trim()) return false;
      const ok = speakText(text, {
        settings: settingsRef.current,
        voices: getBrowserVoices().length ? getBrowserVoices() : voices,
        rate: opts?.rate,
        onStart: () => setSpeaking(true),
        onEnd: () => {
          setSpeaking(false);
          opts?.onEnd?.();
        },
        onError: () => setSpeaking(false),
      });
      return ok;
    },
    [voices],
  );

  const stop = useCallback(() => {
    stopSpeaking();
    setSpeaking(false);
  }, []);

  return { voices, speak, stop, speaking, activeVoice, supported };
}
