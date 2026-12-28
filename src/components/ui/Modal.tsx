import { X } from 'lucide-react';
import { useEffect, type ReactNode } from 'react';
import { cx } from '../../lib/utils';
import { playSound } from '../../lib/sound';

const SIZES = {
  sm: 'sm:max-w-md',
  md: 'sm:max-w-xl',
  lg: 'sm:max-w-3xl',
  xl: 'sm:max-w-5xl',
};

export function Modal({
  open,
  onClose,
  title,
  subtitle,
  children,
  size = 'md',
  headerExtra,
}: {
  open: boolean;
  onClose: () => void;
  title?: ReactNode;
  subtitle?: ReactNode;
  children: ReactNode;
  size?: keyof typeof SIZES;
  headerExtra?: ReactNode;
}) {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="modal-backdrop fixed inset-0 z-[80] flex items-end justify-center p-0 sm:items-center sm:p-6"
    >
      <div
        className="absolute inset-0 bg-night/80"
        onClick={() => {
          playSound('click');
          onClose();
        }}
        aria-hidden
      />
      <div
        role="dialog"
        aria-modal="true"
        className={cx(
          'modal-panel relative flex max-h-[92vh] w-full flex-col overflow-hidden rounded-t-4xl border border-white/15 bg-cream shadow-lift sm:rounded-4xl',
          SIZES[size],
        )}
      >
            {(title || headerExtra) && (
              <div className="flex items-start justify-between gap-4 border-b border-ink/[0.06] px-5 pb-4 pt-5 sm:px-7 sm:pt-6">
                <div className="min-w-0">
                  {title && <h2 className="font-display text-lg font-semibold leading-snug text-ink sm:text-xl">{title}</h2>}
                  {subtitle && <p className="mt-1.5 text-sm leading-relaxed text-ink/65">{subtitle}</p>}
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  {headerExtra}
                  <button
                    type="button"
                    aria-label="Закрыть"
                    onClick={() => {
                      playSound('click');
                      onClose();
                    }}
                    className="grid h-9 w-9 place-items-center rounded-full bg-ink/[0.06] text-ink/65 transition-colors hover:bg-ink/10 hover:text-ink"
                  >
                    <X size={17} />
                  </button>
                </div>
              </div>
            )}
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-5 sm:px-7 sm:py-6">
              {children}
            </div>
      </div>
    </div>
  );
}
