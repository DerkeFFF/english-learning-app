import { motion } from 'framer-motion';
import { clamp, cx } from '../../lib/utils';

type Tone = 'ink' | 'lime' | 'violet' | 'coral' | 'sky' | 'mint' | 'white' | 'sun';

const TONES: Record<Tone, string> = {
  ink: 'bg-ink',
  lime: 'bg-accent',
  violet: 'bg-silver',
  coral: 'bg-ember',
  sky: 'bg-silver',
  mint: 'bg-silver',
  white: 'bg-surface',
  sun: 'bg-accent',
};

export function ProgressBar({
  value,
  tone = 'ink',
  className,
  barClassName,
  delay = 0,
  label,
}: {
  value: number;
  tone?: Tone;
  className?: string;
  barClassName?: string;
  delay?: number;
  label?: string;
}) {
  const p = clamp(value, 0, 100);
  return (
    <div
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(p)}
      aria-label={label}
      className={cx('h-2 w-full overflow-hidden rounded-full bg-ink/[0.07]', className)}
    >
      <motion.div
        initial={{ scaleX: 0 }}
        animate={{ scaleX: p / 100 }}
        transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1], delay }}
        style={{ originX: 0 }}
        className={cx('h-full w-full rounded-full', TONES[tone], barClassName)}
      />
    </div>
  );
}
