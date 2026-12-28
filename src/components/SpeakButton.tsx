import { Volume2 } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { useSpeech } from '../hooks/useSpeech';
import { cx } from '../lib/utils';

const SIZES = {
  sm: 'h-8 w-8',
  md: 'h-10 w-10',
  lg: 'h-11 w-11',
};

const ICON = {
  sm: 15,
  md: 18,
  lg: 19,
};

const VARIANTS = {
  soft: 'bg-white/[0.06] text-ink hover:bg-white/[0.12]',
  glass: 'border border-white/20 bg-white/[0.12] text-white backdrop-blur-md hover:border-white/40 hover:bg-white/[0.20]',
  dark: 'border border-accent/60 bg-accent text-night hover:border-accent/90 hover:bg-accent/90',
  outline: 'border border-white/[0.14] bg-white/[0.04] text-ink hover:border-white/30',
};

export function SpeakButton({
  text,
  size = 'md',
  variant = 'soft',
  label,
  rate,
  className,
  autoPlay = false,
  onAutoPlayed,
}: {
  text: string;
  size?: keyof typeof SIZES;
  variant?: keyof typeof VARIANTS;
  label?: string;
  rate?: number;
  className?: string;
  /** Один раз озвучить текст при появлении флага (например, при перевороте карточки). */
  autoPlay?: boolean;
  onAutoPlayed?: () => void;
}) {
  const { speak, speaking, supported } = useSpeech();
  const speakRef = useRef(speak);
  const cbRef = useRef(onAutoPlayed);
  speakRef.current = speak;
  cbRef.current = onAutoPlayed;

  useEffect(() => {
    if (!autoPlay) return;
    if (supported) speakRef.current(text);
    cbRef.current?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoPlay, supported]);

  return (
    <button
      type="button"
      disabled={!supported}
      aria-label={label ?? `Прослушать: ${text}`}
      title={supported ? (label ?? 'Прослушать') : 'Синтез речи не поддерживается этим браузером'}
      onClick={(event) => {
        event.stopPropagation();
        event.preventDefault();
        speak(text, { rate });
      }}
      className={cx(
        'inline-flex shrink-0 items-center justify-center gap-2 rounded-full font-bold transition-colors disabled:cursor-not-allowed disabled:opacity-40',
        label ? 'h-10 px-4 text-[13px]' : SIZES[size],
        VARIANTS[variant],
        speaking && 'ring-4 ring-accent/60',
        className,
      )}
    >
      <Volume2 size={ICON[size]} className={speaking ? 'animate-pulse-soft' : undefined} />
      {label && <span>{label}</span>}
    </button>
  );
}
