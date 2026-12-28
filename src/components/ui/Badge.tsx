import type { ReactNode } from 'react';
import { cx } from '../../lib/utils';

export type BadgeTone = 'lime' | 'violet' | 'coral' | 'sky' | 'mint' | 'sun' | 'neutral' | 'danger' | 'dark' | 'outline';

const TONES: Record<BadgeTone, string> = {
  lime: 'bg-lime/35 text-ink',
  violet: 'bg-violet/12 text-violet',
  coral: 'bg-coral/14 text-[#c94d30] dark:text-[#C7D2E6]',
  sky: 'bg-sky/12 text-[#1a76cf] dark:text-[#C9D2E0]',
  mint: 'bg-mint/14 text-[#15805a] dark:text-[#A9C9DE]',
  sun: 'bg-sun/30 text-[#7a5600] dark:text-[#D5DEEE]',
  neutral: 'bg-ink/[0.06] text-ink/65',
  danger: 'bg-rose-100 dark:bg-rose-500/10 text-rose-700 dark:text-rose-300',
  dark: 'bg-night text-white',
  outline: 'border border-ink/15 text-ink/65',
};

export function Badge({
  tone = 'neutral',
  children,
  className,
  icon,
}: {
  tone?: BadgeTone;
  children: ReactNode;
  className?: string;
  icon?: ReactNode;
}) {
  return (
    <span className={cx('chip', TONES[tone], className)}>
      {icon}
      {children}
    </span>
  );
}

export const LEVEL_TONES: Record<string, BadgeTone> = {
  A1: 'mint',
  A2: 'sky',
  B1: 'violet',
  B2: 'coral',
  C1: 'sun',
};
