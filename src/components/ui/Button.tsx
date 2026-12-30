import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { cx } from '../../lib/utils';
import { playSound, unlockAudio } from '../../lib/sound';

type Variant = 'primary' | 'lime' | 'outline' | 'ghost' | 'soft' | 'violet' | 'danger' | 'white';
type Size = 'sm' | 'md' | 'lg' | 'xl' | 'icon';

const VARIANTS: Record<Variant, string> = {
  /* Основная кнопка: мягкая контрастная плашка, адаптируется к теме через токен ink. */
  primary:
    'border border-ink/20 bg-ink/[0.10] text-ink hover:border-ink/40 hover:bg-ink/[0.16]',
  /* Главный акцент: тёплый песок с тёмным текстом. */
  lime: 'border border-accent/60 bg-accent text-night shadow-accent hover:border-accent/90 hover:bg-accent/90',
  outline:
    'border border-ink/[0.16] bg-ink/[0.04] text-ink hover:border-ink/[0.32] hover:bg-ink/[0.09]',
  ghost: 'bg-transparent text-ink hover:bg-ink/[0.07]',
  soft: 'border border-ink/10 bg-ink/[0.05] text-ink hover:border-ink/20 hover:bg-ink/[0.10]',
  violet: 'border border-accent/30 bg-accent/15 text-accent hover:border-accent/50 hover:bg-accent/25',
  danger: 'border border-ember/30 bg-ember/10 text-ember hover:border-ember/50 hover:bg-ember/20',
  white:
    'border border-ink/20 bg-ink/[0.10] text-ink hover:border-ink/40 hover:bg-ink/[0.16]',
};

const SIZES: Record<Size, string> = {
  sm: 'h-9 px-3.5 text-xs gap-1.5 rounded-xl',
  md: 'h-11 px-5 text-sm gap-2 rounded-2xl',
  lg: 'h-12 px-6 text-[15px] gap-2.5 rounded-2xl',
  xl: 'h-14 px-7 text-[16px] gap-3 rounded-2xl',
  icon: 'h-10 w-10 rounded-full',
};

/** Тонкая лаймовая обводка с отступом — для главных действий. */
const ACCENT = 'ring-1 ring-accent/70 ring-offset-2 ring-offset-paper';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  icon?: ReactNode;
  iconRight?: ReactNode;
  full?: boolean;
  /** Тонкая обводка акцентного цвета вокруг кнопки. */
  accent?: boolean;
  children?: ReactNode;
}

export function Button({
  variant = 'primary',
  size = 'md',
  icon,
  iconRight,
  full,
  accent,
  className,
  children,
  onClick,
  disabled,
  type = 'button',
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled}
      onClick={(event) => {
        unlockAudio();
        if (!disabled) playSound('click');
        onClick?.(event);
      }}
      className={cx(
        'inline-flex select-none items-center justify-center whitespace-nowrap font-bold transition-colors duration-150 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-45',
        VARIANTS[variant],
        SIZES[size],
        accent && ACCENT,
        full && 'w-full',
        className,
      )}
      {...rest}
    >
      {icon}
      {children}
      {iconRight}
    </button>
  );
}
