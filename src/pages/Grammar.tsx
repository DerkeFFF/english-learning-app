import { motion } from 'framer-motion';
import {
  ArrowRight,
  BookOpenCheck,
  CheckCircle2,
  Circle,
  Clock3,
  Layers,
  Lightbulb,
  Play,
  RotateCcw,
  Sparkles,
  SpellCheck,
  Target,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Badge, LEVEL_TONES } from '../components/ui/Badge';
import { PageHeader } from '../components/ui/PageHeader';
import { ProgressBar } from '../components/ui/ProgressBar';
import { GRAMMAR_RULES, grammarByStage } from '../data/grammar';
import { STAGES, STAGE_ACCENT } from '../data/stages';
import { fadeUp, listItem, staggerContainer, viewportOnce } from '../lib/motion';
import { cx, plural } from '../lib/utils';
import { useProgress } from '../store/ProgressContext';
import type { GrammarRule, StageId } from '../types';

type StageFilter = 'all' | '1' | '2' | '3';

export function GrammarPage() {
  const { state } = useProgress();
  const { rules } = state;
  const [params] = useSearchParams();

  const paramStage = params.get('stage');
  const initialFilter: StageFilter =
    paramStage === '1' || paramStage === '2' || paramStage === '3' ? (paramStage as StageFilter) : 'all';
  const [filter, setFilter] = useState<StageFilter>(initialFilter);

  const stats = useMemo(() => {
    const completed = GRAMMAR_RULES.filter((r) => rules[r.id]?.completed).length;
    const attempted = GRAMMAR_RULES.filter((r) => (rules[r.id]?.attempts ?? 0) > 0).length;
    const totalExercises = GRAMMAR_RULES.reduce((sum, r) => sum + r.exercises.length, 0);
    const bestSum = GRAMMAR_RULES.reduce((sum, r) => sum + (rules[r.id]?.bestScore ?? 0), 0);
    const accuracy = attempted > 0 ? Math.round((bestSum / (attempted * 5)) * 100) : 0;
    return {
      completed,
      attempted,
      total: GRAMMAR_RULES.length,
      totalExercises,
      percent: Math.round((completed / GRAMMAR_RULES.length) * 100),
      accuracy,
    };
  }, [rules]);

  const recommended = useMemo(() => {
    // Первое незавершённое правило этапа, рекомендованного по уровню.
    const level = state.placement?.level ?? 'A1';
    const recStage: StageId = level === 'A1' || level === 'A2' ? 1 : level === 'B1' || level === 'B2' ? 2 : 3;
    const inStage = GRAMMAR_RULES.filter((r) => r.stage === recStage);
    return inStage.find((r) => !rules[r.id]?.completed) ?? inStage[0] ?? GRAMMAR_RULES[0];
  }, [rules, state.placement?.level]);

  const groups = useMemo(() => {
    return STAGES.filter((s) => filter === 'all' || String(s.id) === filter).map((stage) => {
      const list = grammarByStage(stage.id).filter(() => true);
      const done = list.filter((r) => rules[r.id]?.completed).length;
      return { stage, list, done };
    });
  }, [filter, rules]);

  const filterOptions: Array<{ value: StageFilter; label: string; count: number }> = [
    { value: 'all', label: 'Все этапы', count: GRAMMAR_RULES.length },
    ...STAGES.map((s) => ({
      value: String(s.id) as StageFilter,
      label: `${s.levels[0]}–${s.levels[s.levels.length - 1]}`,
      count: grammarByStage(s.id).length,
    })),
  ];

  const recDone = Boolean(rules[recommended.id]?.completed);

  return (
    <div>
      <PageHeader
        eyebrow="Грамматика без воды"
        title="Правила и упражнения"
        description={`${GRAMMAR_RULES.length} ${plural(GRAMMAR_RULES.length, 'правило', 'правила', 'правил')} и ${stats.totalExercises} интерактивных упражнений: короткое объяснение, наглядная схема и ровно пять заданий с разбором каждой ошибки.`}
      />

      {/* ── Сводка ───────────────────────────────────────────────────────── */}
      <motion.div variants={staggerContainer} initial="hidden" animate="show" className="mb-5 grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        {[
          { label: 'Правил освоено', value: `${stats.completed} / ${stats.total}`, icon: BookOpenCheck, tone: 'bg-night text-accent' },
          { label: 'Общий прогресс', value: `${stats.percent}%`, icon: Target, tone: 'bg-accent/50 text-ink' },
          { label: 'Точность лучших попыток', value: stats.attempted ? `${stats.accuracy}%` : '—', icon: Sparkles, tone: 'bg-silver/12 text-silver' },
          { label: 'Упражнений в базе', value: `${stats.totalExercises}`, icon: SpellCheck, tone: 'bg-accent/25 text-accent ' },
        ].map((s) => {
          const Icon = s.icon;
          return (
            <motion.div key={s.label} variants={fadeUp} className="card flex items-center gap-3 p-4">
              <span className={cx('grid h-10 w-10 shrink-0 place-items-center rounded-2xl', s.tone)}>
                <Icon size={18} />
              </span>
              <div className="min-w-0">
                <p className="font-display text-[20px] font-semibold leading-none text-ink sm:text-[22px]">{s.value}</p>
                <p className="mt-1 text-[11.5px] font-bold leading-snug text-ink/60">{s.label}</p>
              </div>
            </motion.div>
          );
        })}
      </motion.div>

      {/* ── Рекомендуемое правило ────────────────────────────────────────── */}
      <motion.section
        variants={fadeUp}
        initial="hidden"
        animate="show"
        className="relative mb-6 overflow-hidden rounded-[30px] border border-white/10 bg-night/75 p-5 text-white shadow-card backdrop-blur-xl sm:p-7"
      >
        <div
          className="pointer-events-none absolute -right-16 -top-24 h-72 w-72 rounded-full opacity-25"
          style={{ background: 'radial-gradient(circle, rgb(var(--accent)) 0%, transparent 70%)' }}
          aria-hidden
        />
        <div className="relative flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start gap-4">
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-accent text-night">
              <Lightbulb size={23} />
            </span>
            <div className="min-w-0">
              <p className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-accent">
                {recDone ? 'Можно повторить' : 'Рекомендуем следующим'}
              </p>
              <div className="mt-1.5 flex flex-wrap items-center gap-2">
                <h2 className="text-balance font-display text-[20px] font-semibold leading-snug sm:text-[25px]">
                  {recommended.title}
                </h2>
                <Badge tone="dark">{recommended.level}</Badge>
              </div>
              <p className="mt-2 max-w-2xl text-[13.5px] leading-relaxed text-white/60">{recommended.tagline}</p>
            </div>
          </div>
          <Link
            to={`/grammar/${recommended.id}`}
            className="inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-2xl bg-accent px-5 text-[14px] font-extrabold text-night shadow-accent transition-transform duration-200 hover:scale-[1.02] active:scale-[0.98]"
          >
            {recDone ? <RotateCcw size={16} /> : <Play size={16} />}
            {recDone ? 'Повторить правило' : 'Открыть правило'}
            <ArrowRight size={16} />
          </Link>
        </div>
        <div className="relative mt-6 flex flex-wrap items-center gap-2">
          {['Объяснение простыми словами', 'Наглядная схема', 'Живые примеры', '5 упражнений с разбором'].map((t) => (
            <span key={t} className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.07] px-3 py-1.5 text-[12px] font-bold text-white/65">
              <CheckCircle2 size={13} className="text-accent" /> {t}
            </span>
          ))}
        </div>
      </motion.section>

      {/* ── Фильтр по этапам ─────────────────────────────────────────────── */}
      <motion.div variants={fadeUp} initial="hidden" animate="show" className="mb-5">
        <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
          {filterOptions.map((opt) => {
            const active = filter === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => setFilter(opt.value)}
                aria-pressed={active}
                className={cx(
                  'inline-flex shrink-0 items-center gap-2 rounded-2xl border-2 px-4 py-2.5 text-[13px] font-extrabold transition-colors duration-200',
                  active
                    ? 'border-ink bg-night text-white'
                    : 'border-transparent bg-surface text-ink/65 hover:border-ink/15 hover:text-ink',
                )}
              >
                {opt.label}
                <span
                  className={cx(
                    'rounded-full px-1.5 py-0.5 text-[10.5px] font-extrabold',
                    active ? 'bg-white/15 text-white/80' : 'bg-ink/[0.06] text-ink/60',
                  )}
                >
                  {opt.count}
                </span>
              </button>
            );
          })}
        </div>
      </motion.div>

      {/* ── Списки правил по этапам ──────────────────────────────────────── */}
      <div className="space-y-9">
        {groups.map(({ stage, list, done }) => {
          const accent = STAGE_ACCENT[stage.accent];
          return (
            <section key={stage.id}>
              <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
                <div className="flex items-center gap-3.5">
                  <span className={cx('grid h-11 w-11 shrink-0 place-items-center rounded-2xl font-display text-lg font-bold', accent.bg, accent.text)}>
                    {stage.id}
                  </span>
                  <div>
                    <p className="text-[10.5px] font-extrabold uppercase tracking-[0.18em] text-ink/65">{stage.eyebrow}</p>
                    <h2 className="mt-0.5 font-display text-[20px] font-semibold leading-tight text-ink sm:text-[23px]">{stage.title}</h2>
                  </div>
                </div>
                <div className="min-w-[180px] flex-1 sm:max-w-[240px]">
                  <div className="flex items-center justify-between text-[12px] font-extrabold text-ink/65">
                    <span>Освоено {done} из {list.length}</span>
                    <span>{Math.round((done / Math.max(1, list.length)) * 100)}%</span>
                  </div>
                  <ProgressBar
                    value={(done / Math.max(1, list.length)) * 100}
                    tone={stage.accent === 'violet' ? 'violet' : stage.accent === 'coral' ? 'coral' : 'lime'}
                    className="mt-2 h-2"
                    delay={0.1}
                  />
                </div>
              </div>

              <motion.div
                variants={staggerContainer}
                initial="hidden"
                whileInView="show"
                viewport={viewportOnce}
                className="grid gap-3.5 sm:grid-cols-2 xl:grid-cols-3"
              >
                {list.map((rule) => (
                  <RuleCard key={rule.id} rule={rule} progress={rules[rule.id]} />
                ))}
              </motion.div>
            </section>
          );
        })}
      </div>

      {/* ── Как устроен урок ─────────────────────────────────────────────── */}
      <motion.section
        variants={fadeUp}
        initial="hidden"
        whileInView="show"
        viewport={viewportOnce}
        className="mt-9 grid gap-3.5 rounded-[28px] border border-dashed border-white/15 bg-white/[0.04] p-5 sm:grid-cols-3 sm:p-6"
      >
        {[
          { icon: BookOpenCheck, title: '1. Короткая теория', text: 'Одно объяснение без терминов и наглядная схема-конструктор.' },
          { icon: Layers, title: '2. Живые примеры', text: 'Фразы с переводом и озвучкой — слышите, как конструкция звучит.' },
          { icon: Target, title: '3. Пять упражнений', text: 'Разбор после каждого ответа. 60% и выше — правило освоено.' },
        ].map((s) => {
          const Icon = s.icon;
          return (
            <div key={s.title} className="flex items-start gap-3">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-ink/[0.06] text-ink">
                <Icon size={18} />
              </span>
              <div>
                <p className="text-[13.5px] font-extrabold text-ink">{s.title}</p>
                <p className="mt-1 text-[12.5px] leading-relaxed text-ink/65">{s.text}</p>
              </div>
            </div>
          );
        })}
      </motion.section>
    </div>
  );
}

function RuleCard({ rule, progress }: { rule: GrammarRule; progress: { completed: boolean; bestScore: number; attempts: number } | undefined }) {
  const completed = Boolean(progress?.completed);
  const attempted = (progress?.attempts ?? 0) > 0;

  return (
    <motion.article variants={listItem} className="h-full">
      <Link
        to={`/grammar/${rule.id}`}
        className="card group flex h-full flex-col p-5 transition-colors duration-200 hover:border-ink/15"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge tone={LEVEL_TONES[rule.level]}>{rule.level}</Badge>
            <Badge tone="neutral" icon={<Clock3 size={11} />}>
              {rule.exercises.length} {plural(rule.exercises.length, 'упражнение', 'упражнения', 'упражнений')}
            </Badge>
          </div>
          {completed ? (
            <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-silver/12 px-2.5 py-1 text-[11px] font-extrabold text-silver ">
              <CheckCircle2 size={12} /> Освоено
            </span>
          ) : attempted ? (
            <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-accent/25 px-2.5 py-1 text-[11px] font-extrabold text-accent ">
              <Circle size={12} /> В процессе
            </span>
          ) : (
            <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-ink/[0.05] px-2.5 py-1 text-[11px] font-extrabold text-ink/60">
              <Circle size={12} /> Не начато
            </span>
          )}
        </div>

        <h3 className="mt-3.5 font-display text-[17px] font-semibold leading-snug text-ink">{rule.title}</h3>
        <p className="mt-1.5 text-[13px] leading-relaxed text-ink/65">{rule.tagline}</p>

        <div className="mt-4 flex flex-wrap gap-1.5">
          {rule.scheme.slice(0, 4).map((token, i) => (
            <span key={`${token}-${i}`} className="rounded-lg bg-paper px-2 py-1 text-[11.5px] font-extrabold text-ink/65">
              {token}
            </span>
          ))}
          {rule.scheme.length > 4 && <span className="px-1 py-1 text-[11.5px] font-bold text-ink/65">…</span>}
        </div>

        <div className="mt-auto flex items-center justify-between gap-3 pt-5">
          <span className="text-[12px] font-bold text-ink/60">
            {attempted ? `Лучший результат: ${progress?.bestScore ?? 0} / ${rule.exercises.length}` : '5 упражнений с разбором'}
          </span>
          <span className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-night px-3.5 text-[12.5px] font-extrabold text-white transition-transform duration-200 group-hover:translate-x-0.5">
            {completed ? 'Повторить' : attempted ? 'Продолжить' : 'Начать'}
            <ArrowRight size={14} className="text-accent" />
          </span>
        </div>
      </Link>
    </motion.article>
  );
}
