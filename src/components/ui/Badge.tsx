import type { ReactNode } from 'react';
import { cx } from '../../lib/utils';

export type BadgeTone = 'lime' | 'violet' | 'coral' | 'sky' | 'mint' | 'sun' | 'neutral' | 'danger' | 'dark' | 'outline';

const TONES: Record<BadgeTone, string> = {
  lime: 'bg-accent/35 text-ink',
  violet: 'bg-silver/12 text-silver',
  coral: 'bg-ember/14 text-ember ',
  sky: 'bg-silver/12 text-silver ',
  mint: 'bg-silver/14 text-silver ',
  sun: 'bg-accent/30 text-accent ',
  neutral: 'bg-ink/[0.06] text-ink/65',
  danger: 'bg-ember/10  text-ember ',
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
