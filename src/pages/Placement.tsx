import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  BookText,
  CalendarDays,
  CheckCircle2,
  Clock,
  Headphones,
  Languages,
  Lightbulb,
  RotateCcw,
  SpellCheck,
  Target,
  Volume2,
  X,
  XCircle,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Badge, LEVEL_TONES } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { ProgressBar } from '../components/ui/ProgressBar';
import { RingProgress } from '../components/ui/RingProgress';
import { useSpeech } from '../hooks/useSpeech';
import { BLOCK_LABELS, getNextPlacementQuestion, shuffledOptions, computePlacementResult, SKILL_LABELS, answerPlacementQuestion } from '../lib/placement';
import { generatePlan, LEVEL_META, NEXT_LEVEL, SKILL_SHORT } from '../lib/plan';
import { EASE_OUT, fadeUp, staggerContainer } from '../lib/motion';
import { playSound } from '../lib/sound';
import { cx, plural } from '../lib/utils';
import { useProgress } from '../store/ProgressContext';
import type { CEFR, PlacementAnswer, PlacementBlock, PlacementResult, StudyPlan } from '../types';
import { PLACEMENT_TOTAL } from '../data/placement';

const BLOCK_ICONS: Record<PlacementBlock, typeof Languages> = {
  vocab: Languages,
  grammar: SpellCheck,
  context: BookText,
  listening: Headphones,
};

const BLOCK_PLAN: Array<{ key: string; label: string; icon: typeof Languages; text: string }> = [
  { key: 'vocab', label: 'Лексика', icon: Languages, text: '6 вопросов на понимание слов и выражений' },
  { key: 'grammar', label: 'Грамматика', icon: SpellCheck, text: '7 вопросов на времена и конструкции' },
  { key: 'context', label: 'Контекст и аудирование', icon: Headphones, text: '5 вопросов: смысл из контекста и на слух' },
];

const OPTION_LETTERS = ['A', 'B', 'C', 'D'];

function formatDateRu(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' });
  } catch {
    return iso;
  }
}

type Phase = 'intro' | 'test' | 'result';

export function PlacementPage() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { state, finishPlacement } = useProgress();
  const { speak, supported, stop } = useSpeech();

  const isRetake = state.onboarded;
  const wantsRetake = params.get('retake') === '1';

  const [phase, setPhase] = useState<Phase>('intro');
  const [answers, setAnswers] = useState<PlacementAnswer[]>([]);
  const [pending, setPending] = useState<PlacementAnswer | null>(null);
  const [selected, setSelected] = useState<number | null>(null);
  const [result, setResult] = useState<PlacementResult | null>(null);
  const [plan, setPlan] = useState<StudyPlan | null>(null);
  const [runId, setRunId] = useState(0);
  const pendingRef = useRef<PlacementAnswer | null>(null);

  const step = useMemo(() => getNextPlacementQuestion(answers), [answers]);
  const question = step?.question ?? null;
  const shuffled = useMemo(() => (question ? shuffledOptions(question) : null), [question?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const exitTarget = isRetake ? '/settings' : '/welcome';

  useEffect(() => {
    pendingRef.current = pending;
  }, [pending]);

  // Аудирование: озвучиваем фразу сразу при показе вопроса.
  useEffect(() => {
    if (phase !== 'test' || !question || question.block !== 'listening' || !supported) return undefined;
    const text = question.audioText ?? question.question;
    const timer = window.setTimeout(() => speak(text), 380);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, question?.id, supported]);

  useEffect(
    () => () => {
      stop();
    },
    [stop],
  );

  useEffect(() => {
    if (phase === 'result' || phase === 'intro') window.scrollTo({ top: 0, behavior: 'auto' });
  }, [phase]);

  const startTest = () => {
    setAnswers([]);
    setPending(null);
    setSelected(null);
    setResult(null);
    setPlan(null);
    setRunId((n) => n + 1);
    setPhase('test');
  };

  const choose = (idx: number) => {
    if (!question || !shuffled || pending) return;
    const isCorrect = idx === shuffled.correct;
    setSelected(idx);
    setPending(answerPlacementQuestion(question, isCorrect, idx));
    playSound(isCorrect ? 'correct' : 'wrong');
  };

  const proceed = () => {
    const current = pendingRef.current;
    if (!step || !current) return;
    const nextAnswers = [...answers, current];
    if (nextAnswers.length >= PLACEMENT_TOTAL || !getNextPlacementQuestion(nextAnswers)) {
      const res = computePlacementResult(nextAnswers);
      setResult(res);
      setPlan(generatePlan(res));
      setAnswers(nextAnswers);
      setPending(null);
      setPhase('result');
      playSound('success');
    } else {
      setAnswers(nextAnswers);
      setPending(null);
      setSelected(null);
    }
  };

  const retry = () => {
    setPhase('intro');
    setAnswers([]);
    setPending(null);
    setSelected(null);
    setResult(null);
    setPlan(null);
  };

  const saveAndGo = () => {
    if (!result || !plan) return;
    finishPlacement(result, plan);
    navigate('/', { replace: true });
  };

  const keepPlanAndGo = () => {
    if (!result) return;
    const currentPlan = state.plan;
    const merged: StudyPlan = {
      ...currentPlan,
      targetLevel:
        result.level === 'C1' ? 'C1' : (NEXT_LEVEL[result.level] as CEFR),
    };
    finishPlacement(result, merged);
    navigate('/', { replace: true });
  };

  // ── Экран 1: инструкция ────────────────────────────────────────────────
  if (phase === 'intro') {
    return (
      <div className="relative min-h-screen overflow-hidden bg-night text-white">
        <div
          className="pointer-events-none absolute -left-32 -top-32 h-[440px] w-[440px] rounded-full opacity-30"
          style={{ background: 'radial-gradient(circle, rgba(214,220,230,0.55) 0%, transparent 65%)' }}
          aria-hidden
        />
        <div
          className="pointer-events-none absolute -right-40 bottom-0 h-[480px] w-[480px] rounded-full opacity-25"
          style={{ background: 'radial-gradient(circle, rgba(160,168,182,0.8) 0%, transparent 65%)' }}
          aria-hidden
        />
        <div className="relative z-10 mx-auto w-full max-w-3xl px-5 py-8 sm:py-12">
          <button
            type="button"
            onClick={() => navigate(exitTarget)}
            className="inline-flex items-center gap-2 text-[13px] font-bold text-white/50 transition-colors hover:text-white"
          >
            <ArrowLeft size={16} /> {isRetake ? 'В настройки' : 'На главную'}
          </button>

          <motion.div variants={staggerContainer} initial="hidden" animate="show" className="mt-8">
            <motion.p variants={fadeUp} className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-lime">
              {wantsRetake || isRetake ? 'Повторная диагностика' : 'Первый шаг'}
            </motion.p>
            <motion.h1
              variants={fadeUp}
              className="mt-3 text-balance font-display text-[32px] font-semibold leading-[1.1] tracking-tight sm:text-[44px]"
            >
              Адаптивный тест на уровень
            </motion.h1>
            <motion.p variants={fadeUp} className="mt-4 max-w-2xl text-[15px] leading-relaxed text-white/60">
              {PLACEMENT_TOTAL} вопросов в трёх блоках. Тест адаптивный: после верного ответа следующий вопрос
              становится сложнее, после ошибки — проще. Так мы точнее находим ваш уровень и слабые места.
            </motion.p>

            {isRetake && state.placement && (
              <motion.div
                variants={fadeUp}
                className="mt-6 flex flex-wrap items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.05] px-4 py-3 text-[13px] font-semibold text-white/65"
              >
                <span>Текущий уровень:</span>
                <Badge tone={LEVEL_TONES[state.placement.level]}>{state.placement.level}</Badge>
                <span className="text-white/40">
                  от {formatDateRu(state.placement.date)} · {state.placement.score}%
                </span>
              </motion.div>
            )}

            <motion.div variants={staggerContainer} className="mt-8 grid gap-3 sm:grid-cols-3">
              {BLOCK_PLAN.map((b) => {
                const Icon = b.icon;
                return (
                  <motion.div
                    key={b.key}
                    variants={fadeUp}
                    className="rounded-3xl border border-white/[0.08] bg-white/[0.04] p-4"
                  >
                    <span className="grid h-10 w-10 place-items-center rounded-2xl bg-lime text-night">
                      <Icon size={19} />
                    </span>
                    <h3 className="mt-3.5 font-display text-[15px] font-semibold">{b.label}</h3>
                    <p className="mt-1 text-[12.5px] leading-relaxed text-white/50">{b.text}</p>
                  </motion.div>
                );
              })}
            </motion.div>

            <motion.div
              variants={fadeUp}
              className="mt-6 flex flex-col gap-2.5 rounded-3xl border border-lime/20 bg-lime/[0.07] p-5 text-[13.5px] leading-relaxed text-white/70"
            >
              <p className="flex items-start gap-2.5">
                <Lightbulb size={17} className="mt-0.5 shrink-0 text-lime" />
                Отвечайте честно и не пользуйтесь словарём — так результат будет полезным, а план — точным.
              </p>
              <p className="flex items-start gap-2.5">
                <Volume2 size={17} className="mt-0.5 shrink-0 text-lime" />
                В блоке аудирования фразы звучат через синтез речи браузера. Включите звук; фразу можно прослушать
                повторно или медленнее.
              </p>
              <p className="flex items-start gap-2.5">
                <Clock size={17} className="mt-0.5 shrink-0 text-lime" />В среднем тест занимает около 5 минут.
                Прервать и вернуться можно в любой момент — прогресс теста не сохраняется.
              </p>
            </motion.div>

            <motion.div variants={fadeUp} className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Button size="xl" variant="lime" accent onClick={startTest} iconRight={<ArrowRight size={18} />}>
                Начать тест
              </Button>
              <Button
                size="lg"
                variant="ghost"
                onClick={() => navigate(exitTarget)}
                className="border border-white/15 bg-white/[0.04] text-white hover:bg-white/10"
              >
                Позже
              </Button>
            </motion.div>
          </motion.div>
        </div>
      </div>
    );
  }

  // ── Экран 3: результат ─────────────────────────────────────────────────
  if (phase === 'result' && result && plan) {
    const meta = LEVEL_META[result.level];
    const skillOrder = ['vocab', 'grammar', 'receptive'] as const;

    return (
      <div className="min-h-screen bg-paper">
        <div className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 sm:py-10">
          <motion.div variants={staggerContainer} initial="hidden" animate="show" className="space-y-5">
            {/* Герой */}
            <motion.section
              variants={fadeUp}
              className="relative overflow-hidden rounded-[32px] bg-night p-6 text-white shadow-lift sm:p-9"
            >
              <div
                className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full opacity-30"
                style={{ background: 'radial-gradient(circle, rgb(var(--lime)) 0%, transparent 70%)' }}
                aria-hidden
              />
              <div className="relative grid items-center gap-8 lg:grid-cols-[1.25fr_0.75fr]">
                <div>
                  <p className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-lime">
                    {isRetake ? 'Новый результат теста' : 'Ваш стартовый уровень'}
                  </p>
                  <div className="mt-4 flex flex-wrap items-end gap-x-5 gap-y-2">
                    <span className="font-display text-[76px] font-semibold leading-[0.85] tracking-tight text-lime sm:text-[96px]">
                      {result.level}
                    </span>
                    <div className="pb-1">
                      <p className="font-display text-xl font-semibold sm:text-2xl">{meta.title}</p>
                      <p className="mt-1 text-[13px] font-semibold text-white/50">
                        {meta.words} · {meta.exam === '—' ? 'готовимся к экзамену позже' : meta.exam}
                      </p>
                    </div>
                  </div>
                  <p className="mt-5 max-w-xl text-[14.5px] leading-relaxed text-white/70">{result.summary}</p>
                  <div className="mt-5 flex flex-wrap gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.08] px-3 py-1.5 text-[12px] font-bold text-white/70">
                      <CheckCircle2 size={14} className="text-lime" />
                      Верно {result.correct} из {result.total}
                    </span>
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.08] px-3 py-1.5 text-[12px] font-bold text-white/70">
                      <Target size={14} className="text-lime" />
                      Сильная сторона: {SKILL_SHORT[result.strongest]}
                    </span>
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.08] px-3 py-1.5 text-[12px] font-bold text-white/70">
                      <Lightbulb size={14} className="text-lime" />
                      Точка роста: {SKILL_SHORT[result.weakest]}
                    </span>
                  </div>
                </div>
                <div className="flex justify-center lg:justify-end">
                  <RingProgress
                    value={result.score}
                    size={164}
                    stroke={12}
                    color="rgb(var(--lime))"
                    track="rgba(255,255,255,0.12)"
                  >
                    <span className="font-display text-[34px] font-semibold leading-none text-white">{result.score}%</span>
                    <span className="mt-1 text-[10.5px] font-extrabold uppercase tracking-[0.14em] text-white/45">
                      взвешенный балл
                    </span>
                  </RingProgress>
                </div>
              </div>
            </motion.section>

            <div className="grid gap-5 lg:grid-cols-[0.9fr_1.1fr]">
              {/* Навыки */}
              <motion.section variants={fadeUp} className="card p-6">
                <p className="eyebrow">Карта навыков</p>
                <h2 className="mt-1.5 font-display text-xl font-semibold text-ink">Где вы сильны, а где расти</h2>
                <div className="mt-6 space-y-5">
                  {skillOrder.map((skill) => {
                    const value = result.breakdown[skill];
                    const counts = result.counts[skill];
                    const tone = value >= 70 ? 'mint' : value >= 45 ? 'sun' : 'coral';
                    return (
                      <div key={skill}>
                        <div className="flex items-baseline justify-between gap-3">
                          <span className="text-[13.5px] font-extrabold text-ink">{SKILL_LABELS[skill]}</span>
                          <span className="text-[12.5px] font-bold text-ink/45">
                            {counts.correct} / {counts.total} · {value}%
                          </span>
                        </div>
                        <ProgressBar value={value} tone={tone} className="mt-2.5 h-2.5" delay={0.15} />
                        {skill === result.weakest && (
                          <p className="mt-1.5 text-[11.5px] font-bold text-coral">
                            С этого навыка начнём — план уже делает на него упор.
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
                <div className="mt-6 rounded-2xl bg-paper p-4 text-[12.5px] leading-relaxed text-ink/60">
                  <span className="font-extrabold text-ink">Как считается уровень.</span> Учитывается не только
                  количество верных ответов, но и сложность вопросов, на которые вы ответили. Поэтому 60% на сложных
                  вопросах может дать более высокий уровень, чем 80% на простых.
                </div>
              </motion.section>

              {/* План */}
              <motion.section variants={fadeUp} className="card flex flex-col p-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="eyebrow">Персональный план</p>
                    <h2 className="mt-1.5 font-display text-xl font-semibold text-ink">Ваш ритм на каждый день</h2>
                  </div>
                  <Badge tone="lime">Цель: {plan.targetLevel}</Badge>
                </div>

                <div className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                  {[
                    { icon: Clock, value: `${plan.recommendedMinutes} мин`, label: 'в день' },
                    { icon: Languages, value: `${plan.dailyNewWords}`, label: 'новых слов' },
                    { icon: RotateCcw, value: `${plan.dailyReviews}`, label: 'повторений' },
                    { icon: SpellCheck, value: `${plan.dailyRules}`, label: plural(plan.dailyRules, 'правило', 'правила', 'правил') },
                  ].map((item) => {
                    const Icon = item.icon;
                    return (
                      <div key={item.label} className="rounded-2xl bg-paper p-3.5">
                        <Icon size={17} className="text-ink/45" />
                        <p className="mt-2.5 font-display text-[19px] font-semibold leading-none text-ink">{item.value}</p>
                        <p className="mt-1.5 text-[11.5px] font-bold text-ink/45">{item.label}</p>
                      </div>
                    );
                  })}
                </div>

                <p className="mt-4 text-[13.5px] leading-relaxed text-ink/65">{plan.rationale}</p>

                <ul className="mt-4 space-y-2">
                  {plan.focus.map((f) => (
                    <li key={f} className="flex items-start gap-2 text-[13px] font-semibold leading-snug text-ink/75">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-lime" />
                      {f}
                    </li>
                  ))}
                </ul>

                <div className="mt-5 flex items-center gap-2 rounded-2xl bg-paper px-4 py-3 text-[12.5px] font-semibold text-ink/60">
                  <CalendarDays size={16} className="shrink-0 text-ink/45" />
                  {plan.daysPerWeek} {plural(plan.daysPerWeek, 'день', 'дня', 'дней')} в неделю · цель{' '}
                  {result.level === 'C1' ? 'C1 (шлифуем мастерство)' : `следующего уровня ${plan.targetLevel}`} ·{' '}
                  {plan.milestones.length} {plural(plan.milestones.length, 'этап', 'этапа', 'этапов')} в плане.
                </div>

                <div className="mt-6 flex flex-col gap-2.5 border-t border-ink/[0.06] pt-5">
                  <Button
                    size="lg"
                    variant="primary"
                    full
                    onClick={saveAndGo}
                    iconRight={<ArrowRight size={18} />}
                  >
                    {isRetake ? 'Сохранить результат и обновить план' : 'Начать учиться'}
                  </Button>
                  {isRetake && (
                    <Button size="md" variant="outline" full onClick={keepPlanAndGo}>
                      Сохранить результат, оставить мой план
                    </Button>
                  )}
                  <Button size="sm" variant="ghost" onClick={retry} icon={<RotateCcw size={14} />}>
                    Пройти тест ещё раз
                  </Button>
                </div>
              </motion.section>
            </div>

            <p className="pb-4 text-center text-[12px] font-semibold text-ink/35">
              План и уровень всегда можно изменить в разделах «Мой план» и «Настройки».
            </p>
          </motion.div>
        </div>
      </div>
    );
  }

  // ── Экран 2: вопрос ────────────────────────────────────────────────────
  if (!step || !question || !shuffled) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-paper px-4">
        <div className="card max-w-md p-8 text-center">
          <h1 className="font-display text-xl font-semibold">Не удалось загрузить вопрос</h1>
          <p className="mt-2 text-sm text-ink/55">Попробуйте начать тест заново.</p>
          <Button className="mt-5" onClick={retry}>
            К началу теста
          </Button>
        </div>
      </div>
    );
  }

  const BlockIcon = BLOCK_ICONS[step.block];
  const isListening = question.block === 'listening';
  const isLast = step.index + 1 >= step.total;
  const correctIdx = shuffled.correct;
  const pendingChosen = pending?.chosen ?? selected;
  const isCorrectAnswer = pending?.correct ?? false;
  const progress = (step.index / step.total) * 100;

  return (
    <div className="min-h-screen bg-paper">
      <div className="mx-auto flex min-h-screen w-full max-w-3xl flex-col px-4 py-5 sm:px-6 sm:py-7">
        {/* Верхняя панель */}
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              stop();
              navigate(exitTarget);
            }}
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-ink/10 bg-surface px-3.5 text-[12.5px] font-bold text-ink/60 transition-colors hover:text-ink"
          >
            <X size={15} /> Выйти
          </button>
          <span className="text-[12.5px] font-extrabold text-ink/55">
            Вопрос {step.index + 1} <span className="text-ink/30">/ {step.total}</span>
          </span>
        </div>

        <div className="mt-4">
          <ProgressBar value={progress} tone="ink" className="h-2" />
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
          <Badge tone="dark" icon={<BlockIcon size={13} />}>
            {BLOCK_LABELS[step.block]} · {step.blockIndex + 1} из {step.blockTotal}
          </Badge>
          <div className="flex items-center gap-1.5" title="Адаптивная сложность вопроса">
            <span className="text-[11px] font-extrabold uppercase tracking-wide text-ink/35">Сложность</span>
            {[1, 2, 3, 4, 5].map((n) => (
              <span
                key={n}
                className={cx('h-1.5 w-4 rounded-full', n <= step.targetLevel ? 'bg-violet' : 'bg-ink/10')}
              />
            ))}
          </div>
        </div>

        {/* Карточка вопроса */}
        <div className="mt-5 flex-1">
          <AnimatePresence mode="wait">
            <motion.div
              key={`${runId}-${question.id}`}
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.32, ease: EASE_OUT }}
              className="card p-5 sm:p-7"
            >
              {isListening && (
                <div className="mb-5 rounded-3xl bg-night p-5 text-white sm:p-6">
                  <div className="flex flex-col items-center gap-4 text-center">
                    <button
                      type="button"
                      onClick={() => {
                        playSound('click');
                        speak(question.audioText ?? question.question);
                      }}
                      disabled={!supported}
                      className="group inline-flex items-center gap-3 rounded-full bg-lime px-5 py-3 text-[14px] font-extrabold text-night shadow-lime transition-transform duration-200 hover:scale-[1.03] active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <span className="relative grid h-9 w-9 place-items-center rounded-full bg-night text-lime">
                        <Volume2 size={18} />
                      </span>
                      Прослушать фразу
                    </button>
                    <div className="flex flex-wrap items-center justify-center gap-2">
                      <button
                        type="button"
                        onClick={() => speak(question.audioText ?? question.question, { rate: 0.6 })}
                        disabled={!supported}
                        className="rounded-full border border-white/15 bg-white/[0.06] px-3.5 py-1.5 text-[12px] font-bold text-white/75 transition-colors hover:bg-white/10 disabled:opacity-40"
                      >
                        🐢 Медленнее · 0.6x
                      </button>
                      <button
                        type="button"
                        onClick={() => speak(question.audioText ?? question.question, { rate: 0.8 })}
                        disabled={!supported}
                        className="rounded-full border border-white/15 bg-white/[0.06] px-3.5 py-1.5 text-[12px] font-bold text-white/75 transition-colors hover:bg-white/10 disabled:opacity-40"
                      >
                        Медленнее · 0.8x
                      </button>
                    </div>
                    {!supported && (
                      <p className="rounded-2xl bg-white/[0.08] px-4 py-2.5 text-[13px] font-medium italic text-white/80">
                        Синтез речи недоступен в этом браузере. Фраза для самопроверки: “{question.audioText}”
                      </p>
                    )}
                  </div>
                </div>
              )}

              <h1 className="text-balance font-display text-[20px] font-semibold leading-snug text-ink sm:text-[24px]">
                {question.question}
              </h1>

              <div className="mt-6 grid gap-2.5">
                {shuffled.options.map((option, idx) => {
                  const chosen = pendingChosen === idx;
                  const showCorrect = Boolean(pending) && idx === correctIdx;
                  const showWrong = Boolean(pending) && chosen && idx !== correctIdx;
                  return (
                    <motion.button
                      key={`${question.id}-${idx}`}
                      type="button"
                      disabled={Boolean(pending)}
                      whileHover={pending ? undefined : { scale: 1.008 }}
                      whileTap={pending ? undefined : { scale: 0.992 }}
                      onClick={() => choose(idx)}
                      className={cx(
                        'flex w-full items-center gap-3 rounded-2xl border-2 px-4 py-3.5 text-left text-[14.5px] font-semibold leading-snug transition-colors duration-200',
                        showCorrect && 'border-emerald-500 bg-emerald-500/10 text-ink font-bold dark:border-emerald-400/70 dark:bg-emerald-400/15',
                        showWrong && 'border-rose-400 bg-rose-50 text-rose-800 line-through decoration-rose-500/70 dark:border-rose-400/60 dark:bg-rose-500/15 dark:text-rose-200',
                        !pending && 'border-ink/[0.07] bg-surface text-ink hover:border-ink/25 hover:bg-cream',
                        pending && !showCorrect && !showWrong && 'border-ink/[0.08] bg-surface text-ink/55',
                      )}
                    >
                      <span
                        className={cx(
                          'grid h-8 w-8 shrink-0 place-items-center rounded-xl text-[12.5px] font-extrabold',
                          showCorrect && 'bg-mint text-white',
                          showWrong && 'bg-rose-400 text-white',
                          !showCorrect && !showWrong && (chosen ? 'bg-night text-white' : 'bg-ink/[0.06] text-ink/55'),
                        )}
                      >
                        {showCorrect ? <CheckCircle2 size={17} /> : showWrong ? <XCircle size={17} /> : OPTION_LETTERS[idx]}
                      </span>
                      <span className="min-w-0 flex-1">{option}</span>
                    </motion.button>
                  );
                })}
              </div>

              {/* Обратная связь */}
              <AnimatePresence initial={false}>
                {pending && (
                  <motion.div
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.25 }}
                    className={cx(
                      'mt-5 rounded-2xl border px-4 py-3.5',
                      isCorrectAnswer ? 'border-mint/40 bg-mint/[0.08]' : 'border-coral/40 bg-coral/[0.08]',
                    )}
                  >
                    <p className={cx('text-[13.5px] font-extrabold', isCorrectAnswer ? 'text-[#15805a] dark:text-[#A9C9DE]' : 'text-[#b3442a] dark:text-[#C7D2E6]')}>
                      {isCorrectAnswer ? 'Верно! Идём дальше.' : 'Не совсем. Правильный ответ подсвечен зелёным.'}
                    </p>
                    <p className="mt-1.5 text-[13px] leading-relaxed text-ink/70">{question.explanation}</p>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Нижняя панель */}
        <div className="mt-5 flex items-center justify-between gap-3 pb-2">
          <p className="hidden text-[12px] font-semibold text-ink/35 sm:block">
            {pending ? 'Прочитайте разбор и продолжайте' : 'Выберите один вариант ответа'}
          </p>
          <Button
            size="lg"
            variant={pending ? 'primary' : 'soft'}
            disabled={!pending}
            onClick={proceed}
            iconRight={isLast ? <CheckCircle2 size={18} /> : <ArrowRight size={18} />}
            className="ml-auto"
          >
            {isLast ? 'Показать результат' : 'Следующий вопрос'}
          </Button>
        </div>
      </div>
    </div>
  );
}
