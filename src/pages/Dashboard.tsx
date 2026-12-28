import { motion } from 'framer-motion';
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Clock,
  Flame,
  Gamepad2,
  GraduationCap,
  Languages,
  Layers,
  Library,
  Play,
  RotateCcw,
  SpellCheck,
  Star,
  Target,
} from 'lucide-react';
import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Badge, LEVEL_TONES } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { PageHeader } from '../components/ui/PageHeader';
import { ProgressBar } from '../components/ui/ProgressBar';
import { RingProgress } from '../components/ui/RingProgress';
import { ModuleIcon } from '../components/WordIcon';
import { SpeakButton } from '../components/SpeakButton';
import { WordVisual } from '../components/WordVisual';
import { GRAMMAR_RULES } from '../data/grammar';
import { STAGE_ACCENT, STAGES } from '../data/stages';
import { getAllWords } from '../data/words';
import { fadeUp, listItem, staggerContainer, viewportOnce } from '../lib/motion';
import { computeDailyGoal, LEVEL_META, SKILL_SHORT } from '../lib/plan';
import {
  activeDayStreak,
  lastSevenDays,
  learnedIdSet,
  levelFromXp,
  recommendedModule,
  todayXp,
  totalXp,
  wordOfTheDay,
} from '../lib/stats';
import { SKILL_LABELS } from '../lib/placement';
import { cx, plural, todayKey } from '../lib/utils';
import { effectiveStreak, useProgress } from '../store/ProgressContext';

const QUICK_ACTIONS = [
  { to: '/learn', label: 'Карточки и модули', note: 'SM-2 повторения', icon: Layers, tone: 'bg-accent text-night' },
  { to: '/games', label: 'Мини-игры', note: '3 режима', icon: Gamepad2, tone: 'bg-silver text-night' },
  { to: '/grammar', label: 'Грамматика', note: 'Правила и упражнения', icon: SpellCheck, tone: 'bg-silver text-night' },
  { to: '/exam', label: 'IELTS / TOEFL', note: 'AWL · Reading · Writing', icon: GraduationCap, tone: 'bg-ember text-night' },
  { to: '/vocabulary', label: 'Словарь', note: 'Поиск и свои слова', icon: Library, tone: 'bg-accent text-night' },
  { to: '/plan', label: 'Мой план', note: 'Нагрузка и цель', icon: Target, tone: 'bg-silver text-night' },
];

function greeting(): string {
  const h = new Date().getHours();
  if (h < 5) return 'Доброй ночи';
  if (h < 12) return 'Доброе утро';
  if (h < 18) return 'Добрый день';
  return 'Добрый вечер';
}

export function DashboardPage() {
  const navigate = useNavigate();
  const { state } = useProgress();
  const { plan, srs, activity, placement, rules } = state;
  const today = new Date();

  const dateLabel = useMemo(
    () => today.toLocaleDateString('ru-RU', { weekday: 'long', day: 'numeric', month: 'long' }),
    [], // eslint-disable-line react-hooks/exhaustive-deps
  );

  const goal = useMemo(() => computeDailyGoal(state), [state]);
  const streak = effectiveStreak(state.streak);
  const bestStreak = Math.max(state.streak.longest, activeDayStreak(activity));
  const total = totalXp(activity);
  const xpToday = todayXp(activity);
  const lvl = levelFromXp(activity);
  const words = useMemo(() => getAllWords(state.customWords), [state.customWords]);
  const learned = learnedIdSet(srs).size;
  const rulesDone = GRAMMAR_RULES.filter((r) => rules[r.id]?.completed).length;
  const week = useMemo(() => lastSevenDays(activity), [activity]);
  const maxXp = Math.max(10, ...week.map((d) => d.xp));
  const recommended = useMemo(() => recommendedModule(state), [state]);
  const wordOfDay = useMemo(
    () => wordOfTheDay(words, placement?.level ?? null, todayKey()),
    [words, placement?.level],
  );
  const currentLevel = placement?.level ?? 'A1';
  const levelMeta = LEVEL_META[currentLevel];
  const recStage = STAGES.find((s) => s.id === recommended.module.stage) ?? STAGES[0];
  const recAccent = STAGE_ACCENT[recommended.module.accent];
  const rulesToday = goal.rulesDone;
  const canStudy = goal.reviewDue > 0 || goal.newDone < goal.newTarget || goal.rulesDone < goal.rulesTarget;
  const placementBreakdown = placement
    ? (['vocab', 'grammar', 'receptive'] as const).map((k) => ({ key: k, label: SKILL_LABELS[k], value: placement.breakdown[k] }))
    : [];

  return (
    <div>
      <PageHeader
        eyebrow={dateLabel.charAt(0).toUpperCase() + dateLabel.slice(1)}
        title={`${greeting()}!`}
        description={
          goal.complete
            ? 'Дневная цель выполнена. Можно закрепить материал играми или пойти дальше по плану.'
            : `Сегодня по плану: ${goal.newTarget} ${plural(goal.newTarget, 'новое слово', 'новых слова', 'новых слов')}, повторения и ${goal.rulesTarget} ${plural(goal.rulesTarget, 'правило', 'правила', 'правил')}. Начнём?`
        }
        actions={
          <Button
            size="xl"
            variant="primary"
            accent
            onClick={() => navigate('/study')}
            icon={goal.complete ? <Play size={18} /> : <BookOpen size={18} />}
            iconRight={<ArrowRight size={17} />}
          >
            {goal.complete ? 'Позаниматься ещё' : 'Продолжить учёбу'}
          </Button>
        }
      />

      <motion.div variants={staggerContainer} initial="hidden" animate="show" className="space-y-5">
        {/* ── Цель дня + слово дня ──────────────────────────────────────── */}
        <div className="grid gap-5 xl:grid-cols-[1.4fr_0.6fr]">
          <motion.section
            variants={fadeUp}
            className="relative overflow-hidden rounded-[32px] border border-white/10 bg-night/75 p-6 text-white shadow-card backdrop-blur-xl sm:p-8"
          >
            <div
              className="pointer-events-none absolute -right-24 -top-28 h-80 w-80 rounded-full opacity-25"
              style={{ background: 'radial-gradient(circle, rgb(var(--accent)) 0%, transparent 70%)' }}
              aria-hidden
            />
            <div className="relative flex flex-col gap-7 lg:flex-row lg:items-center lg:justify-between">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-accent">Цель на сегодня</p>
                  {goal.complete && (
                    <span className="rounded-full bg-accent px-2.5 py-1 text-[10.5px] font-extrabold uppercase tracking-wide text-night">
                      Выполнено 🎉
                    </span>
                  )}
                </div>
                <h2 className="mt-3 text-balance font-display text-[24px] font-semibold leading-tight sm:text-[30px]">
                  {goal.complete
                    ? 'Дневная цель закрыта. Отличный темп!'
                    : goal.newDone > 0 || goal.reviewDone > 0 || goal.rulesDone > 0
                      ? 'Хорошее начало — осталось чуть-чуть'
                      : 'Один шаг до продуктивного дня'}
                </h2>

                <div className="mt-6 grid gap-3.5 sm:grid-cols-3">
                  {[
                    {
                      icon: Languages,
                      label: 'Новые слова',
                      value: `${Math.min(goal.newDone, goal.newTarget)} / ${goal.newTarget}`,
                      pct: Math.min(100, (goal.newDone / goal.newTarget) * 100),
                      tone: 'lime' as const,
                      done: goal.newDone >= goal.newTarget,
                    },
                    {
                      icon: RotateCcw,
                      label: 'Повторения',
                      value: goal.reviewComplete
                        ? 'готово'
                        : `${Math.min(goal.reviewDone, goal.reviewTarget)} / ${goal.reviewTarget}`,
                      pct: Math.min(100, (goal.reviewDone / goal.reviewTarget) * 100),
                      tone: 'violet' as const,
                      done: goal.reviewComplete,
                    },
                    {
                      icon: SpellCheck,
                      label: 'Правила',
                      value: `${Math.min(rulesToday, goal.rulesTarget)} / ${goal.rulesTarget}`,
                      pct: Math.min(100, (rulesToday / goal.rulesTarget) * 100),
                      tone: 'coral' as const,
                      done: rulesToday >= goal.rulesTarget,
                    },
                  ].map((item) => {
                    const Icon = item.icon;
                    return (
                      <div key={item.label} className="rounded-2xl border border-white/[0.07] bg-white/[0.05] p-3.5">
                        <div className="flex items-center gap-2 text-white/60">
                          <Icon size={15} className="text-accent" />
                          <span className="text-[11.5px] font-bold">{item.label}</span>
                        </div>
                        <p className="mt-2 text-[15px] font-extrabold leading-tight text-white">{item.value}</p>
                        <ProgressBar
                          value={item.pct}
                          tone={item.tone}
                          className="mt-2.5 h-1.5 bg-white/10"
                          delay={0.25}
                        />
                      </div>
                    );
                  })}
                </div>

                <div className="mt-6 flex flex-wrap items-center gap-3">
                  <Button
                    variant="lime"
                    size="xl"
                    accent
                    onClick={() => navigate('/study')}
                    iconRight={<ArrowRight size={18} />}
                  >
                    {canStudy ? 'Продолжить занятие' : 'Повторить сверх плана'}
                  </Button>
                  <button
                    type="button"
                    onClick={() => navigate('/games')}
                    className="inline-flex h-11 items-center gap-2 rounded-2xl border border-white/15 bg-white/[0.05] px-4 text-[13px] font-bold text-white/80 transition-colors hover:bg-white/10 hover:text-white"
                  >
                    <Gamepad2 size={16} className="text-accent" /> Мини-игры
                  </button>
                  <span className="text-[12px] font-semibold text-white/60">
                    ≈ {plan.recommendedMinutes} мин по плану
                  </span>
                </div>
              </div>

              <div className="flex shrink-0 items-center justify-center lg:pr-2">
                <RingProgress value={goal.percent} size={156} stroke={12} color="rgb(var(--accent))" track="rgba(255,255,255,0.12)">
                  <span className="font-display text-[34px] font-semibold leading-none text-white">{goal.percent}%</span>
                  <span className="mt-1 text-[10.5px] font-extrabold uppercase tracking-[0.14em] text-white/60">
                    дня
                  </span>
                </RingProgress>
              </div>
            </div>
          </motion.section>

          {wordOfDay && (
            <motion.section variants={fadeUp} className="card flex flex-col p-4 sm:p-5">
              <div className="flex items-center justify-between px-1">
                <p className="eyebrow">Слово дня</p>
                <Badge tone={LEVEL_TONES[wordOfDay.level] ?? 'neutral'}>{wordOfDay.level}</Badge>
              </div>
              <div className="mt-3">
                <WordVisual word={wordOfDay} size="sm" className="h-32 sm:h-36" />
              </div>
              <div className="mt-4 flex items-start justify-between gap-2 px-1">
                <div className="min-w-0">
                  <h3 className="truncate font-display text-[22px] font-semibold leading-tight text-ink">
                    {wordOfDay.word}
                  </h3>
                  <p className="mt-1 text-[12.5px] font-semibold text-ink/60">
                    {wordOfDay.phonetic} · {wordOfDay.pos}
                  </p>
                </div>
                <SpeakButton text={wordOfDay.word} size="sm" variant="soft" />
              </div>
              <p className="mt-2 px-1 text-[14px] font-extrabold leading-snug text-ink">{wordOfDay.translation}</p>
              <p className="mt-2 line-clamp-2 px-1 text-[12.5px] font-medium leading-relaxed text-ink/65">
                {wordOfDay.examples[0]?.en}
              </p>
              <button
                type="button"
                onClick={() => navigate(`/vocabulary?word=${wordOfDay.id}`)}
                className="mt-auto inline-flex items-center gap-1.5 self-start px-1 pt-3 text-[12.5px] font-extrabold text-ink/60 transition-colors hover:text-ink"
              >
                Открыть в словаре <ArrowUpRight size={14} />
              </button>
            </motion.section>
          )}
        </div>

        {/* ── Показатели ─────────────────────────────────────────────────── */}
        <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
          {[
            {
              icon: Flame,
              tone: 'bg-ember/15 text-ember',
              value: `${streak}`,
              unit: plural(streak, 'день', 'дня', 'дней'),
              label: 'Серия занятий',
              note: `Рекорд: ${bestStreak} ${plural(bestStreak, 'день', 'дня', 'дней')}`,
            },
            {
              icon: Star,
              tone: 'bg-accent/25 text-accent ',
              value: `Lv ${lvl.level}`,
              unit: `${xpToday > 0 ? `+${xpToday} XP` : `${total} XP`}`,
              label: 'Уровень и опыт',
              note: `${lvl.into} / ${lvl.need} XP до Lv ${lvl.level + 1}`,
              progress: (lvl.into / lvl.need) * 100,
            },
            {
              icon: Library,
              tone: 'bg-silver/12 text-silver',
              value: `${learned}`,
              unit: plural(learned, 'слово', 'слова', 'слов'),
              label: 'В работе',
              note: `В словаре ${words.length} ${plural(words.length, 'слово', 'слова', 'слов')}`,
            },
            {
              icon: SpellCheck,
              tone: 'bg-silver/15 text-silver ',
              value: `${rulesDone}`,
              unit: `из ${GRAMMAR_RULES.length}`,
              label: 'Правил освоено',
              note: `Сегодня: ${rulesToday} ${plural(rulesToday, 'правило', 'правила', 'правил')}`,
            },
          ].map((s) => {
            const Icon = s.icon;
            return (
              <motion.div key={s.label} variants={fadeUp} className="card p-4 sm:p-5">
                <div className="flex items-center justify-between">
                  <span className={cx('grid h-10 w-10 place-items-center rounded-2xl', s.tone)}>
                    <Icon size={19} />
                  </span>
                  <span className="text-right text-[11px] font-extrabold uppercase tracking-wide text-ink/65">
                    {s.label}
                  </span>
                </div>
                <p className="mt-4 font-display text-[26px] font-semibold leading-none text-ink sm:text-[30px]">
                  {s.value}{' '}
                  <span className="font-sans text-[13px] font-bold text-ink/60">{s.unit}</span>
                </p>
                {typeof s.progress === 'number' ? (
                  <ProgressBar value={s.progress} tone="sun" className="mt-3 h-1.5" delay={0.2} />
                ) : null}
                <p className="mt-2.5 text-[12px] font-semibold text-ink/60">{s.note}</p>
              </motion.div>
            );
          })}
        </div>

        {/* ── Активность + уровень ───────────────────────────────────────── */}
        <div className="grid gap-5 lg:grid-cols-[1.15fr_0.85fr]">
          <motion.section
            variants={fadeUp}
            initial="hidden"
            whileInView="show"
            viewport={viewportOnce}
            className="card p-5 sm:p-6"
          >
            <div className="flex flex-wrap items-end justify-between gap-2">
              <div>
                <p className="eyebrow">Последние 7 дней</p>
                <h2 className="mt-1.5 font-display text-xl font-semibold text-ink">Активность и опыт</h2>
              </div>
              <span className="rounded-full bg-paper px-3 py-1.5 text-[12px] font-extrabold text-ink/60">
                {week.filter((d) => d.studied).length} из 7 активных{' '}
                {plural(week.filter((d) => d.studied).length, 'дня', 'дней', 'дней')}
              </span>
            </div>

            <div className="mt-6 flex h-44 items-end gap-2 sm:gap-3">
              {week.map((day, i) => (
                <div key={day.key} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-2">
                  <span className={cx('text-[10.5px] font-extrabold', day.xp > 0 ? 'text-ink/60' : 'text-transparent')}>
                    {day.xp > 0 ? `${day.xp}` : '0'}
                  </span>
                  <div className="flex h-full w-full items-end justify-center">
                    <motion.div
                      initial={{ scaleY: 0, opacity: 0.4 }}
                      whileInView={{ scaleY: 1, opacity: 1 }}
                      viewport={viewportOnce}
                      transition={{ duration: 0.55, delay: 0.05 * i, ease: [0.22, 1, 0.36, 1] }}
                      style={{ height: `${Math.max(day.xp > 0 ? 14 : 6, (day.xp / maxXp) * 100)}%`, originY: 1 }}
                      className={cx(
                        'w-full max-w-[44px] rounded-t-xl',
                        day.isToday
                          ? 'bg-accent'
                          : day.studied
                            ? 'bg-night'
                            : 'bg-ink/[0.08]',
                      )}
                      title={`${day.short}: ${day.xp} XP`}
                    />
                  </div>
                  <span
                    className={cx(
                      'text-[10.5px] font-extrabold',
                      day.isToday ? 'text-ink' : 'text-ink/65',
                    )}
                  >
                    {day.weekday}
                  </span>
                </div>
              ))}
            </div>
            <p className="mt-4 text-[12.5px] font-medium leading-relaxed text-ink/65">
              Высота столбца — XP за день: слова, повторения, правила, игры и экзаменационные задания.
              {xpToday === 0 && ' Сегодня график ещё пуст — самое время начать.'}
            </p>
          </motion.section>

          <motion.section
            variants={fadeUp}
            initial="hidden"
            whileInView="show"
            viewport={viewportOnce}
            className="card flex flex-col p-5 sm:p-6"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="eyebrow">Текущий уровень</p>
                <div className="mt-2 flex items-end gap-3">
                  <span className="font-display text-[46px] font-semibold leading-none tracking-tight text-ink">
                    {currentLevel}
                  </span>
                  <div className="pb-1">
                    <p className="text-[14px] font-extrabold text-ink">{levelMeta.title}</p>
                    <p className="text-[12px] font-semibold text-ink/60">Цель плана: {plan.targetLevel}</p>
                  </div>
                </div>
              </div>
              <Badge tone="violet" icon={<Clock size={12} />}>
                {plan.recommendedMinutes} мин/день
              </Badge>
            </div>

            {placementBreakdown.length > 0 ? (
              <div className="mt-5 space-y-3.5">
                {placementBreakdown.map((b) => (
                  <div key={b.key}>
                    <div className="flex justify-between text-[12px] font-extrabold text-ink/65">
                      <span>{SKILL_SHORT[b.key]}</span>
                      <span>{b.value}%</span>
                    </div>
                    <ProgressBar
                      value={b.value}
                      tone={b.key === placement?.weakest ? 'coral' : b.key === 'grammar' ? 'violet' : 'ink'}
                      className="mt-1.5 h-2"
                      delay={0.15}
                    />
                  </div>
                ))}
              </div>
            ) : (
              <p className="mt-4 text-[13px] text-ink/65">Пройдите тест, чтобы увидеть карту навыков.</p>
            )}

            {placement && (
              <div className="mt-4 flex flex-wrap gap-2 text-[12px] font-bold text-ink/65">
                <span className="rounded-full bg-silver/12 px-2.5 py-1 text-silver ">
                  Сильно: {SKILL_SHORT[placement.strongest]}
                </span>
                <span className="rounded-full bg-ember/12 px-2.5 py-1 text-ember ">
                  Расти: {SKILL_SHORT[placement.weakest]}
                </span>
              </div>
            )}

            <div className="mt-auto flex flex-wrap gap-2 pt-5">
              <Button size="sm" variant="outline" onClick={() => navigate('/plan')} icon={<Target size={14} />}>
                Настроить план
              </Button>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => navigate('/placement?retake=1')}
                icon={<RotateCcw size={14} />}
              >
                Пройти тест заново
              </Button>
            </div>
          </motion.section>
        </div>

        {/* ── Продолжить обучение ────────────────────────────────────────── */}
        <motion.section variants={fadeUp} initial="hidden" whileInView="show" viewport={viewportOnce}>
          <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
            <div>
              <p className="eyebrow">Продолжить обучение</p>
              <h2 className="mt-1.5 font-display text-xl font-semibold text-ink sm:text-2xl">
                Рекомендуем следующий шаг
              </h2>
            </div>
            <button
              type="button"
              onClick={() => navigate('/learn')}
              className="inline-flex items-center gap-1.5 text-[13px] font-extrabold text-ink/65 transition-colors hover:text-ink"
            >
              Вся программа <ArrowRight size={15} />
            </button>
          </div>

          <div className="grid gap-5 lg:grid-cols-[0.95fr_1.05fr]">
            <motion.article
              variants={fadeUp}
              initial="hidden"
              whileInView="show"
              viewport={viewportOnce}
              className="relative overflow-hidden rounded-[28px] border border-white/10 bg-night/75 p-6 text-white shadow-card backdrop-blur-xl"
            >
              <div
                className="pointer-events-none absolute -bottom-24 -right-20 h-64 w-64 rounded-full opacity-25"
                style={{ background: 'radial-gradient(circle, rgb(var(--silver)) 0%, transparent 70%)' }}
                aria-hidden
              />
              <div className="relative flex h-full flex-col">
                <div className="flex items-center justify-between gap-3">
                  <Badge tone="lime">{recStage.eyebrow}</Badge>
                  <span className={cx('grid h-12 w-12 place-items-center rounded-2xl', recAccent.bg, recAccent.text)}>
                    <ModuleIcon name={recommended.module.icon} size={22} />
                  </span>
                </div>
                <h3 className="mt-4 font-display text-[22px] font-semibold leading-snug">
                  {recommended.module.title}
                </h3>
                <p className="mt-2 text-[13.5px] leading-relaxed text-white/60">{recommended.module.description}</p>

                <div className="mt-5">
                  <div className="flex items-center justify-between text-[12px] font-bold text-white/60">
                    <span>
                      Изучено {recommended.counts.learned} из {recommended.counts.total}{' '}
                      {plural(recommended.counts.total, 'слова', 'слов', 'слов')}
                    </span>
                    <span className="text-accent">{recommended.counts.percent}%</span>
                  </div>
                  <ProgressBar
                    value={recommended.counts.percent}
                    tone="lime"
                    className="mt-2 bg-white/10"
                    delay={0.2}
                  />
                </div>

                <div className="mt-6 flex flex-wrap gap-2.5">
                  <Button
                    variant="lime"
                    onClick={() => navigate(`/study?module=${recommended.module.id}`)}
                    icon={<Play size={16} />}
                  >
                    Учить модуль
                  </Button>
                  <button
                    type="button"
                    onClick={() => navigate(`/vocabulary?module=${recommended.module.id}`)}
                    className="inline-flex h-11 items-center gap-2 rounded-2xl border border-white/15 px-4 text-[13px] font-bold text-white/75 transition-colors hover:bg-white/10 hover:text-white"
                  >
                    Слова модуля
                  </button>
                </div>
              </div>
            </motion.article>

            <motion.div
              variants={staggerContainer}
              initial="hidden"
              whileInView="show"
              viewport={viewportOnce}
              className="grid gap-3 sm:grid-cols-2"
            >
              {QUICK_ACTIONS.map((a) => {
                const Icon = a.icon;
                return (
                  <motion.button
                    key={a.to}
                    variants={listItem}
                    type="button"
                    whileHover={{ scale: 1.015, y: -2 }}
                    whileTap={{ scale: 0.985 }}
                    onClick={() => navigate(a.to)}
                    className="card group flex items-center gap-3.5 p-4 text-left transition-colors hover:border-ink/15"
                  >
                    <span className={cx('grid h-11 w-11 shrink-0 place-items-center rounded-2xl', a.tone)}>
                      <Icon size={20} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[14px] font-extrabold text-ink">{a.label}</span>
                      <span className="mt-0.5 block truncate text-[12px] font-semibold text-ink/60">{a.note}</span>
                    </span>
                    <ArrowUpRight size={17} className="shrink-0 text-ink/65 transition-colors group-hover:text-ink" />
                  </motion.button>
                );
              })}
            </motion.div>
          </div>
        </motion.section>
      </motion.div>
    </div>
  );
}
