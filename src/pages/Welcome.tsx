import { motion } from 'framer-motion';
import {
  ArrowRight,
  BookOpenCheck,
  BrainCircuit,
  CheckCircle2,
  Gauge,
  GraduationCap,
  Layers,
  ShieldCheck,
  Sparkles,
  Target,
} from 'lucide-react';
import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '../components/ui/Button';
import { GRAMMAR_RULES } from '../data/grammar';
import { READING_PASSAGES } from '../data/exam';
import { MODULES, STAGES, STAGE_ACCENT } from '../data/stages';
import { WORDS } from '../data/words';
import { fadeUp, staggerContainer, viewportOnce } from '../lib/motion';
import { plural } from '../lib/utils';

const FEATURES = [
  {
    icon: Gauge,
    tone: 'bg-lime text-ink',
    title: 'Адаптивный старт',
    text: '18 вопросов в трёх блоках: лексика, грамматика и контекст с аудированием. Сложность подстраивается под каждый ответ, а в конце — точный уровень CEFR и карта пробелов.',
    tag: '≈ 5 минут',
  },
  {
    icon: Target,
    tone: 'bg-violet text-white',
    title: 'Личный план, а не шаблон',
    text: 'Норма новых слов, повторений и правил в день, дни в неделю, цель и срок её достижения. План учитывает слабый навык, а вы можете менять его вручную.',
    tag: 'Гибкие настройки',
  },
  {
    icon: Layers,
    tone: 'bg-coral text-white',
    title: 'Карточки с 3D-переворотом',
    text: 'Для базы — картинка или иллюстрация, перевод и простые примеры. Для высоких уровней — определение на английском, синонимы и академические коллокации. Интервалы считает SM-2.',
    tag: 'SM-2',
  },
  {
    icon: BrainCircuit,
    tone: 'bg-sky text-white',
    title: 'Мини-игры и аудирование',
    text: 'Перевод по картинке, сборка слова из букв и понимание на слух. Четыре голосовых профиля (US / UK, женский / мужской) и три скорости речи.',
    tag: 'Web Speech API',
  },
  {
    icon: BookOpenCheck,
    tone: 'bg-sun text-ink',
    title: 'Грамматика без воды',
    text: 'Короткое объяснение, наглядная схема, живые примеры и ровно 5 интерактивных упражнений с разбором каждой ошибки. Никаких простыней текста.',
    tag: '5 упражнений',
  },
  {
    icon: GraduationCap,
    tone: 'bg-mint text-white',
    title: 'IELTS Academic & TOEFL iBT',
    text: 'Тренажёр академической лексики, Reading с пропусками в формате банка слов, апгрейд простых фраз до Writing Band 7+ и банк фраз для Speaking.',
    tag: 'Exam prep',
  },
];

const STEPS = [
  { n: '01', title: 'Пройди тест', text: 'Узнай уровень и сильные стороны.' },
  { n: '02', title: 'Получи план', text: 'Слова, повторения и правила на каждый день.' },
  { n: '03', title: 'Занимайся по 15–40 минут', text: 'Карточки, игры, грамматика и экзамен.' },
  { n: '04', title: 'Держи серию', text: 'Прогресс растёт сам — без зубрёжки.' },
];

export function WelcomePage() {
  const navigate = useNavigate();

  const totals = useMemo(() => {
    const stageCounts = STAGES.map((s) => ({
      stage: s,
      words: WORDS.filter((w) => w.stage === s.id).length,
      modules: MODULES.filter((m) => m.stage === s.id).length,
    }));
    return {
      words: WORDS.length,
      rules: GRAMMAR_RULES.length,
      exercises: GRAMMAR_RULES.reduce((sum, r) => sum + r.exercises.length, 0),
      readings: READING_PASSAGES.length,
      stageCounts,
    };
  }, []);

  const scrollToProgram = () => {
    document.getElementById('program')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="relative min-h-screen overflow-hidden bg-ink text-white">
      {/* Декоративный фон: только статичные слои и лёгкие transform-анимации */}
      <div
        className="pointer-events-none absolute -left-40 -top-40 h-[520px] w-[520px] rounded-full opacity-40"
        style={{ background: 'radial-gradient(circle, rgba(201,242,107,0.5) 0%, transparent 65%)' }}
        aria-hidden
      />
      <div
        className="pointer-events-none absolute -right-48 top-24 h-[560px] w-[560px] rounded-full opacity-30"
        style={{ background: 'radial-gradient(circle, rgba(108,92,231,0.75) 0%, transparent 65%)' }}
        aria-hidden
      />
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.07]"
        style={{
          backgroundImage: 'radial-gradient(rgba(255,255,255,0.9) 1px, transparent 1px)',
          backgroundSize: '26px 26px',
        }}
        aria-hidden
      />

      <div className="relative z-10 mx-auto w-full max-w-6xl px-5 pb-16 pt-6 sm:px-8 lg:pt-8">
        {/* ── Шапка ──────────────────────────────────────────────────────── */}
        <header className="flex items-center justify-between">
          <div className="inline-flex items-center gap-2.5">
            <span className="grid h-10 w-10 place-items-center rounded-2xl bg-lime font-display text-xl font-bold text-ink shadow-lime">
              F
            </span>
            <span className="font-display text-xl font-semibold tracking-tight">fluenta</span>
          </div>
          <span className="hidden items-center gap-2 rounded-full border border-white/10 bg-white/[0.06] px-3.5 py-1.5 text-[12px] font-bold text-white/65 sm:inline-flex">
            <ShieldCheck size={14} className="text-lime" />
            Без регистрации · всё в браузере
          </span>
        </header>

        {/* ── Hero ───────────────────────────────────────────────────────── */}
        <section className="mt-12 grid items-center gap-12 lg:mt-16 lg:grid-cols-[1.05fr_0.95fr] lg:gap-10">
          <motion.div variants={staggerContainer} initial="hidden" animate="show">
            <motion.p
              variants={fadeUp}
              className="inline-flex flex-wrap items-center gap-2 rounded-full border border-lime/30 bg-lime/10 px-3.5 py-1.5 text-[11.5px] font-extrabold uppercase tracking-[0.12em] text-lime"
            >
              <Sparkles size={13} />
              A1–A2 → B2–C1 · IELTS Academic & TOEFL iBT
            </motion.p>
            <motion.h1
              variants={fadeUp}
              className="mt-5 text-balance font-display text-[34px] font-semibold leading-[1.08] tracking-tight sm:text-[46px] lg:text-[56px]"
            >
              Английский, который{' '}
              <span className="relative inline-block text-lime">
                остаётся
                <svg
                  viewBox="0 0 200 12"
                  className="absolute -bottom-2 left-0 h-3 w-full text-coral"
                  fill="none"
                  preserveAspectRatio="none"
                  aria-hidden
                >
                  <path d="M3 8.5C40 3 90 2.5 197 6.5" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
                </svg>
              </span>{' '}
              с тобой
            </motion.h1>
            <motion.p variants={fadeUp} className="mt-6 max-w-xl text-[15px] leading-relaxed text-white/65 sm:text-base">
              Fluenta — персональный тренажёр английского: адаптивный тест на старте, личный план, умные карточки
              с интервальными повторениями, мини-игры, грамматика «без воды» и подготовка к IELTS / TOEFL.
              Весь прогресс хранится локально в вашем браузере.
            </motion.p>
            <motion.div variants={fadeUp} className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
              <Button size="lg" variant="lime" onClick={() => navigate('/placement')} iconRight={<ArrowRight size={18} />}>
                Пройти стартовый тест
              </Button>
              <Button
                size="lg"
                variant="ghost"
                onClick={scrollToProgram}
                className="border border-white/15 bg-white/[0.04] text-white hover:bg-white/10"
              >
                Посмотреть программу
              </Button>
            </motion.div>
            <motion.div variants={fadeUp} className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-[12.5px] font-semibold text-white/45">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 size={14} className="text-lime" /> 18 адаптивных вопросов
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 size={14} className="text-lime" /> ≈ 5 минут
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 size={14} className="text-lime" /> результат CEFR сразу
              </span>
            </motion.div>
          </motion.div>

          {/* Мокап карточек */}
          <div className="relative mx-auto h-[420px] w-full max-w-[440px] sm:h-[450px]" aria-hidden>
            <div
              className="absolute inset-8 rounded-full opacity-30 blur-3xl"
              style={{ background: 'radial-gradient(circle, #6C5CE7 0%, transparent 70%)' }}
            />
            <motion.div
              className="absolute left-0 top-6 w-[230px] rotate-[-6deg] rounded-[28px] border border-white/10 bg-cream p-3 text-ink shadow-lift sm:w-[250px]"
              animate={{ y: [0, -10, 0] }}
              transition={{ duration: 5.5, repeat: Infinity, ease: 'easeInOut' }}
            >
              <div
                className="flex aspect-[16/11] items-center justify-center rounded-2xl text-[76px]"
                style={{ background: 'linear-gradient(135deg, #FFE0D4 0%, #FFB39E 100%)' }}
              >
                🍎
              </div>
              <div className="px-1.5 pb-1 pt-3">
                <p className="font-display text-[21px] font-semibold leading-none">apple</p>
                <p className="mt-1.5 text-[13px] font-semibold text-ink/45">/ˈæpl/ · сущ.</p>
                <div className="mt-2.5 inline-flex rounded-full bg-lime/60 px-2.5 py-1 text-[11px] font-extrabold uppercase tracking-wide">
                  A1
                </div>
              </div>
            </motion.div>

            <motion.div
              className="absolute right-0 top-0 w-[196px] rotate-[5deg] rounded-3xl border border-lime/25 bg-ink-800 p-4 shadow-lift sm:w-[214px]"
              animate={{ y: [0, -14, 0] }}
              transition={{ duration: 6.2, repeat: Infinity, ease: 'easeInOut', delay: 0.6 }}
            >
              <p className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-white/35">Результат теста</p>
              <div className="mt-2.5 flex items-end gap-2">
                <span className="font-display text-[42px] font-semibold leading-none text-lime">B1</span>
                <span className="pb-1 text-[12px] font-bold text-white/55">Уверенный средний</span>
              </div>
              <div className="mt-3.5 space-y-2">
                {[
                  ['Лексика', 72, 'bg-lime'],
                  ['Грамматика', 58, 'bg-violet'],
                  ['Аудирование', 64, 'bg-coral'],
                ].map(([label, value, color]) => (
                  <div key={label as string}>
                    <div className="flex justify-between text-[10.5px] font-bold text-white/55">
                      <span>{label}</span>
                      <span>{value}%</span>
                    </div>
                    <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-white/10">
                      <div className={`h-full rounded-full ${color}`} style={{ width: `${value}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>

            <motion.div
              className="absolute bottom-2 right-2 w-[236px] rotate-[3deg] rounded-3xl border border-white/10 bg-white p-4 text-ink shadow-lift sm:right-4 sm:w-[252px]"
              animate={{ y: [0, -8, 0] }}
              transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut', delay: 1.1 }}
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-ink/35">Цель на сегодня</p>
                  <p className="mt-1 font-display text-[17px] font-semibold leading-tight">8 слов · 1 правило</p>
                </div>
                <div className="grid h-14 w-14 place-items-center rounded-full border-[6px] border-lime text-[13px] font-extrabold">
                  75%
                </div>
              </div>
              <div className="mt-3 flex items-center gap-2 rounded-2xl bg-paper px-3 py-2 text-[12px] font-bold text-ink/65">
                <span className="text-base">🔥</span> Серия: 12 дней подряд
              </div>
            </motion.div>

            <motion.div
              className="absolute bottom-16 left-0 -rotate-[4deg] rounded-2xl border border-white/10 bg-violet px-4 py-3 text-[12px] font-extrabold shadow-lift sm:bottom-20"
              animate={{ y: [0, 9, 0], rotate: [-4, -2, -4] }}
              transition={{ duration: 4.6, repeat: Infinity, ease: 'easeInOut', delay: 0.3 }}
            >
              +20 XP · правило освоено
            </motion.div>
          </div>
        </section>

        {/* ── Цифры ──────────────────────────────────────────────────────── */}
        <motion.section
          variants={staggerContainer}
          initial="hidden"
          whileInView="show"
          viewport={viewportOnce}
          className="mt-16 grid grid-cols-2 gap-3 rounded-[28px] border border-white/[0.08] bg-white/[0.04] p-4 sm:grid-cols-4 sm:p-5 lg:mt-20"
        >
          {[
            [`${totals.words}`, 'слов и выражений в ядре'],
            [`${totals.rules}`, 'правил грамматики'],
            [`${totals.exercises}`, 'интерактивных упражнений'],
            [`${totals.readings}`, 'Reading-пассажей с пропусками'],
          ].map(([value, label]) => (
            <motion.div key={label} variants={fadeUp} className="px-2 py-2 text-center sm:px-3">
              <p className="font-display text-[28px] font-semibold leading-none text-lime sm:text-[34px]">{value}</p>
              <p className="mt-2 text-[12px] font-semibold leading-snug text-white/50">{label}</p>
            </motion.div>
          ))}
        </motion.section>

        {/* ── Возможности ────────────────────────────────────────────────── */}
        <section className="mt-20">
          <motion.div variants={fadeUp} initial="hidden" whileInView="show" viewport={viewportOnce} className="max-w-2xl">
            <p className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-lime">Всё в одном месте</p>
            <h2 className="mt-3 text-balance font-display text-[28px] font-semibold leading-tight tracking-tight sm:text-[36px]">
              Шесть инструментов, которые работают вместе
            </h2>
            <p className="mt-3 text-[15px] leading-relaxed text-white/55">
              Не просто набор карточек: тест, план, повторения, игры и экзаменационные тренажёры связаны общим
              прогрессом и дневной целью.
            </p>
          </motion.div>

          <motion.div
            variants={staggerContainer}
            initial="hidden"
            whileInView="show"
            viewport={viewportOnce}
            className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
          >
            {FEATURES.map((f) => {
              const Icon = f.icon;
              return (
                <motion.article
                  key={f.title}
                  variants={fadeUp}
                  className="group rounded-[26px] border border-white/[0.08] bg-white/[0.04] p-5 transition-colors duration-200 hover:border-lime/30 hover:bg-white/[0.07] sm:p-6"
                >
                  <div className="flex items-center justify-between">
                    <span className={`grid h-11 w-11 place-items-center rounded-2xl ${f.tone}`}>
                      <Icon size={21} />
                    </span>
                    <span className="rounded-full border border-white/10 px-2.5 py-1 text-[10.5px] font-extrabold uppercase tracking-wide text-white/45">
                      {f.tag}
                    </span>
                  </div>
                  <h3 className="mt-5 font-display text-[17px] font-semibold leading-snug">{f.title}</h3>
                  <p className="mt-2.5 text-[13.5px] leading-relaxed text-white/55">{f.text}</p>
                </motion.article>
              );
            })}
          </motion.div>
        </section>

        {/* ── Программа ──────────────────────────────────────────────────── */}
        <section id="program" className="mt-20 scroll-mt-8">
          <motion.div variants={fadeUp} initial="hidden" whileInView="show" viewport={viewportOnce} className="max-w-2xl">
            <p className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-lime">Программа</p>
            <h2 className="mt-3 text-balance font-display text-[28px] font-semibold leading-tight tracking-tight sm:text-[36px]">
              Три этапа — от первых слов до экзаменационного уровня
            </h2>
            <p className="mt-3 text-[15px] leading-relaxed text-white/55">
              Этапы рекомендуются по результатам теста, но доступ к любой теме всегда открыт: учитесь в своём темпе.
            </p>
          </motion.div>

          <motion.div
            variants={staggerContainer}
            initial="hidden"
            whileInView="show"
            viewport={viewportOnce}
            className="mt-8 grid gap-4 lg:grid-cols-3"
          >
            {totals.stageCounts.map(({ stage, words, modules }) => {
              const accent = STAGE_ACCENT[stage.accent];
              const stageModules = MODULES.filter((m) => m.stage === stage.id);
              return (
                <motion.article
                  key={stage.id}
                  variants={fadeUp}
                  className="flex flex-col rounded-[28px] border border-white/[0.08] bg-white/[0.04] p-6"
                >
                  <div className="flex items-center justify-between gap-3">
                    <span className={`inline-flex h-11 w-11 items-center justify-center rounded-2xl font-display text-lg font-bold ${accent.bg} ${accent.text}`}>
                      {stage.id}
                    </span>
                    <div className="flex gap-1.5">
                      {stage.levels.map((lv) => (
                        <span key={lv} className="rounded-full border border-white/12 px-2.5 py-1 text-[11px] font-extrabold text-white/65">
                          {lv}
                        </span>
                      ))}
                    </div>
                  </div>
                  <p className="mt-5 text-[10.5px] font-extrabold uppercase tracking-[0.18em] text-white/35">{stage.eyebrow}</p>
                  <h3 className="mt-1.5 font-display text-[20px] font-semibold leading-snug">{stage.title}</h3>
                  <p className="mt-2.5 text-[13.5px] leading-relaxed text-white/55">{stage.description}</p>
                  <div className="mt-5 flex flex-wrap gap-1.5">
                    {stageModules.map((m) => (
                      <span key={m.id} className="rounded-full bg-white/[0.06] px-2.5 py-1 text-[11.5px] font-semibold text-white/60">
                        {m.title}
                      </span>
                    ))}
                  </div>
                  <div className="mt-6 flex items-center gap-4 border-t border-white/[0.08] pt-4 text-[12.5px] font-bold text-white/50">
                    <span>{modules} {plural(modules, 'модуль', 'модуля', 'модулей')}</span>
                    <span className="h-1 w-1 rounded-full bg-white/25" />
                    <span>{words} {plural(words, 'слово', 'слова', 'слов')}</span>
                  </div>
                </motion.article>
              );
            })}
          </motion.div>
        </section>

        {/* ── Как это работает ───────────────────────────────────────────── */}
        <section className="mt-20">
          <motion.div
            variants={staggerContainer}
            initial="hidden"
            whileInView="show"
            viewport={viewportOnce}
            className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
          >
            {STEPS.map((s) => (
              <motion.div key={s.n} variants={fadeUp} className="rounded-[24px] border border-white/[0.08] bg-white/[0.03] p-5">
                <span className="font-display text-[13px] font-semibold text-lime">{s.n}</span>
                <h3 className="mt-3 font-display text-[16px] font-semibold leading-snug">{s.title}</h3>
                <p className="mt-1.5 text-[13px] leading-relaxed text-white/50">{s.text}</p>
              </motion.div>
            ))}
          </motion.div>
        </section>

        {/* ── Финальный призыв ───────────────────────────────────────────── */}
        <motion.section
          variants={fadeUp}
          initial="hidden"
          whileInView="show"
          viewport={viewportOnce}
          className="relative mt-20 overflow-hidden rounded-[32px] bg-lime p-7 text-ink sm:p-10"
        >
          <div
            className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full opacity-40"
            style={{ background: 'radial-gradient(circle, #ffffff 0%, transparent 70%)' }}
            aria-hidden
          />
          <div className="relative flex flex-col items-start justify-between gap-6 lg:flex-row lg:items-center">
            <div className="max-w-xl">
              <p className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-ink/50">Старт занимает 5 минут</p>
              <h2 className="mt-2.5 text-balance font-display text-[26px] font-semibold leading-tight tracking-tight sm:text-[34px]">
                Узнайте свой уровень и получите план уже сегодня
              </h2>
              <p className="mt-3 text-[14px] font-medium leading-relaxed text-ink/65">
                Никаких регистраций и подписок. Ответьте на 18 вопросов — Fluenta соберёт персональную программу
                и откроет первый урок.
              </p>
            </div>
            <Button size="lg" variant="primary" onClick={() => navigate('/placement')} iconRight={<ArrowRight size={18} />} className="shrink-0">
              Начать тест
            </Button>
          </div>
        </motion.section>

        <footer className="mt-10 flex flex-col items-center justify-between gap-3 border-t border-white/[0.08] pt-6 text-[12px] font-semibold text-white/35 sm:flex-row">
          <span>© {new Date().getFullYear()} Fluenta · персональный тренажёр английского</span>
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck size={14} /> Прогресс хранится только в вашем браузере
          </span>
        </footer>
      </div>
    </div>
  );
}
