import { AnimatePresence, motion } from 'framer-motion';
import {
  BookOpen,
  Flame,
  Gamepad2,
  GraduationCap,
  LayoutDashboard,
  Library,
  Menu,
  Moon,
  Settings as SettingsIcon,
  SpellCheck,
  Star,
  Sun,
  Target,
  Volume2,
  VolumeX,
  X,
  type LucideIcon,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useOutlet } from 'react-router-dom';
import { playSound, unlockAudio } from '../../lib/sound';
import { pageTransition } from '../../lib/motion';
import { computeDailyGoal } from '../../lib/plan';
import { levelFromXp, todayXp, totalXp } from '../../lib/stats';
import { cx } from '../../lib/utils';
import { effectiveStreak, useProgress } from '../../store/ProgressContext';
import { Celebration } from '../Celebration';
import { RingProgress } from '../ui/RingProgress';

interface NavItem {
  to: string;
  label: string;
  short: string;
  icon: LucideIcon;
  end?: boolean;
  also?: string[];
}

const MotionNavLink = motion(NavLink);

const NAV_MAIN: NavItem[] = [
  { to: '/', label: 'Обзор', short: 'Обзор', icon: LayoutDashboard, end: true },
  { to: '/learn', label: 'Учёба', short: 'Учёба', icon: BookOpen, also: ['/study'] },
  { to: '/vocabulary', label: 'Словарь', short: 'Слова', icon: Library },
  { to: '/games', label: 'Мини-игры', short: 'Игры', icon: Gamepad2 },
  { to: '/grammar', label: 'Грамматика', short: 'Правила', icon: SpellCheck },
];

const NAV_SECONDARY: NavItem[] = [
  { to: '/exam', label: 'IELTS / TOEFL', short: 'Экзамен', icon: GraduationCap },
  { to: '/plan', label: 'Мой план', short: 'План', icon: Target },
  { to: '/settings', label: 'Настройки', short: 'Настройки', icon: SettingsIcon },
];

const BOTTOM_NAV: NavItem[] = [
  NAV_MAIN[0],
  NAV_MAIN[1],
  NAV_MAIN[2],
  { to: '/games', label: 'Мини-игры', short: 'Игры', icon: Gamepad2 },
  { to: '/exam', label: 'IELTS / TOEFL', short: 'Экзамен', icon: GraduationCap },
];

const ALL_NAV = [...NAV_MAIN, ...NAV_SECONDARY];

function isItemActive(item: NavItem, pathname: string): boolean {
  if (item.end) return pathname === '/';
  if (pathname === item.to || pathname.startsWith(`${item.to}/`)) return true;
  return Boolean(item.also?.some((p) => pathname === p || pathname.startsWith(`${p}/`)));
}

function Logo({ onClick, compact = false }: { onClick?: () => void; compact?: boolean }) {
  return (
    <Link to="/" onClick={onClick} className="group inline-flex items-center gap-2.5" aria-label="Fluenta — на главную">
      <span className="grid h-9 w-9 place-items-center rounded-2xl bg-lime font-display text-lg font-bold text-night shadow-lime transition-transform duration-200 group-hover:-rotate-6">
        F
      </span>
      <span className={cx('font-display font-semibold tracking-tight', compact ? 'text-ink' : 'text-white')}>
        <span className="text-[19px] leading-none">fluenta</span>
        <span className={cx('mt-0.5 block whitespace-nowrap text-[9px] font-sans font-bold uppercase tracking-[0.22em]', compact ? 'text-ink/40' : 'text-white/35')}>
          english studio
        </span>
      </span>
    </Link>
  );
}

function SidebarBody({ onNavigate }: { onNavigate?: () => void }) {
  const { state } = useProgress();
  const location = useLocation();
  const goal = computeDailyGoal(state);
  const streak = effectiveStreak(state.streak);

  const renderItem = (item: NavItem) => {
    const active = isItemActive(item, location.pathname);
    const Icon = item.icon;
    return (
      <MotionNavLink
        key={item.to}
        to={item.to}
        end={item.end}
        onClick={() => {
          playSound('click');
          onNavigate?.();
        }}
        aria-current={active ? 'page' : undefined}
        whileHover={{ scale: 1.035 }}
        whileTap={{ scale: 0.97 }}
        transition={{ type: 'spring', stiffness: 420, damping: 26 }}
        className={cx(
          'group relative flex origin-left items-center gap-3 rounded-2xl px-3.5 py-2.5 text-[13.5px] font-bold transition-colors duration-200',
          active ? 'bg-white/[0.09] text-white' : 'text-white/55 hover:bg-white/[0.05] hover:text-white',
        )}
      >
        {active && (
          <motion.span
            layoutId={onNavigate ? undefined : 'sidebar-active'}
            className="absolute left-0 top-1/2 h-5 w-1 -translate-y-1/2 rounded-r-full bg-lime"
          />
        )}
        <Icon size={18} className={active ? 'text-lime' : 'text-white/45 group-hover:text-white/80'} />
        {item.label}
      </MotionNavLink>
    );
  };

  return (
    <div className="flex h-full flex-col">
      <div className="px-2 pt-1">
        <Logo onClick={onNavigate} />
      </div>

      <nav className="no-scrollbar mt-7 flex-1 space-y-6 overflow-y-auto pr-0.5">
        <div>
          <p className="mb-2 px-3.5 text-[10px] font-extrabold uppercase tracking-[0.2em] text-white/25">Обучение</p>
          <div className="space-y-1">{NAV_MAIN.map(renderItem)}</div>
        </div>
        <div>
          <p className="mb-2 px-3.5 text-[10px] font-extrabold uppercase tracking-[0.2em] text-white/25">
            Экзамен и план
          </p>
          <div className="space-y-1">{NAV_SECONDARY.map(renderItem)}</div>
        </div>
      </nav>

      <div className="mt-5 rounded-3xl border border-white/[0.06] bg-white/[0.05] p-4">
        <div className="flex items-center gap-3.5">
          <RingProgress value={goal.percent} size={62} stroke={6} color="rgb(var(--lime))" track="rgba(255,255,255,0.12)">
            <span className="font-display text-[15px] font-semibold text-white">{goal.percent}%</span>
          </RingProgress>
          <div className="min-w-0">
            <p className="text-[13px] font-extrabold text-white">
              {goal.complete ? 'Цель дня готова' : 'Цель на сегодня'}
            </p>
            <p className="mt-0.5 flex items-center gap-1 text-[11.5px] font-semibold text-white/50">
              <Flame size={12} className="text-coral" />
              Серия: {streak} {streak === 1 ? 'день' : 'дн.'}
            </p>
          </div>
        </div>
        <div className="mt-3.5 space-y-1.5 text-[11.5px] font-semibold text-white/55">
          <div className="flex items-center justify-between">
            <span>Новые слова</span>
            <span className={goal.newDone >= goal.newTarget ? 'text-lime' : 'text-white/80'}>
              {Math.min(goal.newDone, goal.newTarget)} / {goal.newTarget}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span>Повторения</span>
            <span className={goal.reviewComplete ? 'text-lime' : 'text-white/80'}>
              {goal.reviewComplete && goal.reviewDone < goal.reviewTarget
                ? 'всё повторено'
                : `${Math.min(goal.reviewDone, goal.reviewTarget)} / ${goal.reviewTarget}`}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span>Правила</span>
            <span className={goal.rulesDone >= goal.rulesTarget ? 'text-lime' : 'text-white/80'}>
              {Math.min(goal.rulesDone, goal.rulesTarget)} / {goal.rulesTarget}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

export function AppShell() {
  const { state, celebration, storageError, setSettings } = useProgress();
  const location = useLocation();
  const outlet = useOutlet();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const isStudy = location.pathname.startsWith('/study');
  const goal = computeDailyGoal(state);
  const streak = effectiveStreak(state.streak);
  const total = totalXp(state.activity);
  const lvl = levelFromXp(state.activity);
  const xpNow = todayXp(state.activity);
  const muted = state.settings.muted;
  const systemDark = typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches;
  const isDark = state.settings.theme === 'dark' || (state.settings.theme === 'system' && systemDark);
  const activeItem = ALL_NAV.find((item) => isItemActive(item, location.pathname));

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [location.pathname]);

  useEffect(() => {
    if (!drawerOpen) return undefined;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDrawerOpen(false);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [drawerOpen]);

  // Закрываем мобильное меню при смене маршрута.
  useEffect(() => {
    setDrawerOpen(false);
  }, [location.pathname]);

  return (
    <div className="min-h-screen">
      {/* ── Десктопный сайдбар ─────────────────────────────────────────── */}
      <aside className="fixed inset-y-0 left-0 z-50 hidden w-[264px] flex-col overflow-hidden bg-night px-4 py-5 lg:flex">
        <div
          className="pointer-events-none absolute -right-24 -top-24 h-64 w-64 rounded-full opacity-20"
          style={{ background: 'radial-gradient(circle, rgb(var(--lime)) 0%, transparent 70%)' }}
          aria-hidden
        />
        <div className="relative flex h-full min-h-0 flex-col">
          <SidebarBody />
        </div>
      </aside>

      {/* ── Мобильная шторка-меню ──────────────────────────────────────── */}
      <AnimatePresence>
        {drawerOpen && (
          <motion.div
            className="fixed inset-0 z-[70] lg:hidden"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
          >
            <div className="absolute inset-0 bg-night/60 backdrop-blur-sm" onClick={() => setDrawerOpen(false)} aria-hidden />
            <motion.aside
              className="absolute inset-y-0 left-0 w-[292px] max-w-[86vw] overflow-hidden bg-night px-4 py-5 shadow-lift"
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', stiffness: 320, damping: 32 }}
              role="dialog"
              aria-modal="true"
              aria-label="Навигация"
            >
              <button
                type="button"
                aria-label="Закрыть меню"
                onClick={() => {
                  playSound('click');
                  setDrawerOpen(false);
                }}
                className="absolute right-3 top-4 z-10 grid h-9 w-9 place-items-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20"
              >
                <X size={17} />
              </button>
              <SidebarBody onNavigate={() => setDrawerOpen(false)} />
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="lg:pl-[264px]">
        {/* ── Шапка ────────────────────────────────────────────────────── */}
        <header className="sticky top-0 z-40 border-b border-ink/[0.06] bg-paper/85 backdrop-blur-xl">
          <div className="mx-auto flex h-16 w-full max-w-[1280px] items-center justify-between gap-3 px-4 sm:px-6 lg:px-10">
            <div className="flex min-w-0 items-center gap-2.5">
              <button
                type="button"
                aria-label="Открыть меню"
                onClick={() => {
                  playSound('click');
                  unlockAudio();
                  setDrawerOpen(true);
                }}
                className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl border border-ink/10 bg-surface text-ink transition-colors hover:border-ink/25 lg:hidden"
              >
                <Menu size={19} />
              </button>
              <div className="lg:hidden">
                <Logo compact />
              </div>
              <div className="hidden min-w-0 items-center gap-2 text-[13px] font-bold lg:flex">
                <span className="text-ink/35">Fluenta</span>
                <span className="text-ink/20">/</span>
                <span className="truncate text-ink">{activeItem?.label ?? 'Обзор'}</span>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
              <span
                className="inline-flex h-9 items-center gap-1.5 rounded-full border border-ink/[0.07] bg-surface px-2.5 text-[12.5px] font-extrabold text-ink sm:px-3"
                title="Серия дней подряд"
              >
                <Flame size={15} className={streak > 0 ? 'text-coral' : 'text-ink/25'} />
                {streak}
                <span className="hidden text-ink/40 sm:inline">дн.</span>
              </span>
              <span
                className="hidden h-9 items-center gap-1.5 rounded-full border border-ink/[0.07] bg-surface px-3 text-[12.5px] font-extrabold text-ink md:inline-flex"
                title={`Уровень ${lvl.level}: ${lvl.into} из ${lvl.need} XP до следующего. Всего ${total} XP`}
              >
                <Star size={15} className="text-[#e0a400]" />
                <span>Lv {lvl.level}</span>
                <span className="font-bold text-ink/40">· {xpNow > 0 ? `+${xpNow} XP сегодня` : `${total} XP`}</span>
              </span>
              <button
                type="button"
                onClick={() => {
                  unlockAudio();
                  setDrawerOpen(false);
                  setSettings({ muted: !muted });
                }}
                aria-label={muted ? 'Включить звук' : 'Выключить звук'}
                aria-pressed={muted}
                title={muted ? 'Включить звук' : 'Выключить звук'}
                className={cx(
                  'inline-flex h-10 items-center gap-1.5 rounded-full border px-2.5 text-[12.5px] font-extrabold transition-colors sm:px-3.5',
                  muted
                    ? 'border-ink/10 bg-surface text-ink/45 hover:text-ink'
                    : 'border-ink bg-night text-white hover:bg-night-800',
                )}
              >
                {muted ? <VolumeX size={17} /> : <Volume2 size={17} className="text-lime" />}
                <span className="hidden sm:inline">{muted ? 'Unmute' : 'Mute'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  unlockAudio();
                  playSound('click');
                  setSettings({ theme: isDark ? 'light' : 'dark' });
                }}
                aria-label={isDark ? 'Светлая тема' : 'Тёмная тема'}
                title={isDark ? 'Светлая тема' : 'Тёмная тема'}
                className="grid h-10 w-10 place-items-center rounded-full border border-ink/10 bg-surface text-ink transition-colors hover:border-ink/25"
              >
                {isDark ? <Sun size={17} className="text-lime" /> : <Moon size={17} />}
              </button>
            </div>
          </div>
        </header>

        {storageError && (
          <div className="mx-auto w-full max-w-[1280px] px-4 pt-4 sm:px-6 lg:px-10">
            <p className="rounded-2xl border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-500/10 px-4 py-3 text-sm font-semibold text-rose-700 dark:text-rose-300">
              {storageError}
            </p>
          </div>
        )}

        {/* ── Контент ──────────────────────────────────────────────────── */}
        <main
          className={cx(
            'mx-auto w-full max-w-[1280px] px-4 pt-6 sm:px-6 lg:px-10 lg:pt-8',
            isStudy ? 'pb-16' : 'pb-28 lg:pb-14',
          )}
        >
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={location.pathname}
              variants={pageTransition}
              initial="hidden"
              animate="show"
              exit="exit"
            >
              {outlet}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      {/* ── Мобильная нижняя навигация ─────────────────────────────────── */}
      {!isStudy && (
        <nav
          className="safe-bottom fixed inset-x-0 bottom-0 z-40 border-t border-ink/[0.07] bg-cream/95 backdrop-blur-xl lg:hidden"
          aria-label="Основная навигация"
        >
          <div className="mx-auto grid max-w-lg grid-cols-5 px-2 pt-1.5">
            {BOTTOM_NAV.map((item) => {
              const active = isItemActive(item, location.pathname);
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  onClick={() => playSound('click')}
                  aria-current={active ? 'page' : undefined}
                  className={cx(
                    'flex flex-col items-center gap-1 rounded-2xl px-1 py-1.5 text-[10.5px] font-extrabold transition-colors',
                    active ? 'text-ink' : 'text-ink/40',
                  )}
                >
                  <span
                    className={cx(
                      'grid h-8 w-12 place-items-center rounded-xl transition-colors',
                      active ? 'bg-lime text-night' : 'text-ink/45',
                    )}
                  >
                    <Icon size={18} />
                  </span>
                  {item.short}
                </NavLink>
              );
            })}
          </div>
        </nav>
      )}

      <Celebration show={celebration} xpToday={xpNow} />
      {goal.percent === 100 && goal.complete && !celebration && (
        <span className="sr-only" role="status">
          Дневная цель выполнена
        </span>
      )}
    </div>
  );
}
