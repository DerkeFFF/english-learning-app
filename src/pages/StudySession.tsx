import { motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock3,
  Layers,
  PartyPopper,
  Play,
  RotateCcw,
  Sparkles,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { FlipCard } from '../components/FlipCard';
import { Button } from '../components/ui/Button';
import { ProgressBar } from '../components/ui/ProgressBar';
import { fadeUp, staggerContainer } from '../lib/motion';
import { buildSessionQueue, type QueueItem } from '../lib/session';
import { formatInterval, GRADE_META, previewInterval } from '../lib/srs';
import { playSound } from '../lib/sound';
import { cx, plural, todayKey } from '../lib/utils';
import { useProgress } from '../store/ProgressContext';
import type { SrsGrade } from '../types';

interface SessionSummary {
  newDone: number;
  reviewDone: number;
  again: number;
  xp: number;
  unique: number;
}

const GRADES: SrsGrade[] = ['again', 'hard', 'good', 'easy'];
const GRADE_KEYS: Record<string, SrsGrade> = { '1': 'again', '2': 'hard', '3': 'good', '4': 'easy' };

function StudyRunner({
  moduleId,
  extraNew,
  onRestart,
}: {
  moduleId?: string;
  extraNew?: number;
  onRestart: () => void;
}) {
  const navigate = useNavigate();
  const { state, rateWord } = useProgress();

  // Очередь фиксируется на старте сессии — рейтинг карточек её не перестраивает.
  const [queue, setQueue] = useState<QueueItem[]>(() => {
    const built = buildSessionQueue({
      srs: state.srs,
      plan: state.plan,
      activityToday: state.activity[todayKey()],
      customWords: state.customWords,
      currentLevel: state.placement?.level ?? 'A1',
      moduleId,
      extraNew,
    });
    return built.items;
  });
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [finished, setFinished] = useState(false);
  const [summary, setSummary] = useState<SessionSummary | null>(null);
  const statsRef = useRef<SessionSummary>({ newDone: 0, reviewDone: 0, again: 0, xp: 0, unique: 0 });
  const seenRef = useRef<Set<string>>(new Set());
  const finishedRef = useRef(false);
  const busyRef = useRef(false);

  const current = queue[index];
  const total = queue.length;
  const pct = total ? Math.round((index / total) * 100) : 0;
  const initialTotal = useRef(total).current;

  const backTarget = moduleId ? '/learn' : '/';

  const grade = useCallback(
    (value: SrsGrade) => {
      if (!current || !flipped || finishedRef.current || busyRef.current) return;
      busyRef.current = true;
      const schedule = rateWord(current.word.id, value);
      const s = statsRef.current;
      if (schedule.isNew) s.newDone += 1;
      else s.reviewDone += 1;
      if (value === 'again') s.again += 1;
      s.xp += schedule.isNew ? 10 : value === 'again' ? 2 : 4;
      if (!seenRef.current.has(current.word.id)) {
        seenRef.current.add(current.word.id);
        s.unique = seenRef.current.size;
      }

      playSound(value === 'again' ? 'wrong' : 'correct');

      const shouldRepeat = value === 'again';
      const nextQueue = shouldRepeat
        ? [...queue, { word: current.word, isNew: false, repeat: true } as QueueItem]
        : queue;
      const nextIndex = index + 1;

      if (shouldRepeat) setQueue(nextQueue);

      window.setTimeout(() => {
        busyRef.current = false;
        if (nextIndex >= nextQueue.length) {
          finishedRef.current = true;
          setSummary({ ...statsRef.current });
          setFinished(true);
          playSound('success');
        } else {
          setIndex(nextIndex);
          setFlipped(false);
        }
      }, 170);
    },
    [current, flipped, index, queue, rateWord],
  );

  const flip = useCallback(() => {
    if (finishedRef.current || busyRef.current) return;
    setFlipped((v) => !v);
  }, []);

  // Горячие клавиши: пробел — переворот, 1–4 — оценка.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) return;
      if (event.code === 'Space') {
        if (target?.tagName === 'BUTTON') return;
        event.preventDefault();
        if (!flipped) flip();
        return;
      }
      if (flipped && GRADE_KEYS[event.key]) {
        event.preventDefault();
        grade(GRADE_KEYS[event.key]);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [flipped, flip, grade]);

  // ── Очередь пуста ──────────────────────────────────────────────────────
  if (!current && !finished) {
    return (
      <div className="mx-auto max-w-xl">
        <motion.div variants={fadeUp} initial="hidden" animate="show" className="card p-7 text-center sm:p-9">
          <span className="mx-auto grid h-16 w-16 place-items-center rounded-3xl bg-lime text-night">
            <CheckCircle2 size={30} />
          </span>
          <h1 className="mt-5 font-display text-[24px] font-semibold leading-snug text-ink">
            {moduleId ? 'В этом модуле пока нечего повторять' : 'На сегодня всё выполнено!'}
          </h1>
          <p className="mx-auto mt-2.5 max-w-md text-[14px] leading-relaxed text-ink/55">
            {moduleId
              ? 'Все слова модуля уже изучены, а новых по плану на сегодня не осталось. Можно взять ещё 5 слов сверх плана или повторить слова в мини-играх.'
              : 'Просроченных повторений нет, а дневная норма новых слов выполнена. Загляните в грамматику или мини-игры, чтобы закрепить материал.'}
          </p>
          <div className="mt-6 flex flex-col justify-center gap-2.5 sm:flex-row">
            <Button variant="primary" onClick={() => navigate('/study?extra=5')} icon={<Play size={16} />}>
              Учить ещё 5 слов
            </Button>
            <Button variant="outline" onClick={() => navigate('/games')}>
              В мини-игры
            </Button>
            <Button variant="ghost" onClick={() => navigate('/learn')}>
              К программе
            </Button>
          </div>
        </motion.div>
      </div>
    );
  }

  // ── Сессия завершена ───────────────────────────────────────────────────
  if (finished && summary) {
    return (
      <div className="mx-auto max-w-2xl">
        <motion.div variants={staggerContainer} initial="hidden" animate="show" className="card overflow-hidden">
          <div className="relative overflow-hidden bg-night p-6 text-center text-white sm:p-8">
            <div
              className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full opacity-30"
              style={{ background: 'radial-gradient(circle, rgb(var(--lime)) 0%, transparent 70%)' }}
              aria-hidden
            />
            <motion.span
              variants={fadeUp}
              className="relative mx-auto grid h-16 w-16 place-items-center rounded-3xl bg-lime text-night"
            >
              <PartyPopper size={28} />
            </motion.span>
            <motion.h1 variants={fadeUp} className="relative mt-4 font-display text-[26px] font-semibold sm:text-[32px]">
              Сессия завершена!
            </motion.h1>
            <motion.p variants={fadeUp} className="relative mx-auto mt-2 max-w-md text-[14px] leading-relaxed text-white/60">
              Вы прошли {initialTotal + summary.again}{' '}
              {plural(initialTotal + summary.again, 'карточку', 'карточки', 'карточек')}. Интервалы следующих повторений уже
              пересчитаны по SM-2.
            </motion.p>
          </div>

          <div className="p-5 sm:p-7">
            <motion.div variants={fadeUp} className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                { value: summary.newDone, label: plural(summary.newDone, 'новое слово', 'новых слова', 'новых слов'), tone: 'bg-lime/40 text-ink' },
                { value: summary.reviewDone, label: plural(summary.reviewDone, 'повторение', 'повторения', 'повторений'), tone: 'bg-violet/12 text-violet' },
                { value: summary.again, label: 'оценок «Снова»', tone: 'bg-coral/12 text-[#b3442a] dark:text-[#C7D2E6]' },
                { value: `+${summary.xp}`, label: 'XP за сессию', tone: 'bg-sun/25 text-[#8a6200] dark:text-[#D5DEEE]' },
              ].map((item) => (
                <div key={item.label} className={cx('rounded-2xl p-3.5 text-center', item.tone)}>
                  <p className="font-display text-[24px] font-semibold leading-none">{item.value}</p>
                  <p className="mt-1.5 text-[11.5px] font-extrabold leading-tight opacity-80">{item.label}</p>
                </div>
              ))}
            </motion.div>

            {summary.again > 0 && (
              <motion.p
                variants={fadeUp}
                className="mt-4 rounded-2xl bg-paper px-4 py-3 text-[12.5px] font-semibold leading-relaxed text-ink/60"
              >
                Карточки с оценкой «Снова» вернутся через 10 минут — они уже стоят в очереди на сегодня. Не переживайте,
                если что-то не запомнилось с первого раза: именно для этого и нужно интервальное повторение.
              </motion.p>
            )}

            <motion.div variants={fadeUp} className="mt-6 flex flex-col gap-2.5 sm:flex-row">
              <Button variant="primary" onClick={onRestart} icon={<RotateCcw size={16} />} className="flex-1">
                Ещё сессия
              </Button>
              <Button variant="outline" onClick={() => navigate('/learn')} className="flex-1">
                К программе
              </Button>
              <Button variant="ghost" onClick={() => navigate('/')}>
                На главную
              </Button>
            </motion.div>
          </div>
        </motion.div>
      </div>
    );
  }

  if (!current) return null;

  const card = state.srs[current.word.id];

  return (
    <div className="mx-auto max-w-3xl">
      {/* Верхняя панель сессии */}
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => navigate(backTarget)}
          className="inline-flex h-9 items-center gap-1.5 rounded-full border border-ink/10 bg-surface px-3.5 text-[12.5px] font-bold text-ink/60 transition-colors hover:text-ink"
        >
          <X size={15} /> Завершить
        </button>
        <div className="flex min-w-0 items-center gap-2 text-[12.5px] font-extrabold text-ink/55">
          <Layers size={14} className="text-ink/35" />
          <span className="truncate">{moduleId ? 'Сессия по модулю' : 'Умная сессия'}</span>
          <span className="text-ink/25">·</span>
          <span className="shrink-0">
            {index + 1} / {total}
          </span>
        </div>
      </div>

      <div className="mt-3.5">
        <ProgressBar value={pct} tone="ink" className="h-2" />
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-[1fr_260px] lg:items-start">
        {/* Карточка */}
        <div>
          <motion.div
            key={`${current.word.id}-${index}`}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
          >
            <FlipCard word={current.word} flipped={flipped} onFlip={flip} />
          </motion.div>

          {/* Управление */}
          <div className="mt-5">
            {!flipped ? (
              <div>
                <Button
                  size="xl"
                  variant="primary"
                  accent
                  full
                  onClick={() => {
                    playSound('flip');
                    setFlipped(true);
                  }}
                  icon={<RotateCcw size={17} />}
                >
                  Показать перевод
                </Button>
                <p className="mt-3 text-center text-[12px] font-semibold text-ink/40">
                  Нажмите на карточку или клавишу <kbd className="rounded-md bg-ink/[0.07] px-1.5 py-0.5 font-sans">Пробел</kbd>
                </p>
              </div>
            ) : (
              <div>
                <p className="mb-2.5 text-center text-[12.5px] font-extrabold uppercase tracking-[0.12em] text-ink/40">
                  Насколько легко вспомнилось?
                </p>
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                  {GRADES.map((g, gi) => {
                    const meta = GRADE_META[g];
                    const interval = formatInterval(previewInterval(card, g));
                    return (
                      <motion.button
                        key={g}
                        type="button"
                        whileHover={{ scale: 1.03, y: -2 }}
                        whileTap={{ scale: 0.96 }}
                        transition={{ type: 'spring', stiffness: 420, damping: 26 }}
                        onClick={() => grade(g)}
                        className={cx(
                          'flex flex-col items-center gap-0.5 rounded-2xl border-2 px-2 py-3 text-center transition-colors',
                          meta.className,
                        )}
                      >
                        <span className="text-[14px] font-extrabold">{meta.label}</span>
                        <span className="text-[11px] font-bold opacity-70">{interval}</span>
                        <span className="mt-0.5 hidden text-[9.5px] font-extrabold uppercase tracking-wide opacity-40 sm:block">
                          клавиша {gi + 1}
                        </span>
                      </motion.button>
                    );
                  })}
                </div>
                <p className="mt-3 text-center text-[11.5px] font-semibold text-ink/40">
                  {current.isNew ? 'Новое слово' : current.repeat ? 'Возврат после оценки «Снова»' : 'Повторение'} · интервал
                  пересчитается автоматически
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Боковая подсказка */}
        <aside className="hidden rounded-3xl border border-ink/[0.06] bg-white/70 p-4 lg:block">
          <p className="eyebrow">Как отвечать</p>
          <ul className="mt-3 space-y-3 text-[12.5px] font-semibold leading-relaxed text-ink/60">
            <li className="flex items-start gap-2">
              <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-md bg-rose-100 dark:bg-rose-500/10 text-[10px] font-extrabold text-rose-600 dark:text-rose-300">1</span>
              <span><b className="text-ink">Снова</b> — не вспомнили. Карточка вернётся через 10 минут в этой же сессии.</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-md bg-amber-100 dark:bg-amber-500/10 text-[10px] font-extrabold text-amber-700 dark:text-amber-300">2</span>
              <span><b className="text-ink">Трудно</b> — вспомнили с усилием. Небольшой шаг вперёд.</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-md bg-emerald-100 dark:bg-emerald-500/10 text-[10px] font-extrabold text-emerald-700 dark:text-emerald-300">3</span>
              <span><b className="text-ink">Хорошо</b> — обычное уверенное вспоминание.</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-md bg-sky-100 dark:bg-slate-400/10 text-[10px] font-extrabold text-sky-700 dark:text-slate-300">4</span>
              <span><b className="text-ink">Легко</b> — знаете слово твёрдо. Интервал вырастет сильнее.</span>
            </li>
          </ul>
          <div className="mt-4 rounded-2xl bg-paper p-3 text-[12px] font-semibold leading-relaxed text-ink/55">
            <Sparkles size={14} className="mb-1 text-violet" />
            На обороте: перевод, примеры и — для уровней B1+ — определение на английском, синонимы и коллокации.
            Слово озвучивается автоматически при перевороте.
          </div>
        </aside>
      </div>

      {/* Мобильная сводка по сессии */}
      <div className="mt-6 flex items-center justify-center gap-4 text-[11.5px] font-bold text-ink/40 lg:hidden">
        <span className="inline-flex items-center gap-1.5">
          <CheckCircle2 size={13} className="text-mint" /> Новых: {statsRef.current.newDone}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <RotateCcw size={13} className="text-violet" /> Повторений: {statsRef.current.reviewDone}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <Clock3 size={13} className="text-coral" /> Снова: {statsRef.current.again}
        </span>
      </div>

      <div className="mt-6 hidden justify-center gap-3 lg:flex">
        <Button variant="ghost" size="sm" onClick={() => navigate(backTarget)} icon={<ArrowLeft size={14} />}>
          Выйти из сессии
        </Button>
        <Button variant="ghost" size="sm" onClick={() => navigate('/games')} iconRight={<ArrowRight size={14} />}>
          Мини-игры после
        </Button>
      </div>
    </div>
  );
}

export function StudySessionPage() {
  const [params] = useSearchParams();
  const moduleId = params.get('module') ?? undefined;
  const extraRaw = params.get('extra');
  const extraParsed = extraRaw !== null && extraRaw !== '' && Number.isFinite(Number(extraRaw)) ? Math.round(Number(extraRaw)) : undefined;
  const extraNew = extraParsed !== undefined ? Math.max(2, Math.min(50, extraParsed)) : undefined;
  const [runKey, setRunKey] = useState(0);

  return (
    <StudyRunner
      key={`${moduleId ?? 'smart'}-${extraNew ?? 'plan'}-${runKey}`}
      moduleId={moduleId}
      extraNew={extraNew}
      onRestart={() => setRunKey((k) => k + 1)}
    />
  );
}
