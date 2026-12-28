import { motion, type HTMLMotionProps } from 'framer-motion';
import type { ReactNode } from 'react';
import { cx } from '../../lib/utils';
import { playSound, unlockAudio } from '../../lib/sound';

type Variant = 'primary' | 'lime' | 'outline' | 'ghost' | 'soft' | 'violet' | 'danger' | 'white';
type Size = 'sm' | 'md' | 'lg' | 'icon';

const VARIANTS: Record<Variant, string> = {
  primary: 'bg-ink text-white hover:bg-ink-800 shadow-soft',
  lime: 'bg-lime text-ink hover:bg-[#d6f78a] shadow-lime',
  outline: 'border border-ink/12 bg-white text-ink hover:border-ink/25 hover:bg-cream',
  ghost: 'bg-transparent text-ink hover:bg-ink/[0.05]',
  soft: 'bg-ink/[0.05] text-ink hover:bg-ink/[0.09]',
  violet: 'bg-violet text-white hover:bg-[#5b4bd8] shadow-soft',
  danger: 'bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100',
  white: 'bg-white text-ink hover:bg-white/90 shadow-soft',
};

const SIZES: Record<Size, string> = {
  sm: 'h-9 px-3.5 text-xs gap-1.5 rounded-xl',
  md: 'h-11 px-5 text-sm gap-2 rounded-2xl',
  lg: 'h-13 px-6 text-[15px] gap-2.5 rounded-2xl',
  icon: 'h-10 w-10 rounded-full',
};

export interface ButtonProps extends Omit<HTMLMotionProps<'button'>, 'children'> {
  variant?: Variant;
  size?: Size;
  icon?: ReactNode;
  iconRight?: ReactNode;
  full?: boolean;
  children?: ReactNode;
}

export function Button({
  variant = 'primary',
  size = 'md',
  icon,
  iconRight,
  full,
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
