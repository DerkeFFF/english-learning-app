import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  BookOpenCheck,
  CheckCircle2,
  ChevronRight,
  CircleHelp,
  Lightbulb,
  PartyPopper,
  RotateCcw,
  Sparkles,
  Target,
  XCircle,
} from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { SpeakButton } from '../components/SpeakButton';
import { Badge, LEVEL_TONES } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { ProgressBar } from '../components/ui/ProgressBar';
import { RingProgress } from '../components/ui/RingProgress';
import { GRAMMAR_MAP, GRAMMAR_RULES } from '../data/grammar';
import { EASE_OUT, fadeUp, staggerContainer } from '../lib/motion';
import { playSound } from '../lib/sound';
import { cx, plural, shuffle } from '../lib/utils';
import { useProgress } from '../store/ProgressContext';
import type { GrammarRule } from '../types';

const OPTION_LETTERS = ['A', 'B', 'C', 'D', 'E'];

interface PreparedExercise {
  options: string[];
  correct: number;
}

function prepareExercises(rule: GrammarRule): PreparedExercise[] {
  return rule.exercises.map((ex) => {
    const indexed = ex.options.map((text, index) => ({ text, index }));
    const mixed = shuffle(indexed);
    const options = mixed.map((o) => o.text);
    const correct = mixed.findIndex((o) => o.index === ex.correct);
    return { options, correct };
  });
}

export function GrammarLessonPage() {
  const { ruleId } = useParams<{ ruleId: string }>();
  const navigate = useNavigate();
  const { state, completeRule } = useProgress();

  const rule = ruleId ? GRAMMAR_MAP[ruleId] : undefined;

  if (!rule) {
    return (
      <div className="mx-auto max-w-xl">
        <div className="card p-8 text-center">
          <span className="mx-auto grid h-14 w-14 place-items-center rounded-3xl bg-ink/[0.05] text-ink/40">
            <CircleHelp size={26} />
          </span>
          <h1 className="mt-4 font-display text-xl font-semibold text-ink">Правило не найдено</h1>
          <p className="mt-2 text-[13.5px] leading-relaxed text-ink/55">
            Возможно, ссылка устарела. Вернитесь к списку правил и выберите нужное.
          </p>
          <Button className="mt-5" variant="primary" onClick={() => navigate('/grammar')}>
            К списку правил
          </Button>
        </div>
      </div>
    );
  }

  return <LessonRunner key={rule.id} rule={rule} progress={state.rules[rule.id]} completeRule={completeRule} />;
}

function LessonRunner({
  rule,
  progress,
  completeRule,
}: {
  rule: GrammarRule;
  progress: { completed: boolean; bestScore: number; attempts: number } | undefined;
  completeRule: (ruleId: string, correct: number, total: number) => { passed: boolean; firstTime: boolean };
}) {
  const navigate = useNavigate();
  const [prepared] = useState<PreparedExercise[]>(() => prepareExercises(rule));
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [answers, setAnswers] = useState<boolean[]>([]);
  const [finished, setFinished] = useState(false);
  const [result, setResult] = useState<{ passed: boolean; firstTime: boolean } | null>(null);
  const quizRef = useRef<HTMLDivElement | null>(null);
  const finishedRef = useRef(false);

  const total = rule.exercises.length;
  const current = prepared[index];
  const exercise = rule.exercises[index];
  const answered = selected !== null;
  const isCorrect = answered && selected === current.correct;
  const correctCount = answers.filter(Boolean).length;
  const progressPct = finished ? 100 : Math.round((index / total) * 100);

  const nextRuleIndex = useMemo(() => GRAMMAR_RULES.findIndex((r) => r.id === rule.id), [rule.id]);
  const nextRule = GRAMMAR_RULES[(nextRuleIndex + 1) % GRAMMAR_RULES.length];

  const choose = (optionIdx: number) => {
    if (answered || finished) return;
    const ok = optionIdx === current.correct;
    setSelected(optionIdx);
    setAnswers((prev) => [...prev, ok]);
    playSound(ok ? 'correct' : 'wrong');
  };

  const proceed = () => {
    if (!answered || finishedRef.current) return;
    if (index + 1 >= total) {
      finishedRef.current = true;
      const finals = [...answers];
      const finalCorrect = finals.filter(Boolean).length;
      const outcome = completeRule(rule.id, finalCorrect, total);
      setResult(outcome);
      setFinished(true);
      if (outcome.passed) playSound('success');
      window.setTimeout(() => {
        quizRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 60);
    } else {
      setIndex((i) => i + 1);
      setSelected(null);
    }
  };

  const restart = () => {
    finishedRef.current = false;
    setIndex(0);
    setSelected(null);
    setAnswers([]);
    setFinished(false);
    setResult(null);
    window.setTimeout(() => {
      quizRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
  };

  const scrollToQuiz = () => {
    quizRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const finalCorrect = result ? answers.filter(Boolean).length : 0;
  const finalPercent = result ? Math.round((finalCorrect / Math.max(1, total)) * 100) : 0;

  return (
    <div className="mx-auto max-w-4xl">
      {/* ── Верхняя навигация ────────────────────────────────────────────── */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/grammar"
          className="inline-flex h-10 items-center gap-2 rounded-full border border-ink/10 bg-surface px-4 text-[13px] font-bold text-ink/65 transition-colors hover:text-ink"
        >
          <ArrowLeft size={16} /> Все правила
        </Link>
        <div className="flex items-center gap-2 text-[12px] font-extrabold text-ink/45">
          <span>Грамматика</span>
          <ChevronRight size={13} />
          <span className="text-ink/70">Этап {rule.stage}</span>
          <ChevronRight size={13} />
          <span className="text-ink/70">{rule.level}</span>
        </div>
      </div>

      {/* ── Теория ───────────────────────────────────────────────────────── */}
      <motion.article variants={staggerContainer} initial="hidden" animate="show" className="card mt-4 overflow-hidden">
        <div className="relative overflow-hidden bg-night p-6 text-white sm:p-8">
          <div
            className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full opacity-25"
            style={{ background: 'radial-gradient(circle, rgb(var(--violet)) 0%, transparent 70%)' }}
            aria-hidden
          />
          <motion.div variants={fadeUp} className="relative flex flex-wrap items-center gap-2">
            <Badge tone={LEVEL_TONES[rule.level]}>{rule.level}</Badge>
            <Badge tone="lime" icon={<BookOpenCheck size={12} />}>
              Этап {rule.stage}
            </Badge>
            {progress?.completed && (
              <Badge tone="mint" icon={<CheckCircle2 size={12} />}>
                Освоено · лучший результат {progress.bestScore}/{total}
              </Badge>
            )}
          </motion.div>
          <motion.h1
            variants={fadeUp}
            className="relative mt-4 text-balance font-display text-[28px] font-semibold leading-[1.12] tracking-tight sm:text-[36px]"
          >
            {rule.title}
          </motion.h1>
          <motion.p variants={fadeUp} className="relative mt-2.5 text-[15px] font-medium text-white/60">
            {rule.tagline}
          </motion.p>
        </div>

        <div className="space-y-7 p-5 sm:p-8">
          {/* Объяснение */}
          <motion.section variants={fadeUp}>
            <p className="eyebrow">Объяснение без воды</p>
            <p className="mt-2.5 text-[15.5px] leading-[1.75] text-ink/80">{rule.explanation}</p>
          </motion.section>

          {/* Схема */}
          <motion.section variants={fadeUp}>
            <p className="eyebrow">Схема</p>
            <div className="mt-3 flex flex-wrap items-center gap-2 rounded-3xl bg-paper p-4 sm:p-5">
              {rule.scheme.map((token, i) => (
                <span key={`${token}-${i}`} className="flex items-center gap-2">
                  {i > 0 && <ArrowRight size={16} className="shrink-0 text-ink/25" aria-hidden />}
                  <span
                    className={cx(
                      'rounded-xl px-3 py-2 font-display text-[14px] font-semibold leading-none sm:text-[16px]',
                      i === 0
                        ? 'bg-night text-lime'
                        : /[.!?]$/.test(token)
                          ? 'bg-surface text-ink/60'
                          : 'bg-surface text-ink shadow-soft',
                    )}
                  >
                    {token}
                  </span>
                </span>
              ))}
            </div>
            <p className="mt-2 text-[12px] font-semibold text-ink/40">
              Схема показывает порядок слов: подлежащее → глагол → остальное. Подставьте свои слова в каждый блок.
            </p>
          </motion.section>

          {/* Примеры */}
          <motion.section variants={fadeUp}>
            <p className="eyebrow">Примеры</p>
            <ul className="mt-3 space-y-2.5">
              {rule.examples.map((ex, i) => (
                <li key={i} className="flex items-start gap-3 rounded-2xl bg-surface p-3.5 shadow-soft sm:p-4">
                  <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-lg bg-lime/50 text-[11px] font-extrabold text-ink">
                    {i + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[15px] font-bold leading-snug text-ink">{ex.en}</p>
                    <p className="mt-1 text-[13px] leading-snug text-ink/50">{ex.ru}</p>
                  </div>
                  <SpeakButton text={ex.en} size="sm" variant="soft" />
                </li>
              ))}
            </ul>
          </motion.section>

          {/* Подсказка */}
          <motion.aside
            variants={fadeUp}
            className="flex items-start gap-3 rounded-3xl border border-sun/60 bg-sun/20 p-4 sm:p-5"
          >
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-2xl bg-sun text-night">
              <Lightbulb size={18} />
            </span>
            <div>
              <p className="text-[13px] font-extrabold uppercase tracking-wide text-[#6b4d00] dark:text-[#D5DEEE]">Запомните</p>
              <p className="mt-1 text-[14px] font-medium leading-relaxed text-ink/80">{rule.tip}</p>
            </div>
          </motion.aside>

          <motion.div variants={fadeUp} className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-[13px] font-semibold text-ink/50">
              Теория короткая — теперь закрепим её на практике: {total} {plural(total, 'упражнение', 'упражнения', 'упражнений')}.
            </p>
            <Button variant="primary" size="lg" onClick={scrollToQuiz} iconRight={<ArrowRight size={17} />}>
              Перейти к упражнениям
            </Button>
          </motion.div>
        </div>
      </motion.article>

      {/* ── Упражнения ───────────────────────────────────────────────────── */}
      <div ref={quizRef} className="scroll-mt-24 pt-7">
        {finished && result ? (
          <motion.section
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, ease: EASE_OUT }}
            className="card overflow-hidden"
          >
            <div className="relative overflow-hidden bg-night p-6 text-white sm:p-8">
              <div
                className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full opacity-30"
                style={{ background: 'radial-gradient(circle, rgb(var(--lime)) 0%, transparent 70%)' }}
                aria-hidden
              />
              <div className="relative flex flex-col items-center gap-6 sm:flex-row sm:justify-between">
                <div className="text-center sm:text-left">
                  <p className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-lime">Упражнения завершены</p>
                  <h2 className="mt-2 text-balance font-display text-[26px] font-semibold leading-tight sm:text-[32px]">
                    {result.passed ? 'Правило освоено!' : 'Почти получилось'}
                  </h2>
                  <p className="mt-2.5 max-w-lg text-[14px] leading-relaxed text-white/60">
                    {result.passed
                      ? `Верно ${finalCorrect} из ${total}. ${result.firstTime ? 'Правило засчитано как освоенное, а в дневную цель добавлено +1 правило.' : 'Отличное повторение — прогресс по правилу обновлён.'}`
                      : `Верно ${finalCorrect} из ${total}. Для освоения нужно хотя бы ${Math.ceil(total * 0.6)} ${plural(Math.ceil(total * 0.6), 'верный ответ', 'верных ответа', 'верных ответов')}. Перечитайте объяснение и попробуйте снова — упражнения идут в новом порядке.`}
                  </p>
                </div>
                <RingProgress
                  value={finalPercent}
                  size={136}
                  stroke={11}
                  color={result.passed ? 'rgb(var(--lime))' : 'rgb(var(--coral))'}
                  track="rgba(255,255,255,0.12)"
                >
                  <span className="font-display text-[30px] font-semibold leading-none text-white">{finalPercent}%</span>
                  <span className="mt-1 text-[10px] font-extrabold uppercase tracking-[0.14em] text-white/45">точность</span>
                </RingProgress>
              </div>
            </div>

            <div className="p-5 sm:p-7">
              <div className="flex flex-wrap gap-2">
                {answers.map((ok, i) => (
                  <span
                    key={i}
                    className={cx(
                      'inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[12px] font-extrabold',
                      ok ? 'bg-mint/12 text-[#15805a] dark:text-[#A9C9DE]' : 'bg-coral/12 text-[#b3442a] dark:text-[#C7D2E6]',
                    )}
                  >
                    {ok ? <CheckCircle2 size={13} /> : <XCircle size={13} />}
                    №{i + 1}
                  </span>
                ))}
              </div>

              <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
                <Button variant="primary" onClick={restart} icon={<RotateCcw size={16} />} className="flex-1">
                  Пройти ещё раз
                </Button>
                <Button variant="outline" onClick={() => navigate('/grammar')} className="flex-1">
                  К списку правил
                </Button>
                <Button
                  variant="ghost"
                  onClick={() => navigate(`/grammar/${nextRule.id}`)}
                  iconRight={<ArrowRight size={15} />}
                >
                  Следующее правило
                </Button>
              </div>
            </div>
          </motion.section>
        ) : (
          <section>
            <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="eyebrow">Практика</p>
                <h2 className="mt-1.5 font-display text-[22px] font-semibold leading-tight text-ink sm:text-[26px]">
                  5 упражнений с разбором
                </h2>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-[12.5px] font-extrabold text-ink/50">
                  Верно: {correctCount} из {answers.length}
                </span>
                <span className="rounded-full bg-night px-3.5 py-1.5 text-[12.5px] font-extrabold text-lime">
                  {index + 1} / {total}
                </span>
              </div>
            </div>
            <ProgressBar value={progressPct} tone="violet" className="mb-4 h-2" />

            <AnimatePresence mode="wait">
              <motion.div
                key={`${rule.id}-${index}-${answers.length === 0 ? 'fresh' : 'run'}`}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.3, ease: EASE_OUT }}
                className="card p-5 sm:p-7"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone="violet" icon={<Target size={12} />}>
                    Упражнение {index + 1}
                  </Badge>
                  {progress?.completed && (
                    <Badge tone="mint" icon={<Sparkles size={12} />}>
                      Повторение
                    </Badge>
                  )}
                </div>

                <h3 className="mt-4 text-balance font-display text-[20px] font-semibold leading-snug text-ink sm:text-[24px]">
                  {exercise.question}
                </h3>

                <div className="mt-6 grid gap-2.5">
                  {current.options.map((option, idx) => {
                    const chosen = selected === idx;
                    const showCorrect = answered && idx === current.correct;
                    const showWrong = answered && chosen && idx !== current.correct;
                    return (
                      <motion.button
                        key={`${option}-${idx}`}
                        type="button"
                        disabled={answered}
                        whileHover={answered ? undefined : { scale: 1.008 }}
                        whileTap={answered ? undefined : { scale: 0.992 }}
                        onClick={() => choose(idx)}
                        className={cx(
                          'flex w-full items-center gap-3 rounded-2xl border-2 px-4 py-3.5 text-left text-[15px] font-semibold leading-snug transition-colors duration-200',
                          showCorrect && 'border-emerald-500 bg-emerald-500/10 text-ink font-bold dark:border-emerald-400/70 dark:bg-emerald-400/15',
                          showWrong && 'border-rose-400 bg-rose-50 text-rose-800 line-through decoration-rose-500/70 dark:border-rose-400/60 dark:bg-rose-500/15 dark:text-rose-200',
                          !answered && 'border-ink/[0.07] bg-surface text-ink hover:border-ink/25 hover:bg-cream',
                          answered && !showCorrect && !showWrong && 'border-ink/[0.08] bg-surface text-ink/55',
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

                <AnimatePresence initial={false}>
                  {answered && (
                    <motion.div
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.25 }}
                      className={cx(
                        'mt-5 rounded-2xl border px-4 py-3.5',
                        isCorrect ? 'border-mint/40 bg-mint/[0.08]' : 'border-coral/40 bg-coral/[0.08]',
                      )}
                    >
                      <p className={cx('text-[13.5px] font-extrabold', isCorrect ? 'text-[#15805a] dark:text-[#A9C9DE]' : 'text-[#b3442a] dark:text-[#C7D2E6]')}>
                        {isCorrect ? 'Верно!' : 'Не совсем. Правильный ответ подсвечен зелёным.'}
                      </p>
                      <p className="mt-1.5 text-[13.5px] leading-relaxed text-ink/70">{exercise.explanation}</p>
                    </motion.div>
                  )}
                </AnimatePresence>

                <div className="mt-6 flex items-center justify-end">
                  <Button
                    variant={answered ? 'primary' : 'soft'}
                    size="lg"
                    disabled={!answered}
                    onClick={proceed}
                    iconRight={index + 1 >= total ? <PartyPopper size={17} /> : <ArrowRight size={17} />}
                  >
                    {index + 1 >= total ? 'Показать результат' : 'Следующее упражнение'}
                  </Button>
                </div>
              </motion.div>
            </AnimatePresence>

            <p className="mt-4 text-center text-[12px] font-semibold text-ink/40">
              Правило засчитывается как освоенное при {Math.ceil(total * 0.6)} и более верных ответах из {total}.
            </p>
          </section>
        )}
      </div>
    </div>
  );
}
