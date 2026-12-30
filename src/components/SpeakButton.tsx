import { Volume2 } from 'lucide-react';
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
  soft: 'bg-ink/[0.06] text-ink hover:bg-ink/[0.12]',
  glass: 'border border-ink/20 bg-ink/[0.10] text-ink hover:border-ink/40 hover:bg-ink/[0.16]',
  dark: 'border border-accent/60 bg-accent text-night hover:border-accent/90 hover:bg-accent/90',
  outline: 'border border-ink/[0.14] bg-ink/[0.04] text-ink hover:border-ink/30',
};

/**
 * Кнопка озвучки. Запускает речь только по явному клику —
 * никакого автовоспроизведения при открытии или перевороте карточки.
 */
export function SpeakButton({
  text,
  size = 'md',
  variant = 'soft',
  label,
  rate,
  className,
}: {
  text: string;
  size?: keyof typeof SIZES;
  variant?: keyof typeof VARIANTS;
  label?: string;
  rate?: number;
  className?: string;
}) {
  const { speak, speaking, supported } = useSpeech();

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
      <Volume2 size={ICON[size]} className={speaking ? 'text-accent' : undefined} />
      {label && <span>{label}</span>}
    </button>
  );
}
