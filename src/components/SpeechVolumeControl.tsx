import { Volume1, Volume2, VolumeX } from 'lucide-react';
import { cx } from '../lib/utils';
import { useProgress } from '../store/ProgressContext';

/**
 * Компактный ползунок громкости озвучки (0–100 %).
 * Значение хранится в настройках приложения (localStorage → fluenta.progress.v1)
 * и применяется к SpeechSynthesisUtterance.volume в src/lib/speech.ts.
 */
export function SpeechVolumeControl({
  className,
  rangeClassName,
  label = 'Громкость озвучки',
}: {
  className?: string;
  rangeClassName?: string;
  label?: string;
}) {
  const { state, setSettings } = useProgress();
  const value = Math.min(100, Math.max(0, Math.round(state.settings.speechVolume ?? 80)));
  const Icon = value === 0 ? VolumeX : value < 50 ? Volume1 : Volume2;

  return (
    <label
      className={cx('inline-flex items-center gap-2.5', className)}
      title={`${label}: ${value}%`}
    >
      <Icon size={16} className="shrink-0 text-accent" aria-hidden />
      <input
        type="range"
        min={0}
        max={100}
        step={5}
        value={value}
        aria-label={label}
        aria-valuetext={`${value}%`}
        onChange={(event) => setSettings({ speechVolume: Number(event.target.value) })}
        className={cx('fluenta-range h-1.5 w-24 cursor-pointer sm:w-32', rangeClassName)}
        style={{
          background: `linear-gradient(to right, rgb(var(--accent)) ${value}%, rgb(255 255 255 / 0.14) ${value}%)`,
        }}
      />
      <span className="w-9 shrink-0 text-right text-[11.5px] font-extrabold tabular-nums text-ink/65">
        {value}%
      </span>
    </label>
  );
}
