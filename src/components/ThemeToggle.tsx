import { Moon, Sun } from 'lucide-react';
import { playSound, unlockAudio } from '../lib/sound';
import { cx } from '../lib/utils';
import { useProgress } from '../store/ProgressContext';

/**
 * Компактный переключатель темы в шапке: солнце — включить светлую,
 * луна — вернуть тёмную. Выбор хранится в настройках (fluenta.progress.v1)
 * и подхватывается до первой отрисовки inline-скриптом из index.html.
 */
export function ThemeToggle({ className }: { className?: string }) {
  const { state, setSettings } = useProgress();
  const theme = state.settings.theme === 'light' ? 'light' : 'dark';
  const next = theme === 'dark' ? 'light' : 'dark';
  const label = theme === 'dark' ? 'Включить светлую тему' : 'Включить тёмную тему';

  return (
    <button
      type="button"
      data-testid="theme-toggle"
      data-theme-current={theme}
      onClick={() => {
        unlockAudio();
        playSound('click');
        setSettings({ theme: next });
      }}
      aria-label={label}
      aria-pressed={theme === 'light'}
      title={label}
      className={cx(
        'grid h-10 w-10 shrink-0 place-items-center rounded-full border border-ink/10 bg-surface text-ink transition-colors hover:border-ink/25 hover:bg-ink/[0.06]',
        className,
      )}
    >
      {theme === 'dark' ? (
        <Sun size={18} className="text-accent" aria-hidden />
      ) : (
        <Moon size={17} className="text-accent" aria-hidden />
      )}
    </button>
  );
}
