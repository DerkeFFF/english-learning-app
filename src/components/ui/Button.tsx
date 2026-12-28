import { motion, type HTMLMotionProps } from 'framer-motion';
import type { ReactNode } from 'react';
import { cx } from '../../lib/utils';
import { playSound, unlockAudio } from '../../lib/sound';

type Variant = 'primary' | 'lime' | 'outline' | 'ghost' | 'soft' | 'violet' | 'danger' | 'white';
type Size = 'sm' | 'md' | 'lg' | 'xl' | 'icon';

const VARIANTS: Record<Variant, string> = {
  /* Основная кнопка: светлое стекло с белым текстом. */
  primary:
    'border border-white/25 bg-white/[0.12] text-white backdrop-blur-md hover:border-white/45 hover:bg-white/[0.20] hover:shadow-[0_0_26px_rgba(255,255,255,0.12)]',
  /* Главный акцент: тёплый песок с тёмным текстом. */
  lime: 'border border-accent/60 bg-accent text-night shadow-accent hover:border-accent/90 hover:bg-accent/90 hover:shadow-[0_0_28px_rgb(var(--accent)/0.28)]',
  outline:
    'border border-white/[0.14] bg-white/[0.04] text-ink backdrop-blur-md hover:border-white/30 hover:bg-white/[0.10]',
  ghost: 'bg-transparent text-ink hover:bg-white/[0.08]',
  soft: 'border border-white/10 bg-white/[0.06] text-ink hover:border-white/20 hover:bg-white/[0.12]',
  violet: 'border border-accent/30 bg-accent/15 text-accent hover:border-accent/50 hover:bg-accent/25',
  danger: 'border border-ember/30 bg-ember/10 text-ember hover:border-ember/50 hover:bg-ember/20',
  white:
    'border border-white/25 bg-white/[0.12] text-white backdrop-blur-md hover:border-white/45 hover:bg-white/[0.20] hover:shadow-[0_0_26px_rgba(255,255,255,0.12)]',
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

export interface ButtonProps extends Omit<HTMLMotionProps<'button'>, 'children'> {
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
    <motion.button
      type={type}
      disabled={disabled}
      whileHover={disabled ? undefined : { scale: 1.025 }}
      whileTap={disabled ? undefined : { scale: 0.97 }}
      transition={{ type: 'spring', stiffness: 420, damping: 26 }}
      onClick={(event) => {
        unlockAudio();
        if (!disabled) playSound('click');
        onClick?.(event);
      }}
      className={cx(
        'inline-flex select-none items-center justify-center whitespace-nowrap font-bold transition-colors duration-200 disabled:cursor-not-allowed disabled:opacity-45',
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
    </motion.button>
  );
}
