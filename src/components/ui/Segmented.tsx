import type { ReactNode } from 'react';
import { cx } from '../../lib/utils';
import { playSound } from '../../lib/sound';

export interface SegmentOption<T extends string> {
  value: T;
  label: ReactNode;
  count?: number;
}

export function Segmented<T extends string>({
  options,
  value,
  onChange,
  className,
  size = 'md',
  ariaLabel,
}: {
  options: Array<SegmentOption<T>>;
  value: T;
  onChange: (value: T) => void;
  className?: string;
  size?: 'sm' | 'md';
  ariaLabel?: string;
}) {
  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={cx(
        'no-scrollbar inline-flex max-w-full items-center gap-1 overflow-x-auto rounded-2xl bg-ink/[0.05] p-1',
        className,
      )}
    >
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => {
              playSound('click');
              onChange(opt.value);
            }}
            className={cx(
              'inline-flex shrink-0 items-center gap-1.5 rounded-xl font-bold transition-colors duration-200',
              size === 'sm' ? 'h-8 px-3 text-xs' : 'h-10 px-4 text-[13px]',
              active ? 'bg-night text-white shadow-soft' : 'text-ink/55 hover:bg-white/70 hover:text-ink',
            )}
          >
            {opt.label}
            {typeof opt.count === 'number' && (
              <span className={cx('text-[10px] font-extrabold', active ? 'text-lime' : 'text-ink/35')}>{opt.count}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}
