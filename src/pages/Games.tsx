import { motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  Delete,
  Gamepad2,
  Headphones,
  Image as ImageIcon,
  Lightbulb,
  Play,
  Puzzle,
  RotateCcw,
  Target,
  Timer,
  Trophy,
  Volume2,
  X,
  type LucideIcon,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { SpeakButton } from '../components/SpeakButton';
import { Badge, LEVEL_TONES } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { PageHeader } from '../components/ui/PageHeader';
import { ProgressBar } from '../components/ui/ProgressBar';
import { RingProgress } from '../components/ui/RingProgress';
import { WordVisual } from '../components/WordVisual';
import { useSpeech } from '../hooks/useSpeech';
import { getAllWords } from '../data/words';
import { fadeUp, staggerContainer, viewportOnce } from '../lib/motion';
import { pickGamePool } from '../lib/stats';
import { playSound } from '../lib/sound';
import { cx, plural, shuffle } from '../lib/utils';
import { useProgress } from '../store/ProgressContext';
import type { Word } from '../types';

type GameMode = 'picture' | 'letters' | 'listening';

const ROUND_SIZE = 10;
const OPTION_LETTERS = ['A', 'B', 'C', 'D'];

interface ModeInfo {
  id: GameMode;
  title: string;
  short: string;
  description: string;
  icon: LucideIcon;
  accent: string;
  iconBg: string;
  bullets: string[];
}

const MODES: ModeInfo[] = [
  {
    id: 'picture',
    title: 'Перевод по картинке',
    short: 'Картинка → перевод',
    description: 'Смотрите на образ и выбирайте правильный перевод из четырёх вариантов. Отлично работает для базы и для закрепления абстрактных слов.',
    icon: ImageIcon,
    accent: 'from-[#FFE3D8] to-[#FFC9B5]',
    iconBg: 'bg-coral text-white',
    bullets: ['10 вопросов', '4 варианта перевода', 'озвучка после ответа'],
  },
  {
    id: 'letters',
    title: 'Сборка слова из букв',
    short: 'Собери слово',
    description: 'Видите перевод и образ — собирайте английское слово по буквам. Тренирует орфографию и активное вспоминание.',
    icon: Puzzle,
    accent: 'from-[#E9E3FF] to-[#CFC4FF]',
    iconBg: 'bg-violet text-white',
    bullets: ['10 слов', 'подсказка следующей буквы', 'только одиночные слова'],
  },
  {
    id: 'listening',
    title: 'Аудирование',
    short: 'Слушай и выбирай',
    description: 'Слушайте слово в выбранном голосе (US / UK, женский / мужской) и выбирайте, что прозвучало. Можно замедлить до 0.6x.',
    icon: Headphones,
    accent: 'from-[#D9ECFF] to-[#B7DBFF]',
    iconBg: 'bg-sky text-white',
    bullets: ['10 слов', 'повтор и скорость 0.6x', 'выбранный голос из настроек'],
  },
];

interface ChoiceQuestion {
  word: Word;
  options: Word[];
  answerIndex: number;
}

interface LetterQuestion {
  word: Word;
  target: string;
  tiles: string[];
}

function buildChoiceQuestions(pool: Word[], all: Word[], count: number): ChoiceQuestion[] {
  const candidates = shuffle(pool).slice(0, count);
  const out: ChoiceQuestion[] = [];
  for (const word of candidates) {
    const distractors = shuffle(
      all.filter(
        (w) =>
          w.id !== word.id &&
          w.word.toLowerCase() !== word.word.toLowerCase() &&
          w.translation.toLowerCase() !== word.translation.toLowerCase(),
      ),
    ).slice(0, 3);
    if (distractors.length < 3) continue;
    const options = shuffle([word, ...distractors]);
    out.push({ word, options, answerIndex: options.findIndex((o) => o.id === word.id) });
  }
  return out;
}

function buildLetterQuestions(pool: Word[], count: number): LetterQuestion[] {
  const single = pool.filter((w) => /^[a-z]+$/i.test(w.word));
  return shuffle(single)
    .slice(0, count)
    .map((word) => {
      const target = word.word.toUpperCase();
      return { word, target, tiles: shuffle(target.split('')) };
    });
}

function GameRound({
  mode,
  pool,
  all,
  onReplay,
  onSwitch,
  onExit,
}: {
  mode: GameMode;
  pool: Word[];
  all: Word[];
  onReplay: () => void;
  onSwitch: () => void;
  onExit: () => void;
}) {
  const { recordGame } = useProgress();
  const { speak, supported, stop } = useSpeech();
  const info = MODES.find((m) => m.id === mode) ?? MODES[0];

  const choiceQuestions = useMemo(
    () => (mode === 'picture' || mode === 'listening' ? buildChoiceQuestions(pool, all, ROUND_SIZE) : []),
    [], // eslint-disable-line react-hooks/exhaustive-deps
  );
  const letterQuestions = useMemo(
    () => (mode === 'letters' ? buildLetterQuestions(pool, ROUND_SIZE) : []),
    [], // eslint-disable-line react-hooks/exhaustive-deps
  );
  const total = mode === 'letters' ? letterQuestions.length : choiceQuestions.length;

  const [index, setIndex] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [wrongWords, setWrongWords] = useState<Word[]>([]);
  const [selected, setSelected] = useState<number | null>(null);
  const [answered, setAnswered] = useState(false);
  const [placed, setPlaced] = useState<number[]>([]);
  const [letterStatus, setLetterStatus] = useState<'idle' | 'correct' | 'wrong'>('idle');
  const [hint, setHint] = useState(false);
  const [finished, setFinished] = useState(false);
  const recordedRef = useRef(false);
  const choiceQ = mode !== 'letters' ? choiceQuestions[Math.min(index, choiceQuestions.length - 1)] : undefined;
  const letterQ = mode === 'letters' ? letterQuestions[index] : undefined;

  // Автопрозвучка в режиме аудирования.
  useEffect(() => {
    if (mode !== 'listening' || finished || !supported) return undefined;
    const q = choiceQuestions[index];
    if (!q) return undefined;
    const timer = window.setTimeout(() => speak(q.word.word), 320);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, index, finished, supported]);

  useEffect(() => () => stop(), [stop]);

  const finishRound = (finalCorrect: number) => {
    if (recordedRef.current) return;
    recordedRef.current = true;
    recordGame(finalCorrect, total);
    playSound('success');
    setFinished(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const next = () => {
    const nextIndex = index + 1;
    if (nextIndex >= total) {
      finishRound(correct);
      return;
    }
    setIndex(nextIndex);
    setSelected(null);
    setAnswered(false);
    setPlaced([]);
    setLetterStatus('idle');
    setHint(false);
    playSound('click');
  };

  const choose = (optionIdx: number) => {
    if (answered || !choiceQ) return;
    const isCorrect = optionIdx === choiceQ.answerIndex;
    setSelected(optionIdx);
    setAnswered(true);
    if (isCorrect) {
      setCorrect((c) => c + 1);
      playSound('correct');
      if (mode === 'picture') speak(choiceQ.word.word);
    } else {
      setWrongWords((w) => [...w, choiceQ.word]);
      playSound('wrong');
    }
  };

  const handleTile = (tileIdx: number) => {
    if (!letterQ || answered || letterStatus !== 'idle') return;
    if (placed.includes(tileIdx)) return;
    const nextPlaced = [...placed, tileIdx];
    setPlaced(nextPlaced);
    setHint(false);
    playSound('click');
    if (nextPlaced.length === letterQ.target.length) {
      const attempt = nextPlaced.map((i) => letterQ.tiles[i]).join('');
      if (attempt === letterQ.target) {
        setLetterStatus('correct');
        setAnswered(true);
        setCorrect((c) => c + 1);
        playSound('correct');
        speak(letterQ.word.word);
      } else {
        setLetterStatus('wrong');
        playSound('wrong');
        window.setTimeout(() => {
          setPlaced([]);
          setLetterStatus('idle');
        }, 800);
      }
    }
  };

  const eraseOne = () => {
    if (answered || letterStatus !== 'idle') return;
    setPlaced((p) => p.slice(0, -1));
    setHint(false);
  };

  const clearAll = () => {
    if (answered || letterStatus !== 'idle') return;
    setPlaced([]);
    setHint(false);
  };

  // ── Экран «мало слов» / нет озвучки ───────────────────────────────────
  if (total === 0 || (mode === 'listening' && !supported)) {
    return (
      <div className="card mx-auto max-w-xl p-8 text-center">
        <span className="mx-auto grid h-14 w-14 place-items-center rounded-3xl bg-ink/[0.05] text-ink/45">
          {mode === 'listening' ? <Volume2 size={24} /> : <Gamepad2 size={24} />}
        </span>
        <h2 className="mt-4 font-display text-xl font-semibold text-ink">
          {mode === 'listening' && !supported ? 'Синтез речи недоступен' : 'Пока мало слов для этого режима'}
        </h2>
        <p className="mx-auto mt-2 max-w-md text-[13.5px] leading-relaxed text-ink/55">
          {mode === 'listening' && !supported
            ? 'Этот браузер не поддерживает Web Speech API. Попробуйте открыть приложение в Chrome, Edge или Safari — либо потренируйтесь в других режимах.'
            : 'Добавьте несколько слов в словарь или выберите другой режим игры.'}
        </p>
        <div className="mt-5 flex flex-wrap justify-center gap-2.5">
          <Button variant="primary" onClick={onSwitch}>
            Другая игра
          </Button>
          <Button variant="outline" onClick={onExit}>
            Все режимы
          </Button>
        </div>
      </div>
    );
  }

  // ── Итоги раунда ───────────────────────────────────────────────────────
  if (finished) {
    const percent = total ? Math.round((correct / total) * 100) : 0;
    const xp = correct * 2 + 2;
    return (
      <motion.div variants={staggerContainer} initial="hidden" animate="show" className="mx-auto max-w-2xl">
        <motion.div variants={fadeUp} className="card overflow-hidden">
          <div className="relative overflow-hidden bg-night p-6 text-white sm:p-8">
            <div
              className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full opacity-30"
              style={{ background: 'radial-gradient(circle, #C9F22B 0%, transparent 70%)' }}
              aria-hidden
            />
            <div className="relative flex flex-col items-center gap-6 sm:flex-row sm:justify-between">
              <div className="text-center sm:text-left">
                <p className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-lime">Раунд завершён</p>
                <h2 className="mt-2 font-display text-[28px] font-semibold leading-tight sm:text-[34px]">
                  {percent >= 90 ? 'Блестяще!' : percent >= 70 ? 'Отличный результат!' : percent >= 50 ? 'Хорошая работа!' : 'Есть над чем поработать'}
                </h2>
                <p className="mt-2.5 max-w-md text-[14px] leading-relaxed text-white/60">
                  Правильных ответов: <b className="text-white">{correct}</b> из {total}. За раунд начислено{' '}
                  <b className="text-lime">+{xp} XP</b>. Ошибки — это карта того, что стоит повторить.
                </p>
              </div>
              <RingProgress value={percent} size={132} stroke={11} color="rgb(var(--lime))" track="rgba(255,255,255,0.12)">
                <span className="font-display text-[30px] font-semibold leading-none text-white">{percent}%</span>
                <span className="mt-1 text-[10px] font-extrabold uppercase tracking-[0.14em] text-white/45">точность</span>
              </RingProgress>
            </div>
          </div>

          <div className="p-5 sm:p-7">
            {wrongWords.length > 0 ? (
              <div>
                <p className="eyebrow mb-3">Стоит повторить</p>
                <ul className="space-y-2">
                  {wrongWords.map((w, i) => (
                    <li key={`${w.id}-${i}`} className="flex items-center gap-3 rounded-2xl bg-surface p-2.5 pr-3 shadow-soft">
                      <WordVisual word={w} size="xs" className="shrink-0" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[14px] font-extrabold text-ink">{w.word}</p>
                        <p className="truncate text-[12.5px] font-semibold text-ink/55">{w.translation}</p>
                      </div>
                      <Badge tone={LEVEL_TONES[w.level] ?? 'neutral'}>{w.level}</Badge>
                      <SpeakButton text={w.word} size="sm" variant="soft" />
                    </li>
                  ))}
                </ul>
              </div>
            ) : (
              <div className="flex items-center gap-3 rounded-2xl bg-mint/10 p-4">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-mint text-white">
                  <Trophy size={19} />
                </span>
                <p className="text-[13.5px] font-bold leading-snug text-[#11684a] dark:text-[#A9C9DE]">
                  Ни одной ошибки за раунд — все слова в полном порядке. Попробуйте другой режим или ускорьте темп!
                </p>
              </div>
            )}

            <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
              <Button variant="primary" onClick={onReplay} icon={<RotateCcw size={16} />} className="flex-1">
                Играть ещё раунд
              </Button>
              <Button variant="outline" onClick={onSwitch} icon={<Gamepad2 size={16} />} className="flex-1">
                Другая игра
              </Button>
              <Button variant="ghost" onClick={() => navigateHome()}>
                На главную
              </Button>
            </div>
          </div>
        </motion.div>
      </motion.div>
    );
  }

  const progress = (index / total) * 100;
  const ModeIcon = info.icon;

  return (
    <div className="mx-auto max-w-3xl">
      {/* Верхняя панель раунда */}
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onExit}
          className="inline-flex h-9 items-center gap-1.5 rounded-full border border-ink/10 bg-surface px-3.5 text-[12.5px] font-bold text-ink/60 transition-colors hover:text-ink"
        >
          <X size={15} /> Выйти
        </button>
        <div className="flex items-center gap-2 text-[12.5px] font-extrabold text-ink/55">
          <ModeIcon size={15} className="text-ink/40" />
          <span className="truncate">{info.short}</span>
          <span className="text-ink/25">·</span>
          <span className="shrink-0">
            {index + 1} / {total}
          </span>
        </div>
        <span className="inline-flex h-9 items-center gap-1.5 rounded-full bg-lime/60 px-3 text-[12.5px] font-extrabold text-ink">
          <Target size={14} /> {correct}
        </span>
      </div>
      <div className="mt-3.5">
        <ProgressBar value={progress} tone="ink" className="h-2" />
      </div>

      <motion.div
        key={`${mode}-${index}`}
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
        className="card mt-5 p-5 sm:p-7"
      >
        {/* ── Режим 1: перевод по картинке ─────────────────────────────── */}
        {mode === 'picture' && choiceQ && (
          <>
            <h2 className="text-center font-display text-[20px] font-semibold leading-snug text-ink sm:text-[23px]">
              Что означает эта картинка?
            </h2>
            <div className="mx-auto mt-5 max-w-[400px]">
              <WordVisual word={choiceQ.word} size="lg" />
            </div>
            <div className="mt-6 grid gap-2.5 sm:grid-cols-2">
              {choiceQ.options.map((opt, idx) => {
                const isAnswer = idx === choiceQ.answerIndex;
                const isChosen = idx === selected;
                const showCorrect = answered && isAnswer;
                const showWrong = answered && isChosen && !isAnswer;
                return (
                  <motion.button
                    key={opt.id}
                    type="button"
                    disabled={answered}
                    whileHover={answered ? undefined : { scale: 1.015 }}
                    whileTap={answered ? undefined : { scale: 0.985 }}
                    onClick={() => choose(idx)}
                    className={cx(
                      'flex items-center gap-3 rounded-2xl border-2 px-4 py-3.5 text-left text-[14px] font-bold leading-snug transition-colors',
                      showCorrect && 'border-emerald-500 bg-emerald-500/10 text-ink font-bold dark:border-emerald-400/70 dark:bg-emerald-400/15',
                      showWrong && 'border-rose-400 bg-rose-50 text-rose-800 line-through decoration-rose-500/70 dark:border-rose-400/60 dark:bg-rose-500/15 dark:text-rose-200',
                      !answered && 'border-ink/[0.07] bg-surface text-ink hover:border-ink/25 hover:bg-cream',
                      answered && !showCorrect && !showWrong && 'border-ink/[0.08] bg-surface text-ink/55',
                    )}
                  >
                    <span
                      className={cx(
                        'grid h-8 w-8 shrink-0 place-items-center rounded-xl text-[12.5px] font-extrabold',
                        showCorrect ? 'bg-mint text-white' : showWrong ? 'bg-rose-400 text-white' : 'bg-ink/[0.06] text-ink/55',
                      )}
                    >
                      {OPTION_LETTERS[idx]}
                    </span>
                    <span className="min-w-0 flex-1">{opt.translation}</span>
                  </motion.button>
                );
              })}
            </div>
            {answered && <AnswerFeedback word={choiceQ.word} isCorrect={selected === choiceQ.answerIndex} onNext={next} isLast={index + 1 >= total} />}
          </>
        )}

        {/* ── Режим 2: сборка слова из букв ────────────────────────────── */}
        {mode === 'letters' && letterQ && (
          <>
            <h2 className="text-center font-display text-[20px] font-semibold leading-snug text-ink sm:text-[23px]">
              Соберите слово из букв
            </h2>
            <div className="mt-5 flex flex-col items-center gap-3">
              <div
                className="flex h-24 w-24 items-center justify-center rounded-3xl text-[56px] shadow-soft"
                style={{ background: 'linear-gradient(135deg, #E9E2FF 0%, #C4B5FD 100%)' }}
                aria-hidden
              >
                {letterQ.word.emoji || '📘'}
              </div>
              <p className="text-balance text-center font-display text-[22px] font-semibold leading-snug text-ink">
                {letterQ.word.translation}
              </p>
              {letterQ.word.definition && (
                <p className="max-w-lg text-center text-[13px] font-medium leading-relaxed text-ink/55">
                  {letterQ.word.definition}
                </p>
              )}
              <div className="flex flex-wrap justify-center gap-1.5">
                <Badge tone={LEVEL_TONES[letterQ.word.level] ?? 'neutral'}>{letterQ.word.level}</Badge>
                <Badge tone="neutral">{letterQ.word.pos}</Badge>
                <Badge tone="outline">
                  {letterQ.target.length} {plural(letterQ.target.length, 'буква', 'буквы', 'букв')}
                </Badge>
              </div>
            </div>

            {/* Слоты */}
            <div className="mt-6 flex flex-wrap items-center justify-center gap-1.5 sm:gap-2">
              {letterQ.target.split('').map((_, pos) => {
                const tileIdx = placed[pos];
                const char = tileIdx !== undefined ? letterQ.tiles[tileIdx] : null;
                const isHintSlot = !char && hint && pos === placed.length;
                return (
                  <div
                    key={pos}
                    className={cx(
                      'grid h-11 w-9 place-items-center rounded-xl border-2 font-display text-[18px] font-semibold transition-colors sm:h-13 sm:w-11 sm:text-[21px]',
                      char && letterStatus === 'correct' && 'border-mint bg-mint/15 text-[#11684a] dark:text-[#A9C9DE]',
                      char && letterStatus === 'wrong' && 'border-rose-300 bg-rose-50 dark:bg-rose-500/10 text-rose-600 dark:text-rose-300',
                      char && letterStatus === 'idle' && 'border-ink bg-surface text-ink shadow-soft',
                      isHintSlot && 'border-dashed border-violet/50 bg-violet/[0.05] text-violet/60',
                      !char && !isHintSlot && 'border-ink/[0.12] bg-white/50 text-transparent',
                    )}
                  >
                    {char ?? (isHintSlot ? letterQ.target[pos] : '·')}
                  </div>
                );
              })}
            </div>

            {letterStatus === 'wrong' && (
              <p className="mt-3 text-center text-[12.5px] font-extrabold text-rose-600 dark:text-rose-300" role="status">
                Не то слово — буквы сброшены, попробуйте ещё раз.
              </p>
            )}

            {/* Плитки с буквами */}
            <div className="mt-5 flex flex-wrap justify-center gap-2">
              {letterQ.tiles.map((ch, tileIdx) => {
                const used = placed.includes(tileIdx);
                return (
                  <motion.button
                    key={tileIdx}
                    type="button"
                    disabled={used || answered || letterStatus !== 'idle'}
                    whileHover={used || answered ? undefined : { scale: 1.08, y: -3 }}
                    whileTap={used || answered ? undefined : { scale: 0.94 }}
                    transition={{ type: 'spring', stiffness: 420, damping: 24 }}
                    onClick={() => handleTile(tileIdx)}
                    className={cx(
                      'grid h-12 w-11 place-items-center rounded-2xl border-2 font-display text-[20px] font-semibold transition-colors sm:h-13 sm:w-12',
                      used
                        ? 'border-transparent bg-ink/[0.05] text-ink/20'
                        : 'border-ink/10 bg-surface text-ink shadow-soft hover:border-ink/30',
                    )}
                    aria-label={`Буква ${ch}`}
                  >
                    {ch}
                  </motion.button>
                );
              })}
            </div>

            {!answered && (
              <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
                <Button size="sm" variant="soft" onClick={eraseOne} icon={<Delete size={14} />} disabled={!placed.length}>
                  Стереть
                </Button>
                <Button size="sm" variant="ghost" onClick={clearAll} disabled={!placed.length}>
                  Очистить
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setHint(true)}
                  icon={<Lightbulb size={14} />}
                  disabled={hint || letterStatus !== 'idle'}
                >
                  {hint ? 'Подсказка открыта' : 'Подсказка'}
                </Button>
              </div>
            )}

            {answered && letterStatus === 'correct' && (
              <AnswerFeedback word={letterQ.word} isCorrect onNext={next} isLast={index + 1 >= total} />
            )}
          </>
        )}

        {/* ── Режим 3: аудирование ─────────────────────────────────────── */}
        {mode === 'listening' && choiceQ && (
          <>
            <h2 className="text-center font-display text-[20px] font-semibold leading-snug text-ink sm:text-[23px]">
              Какое слово вы услышали?
            </h2>
            <div className="mt-5 rounded-3xl bg-night p-5 text-white sm:p-6">
              <div className="flex flex-col items-center gap-3.5 text-center">
                <button
                  type="button"
                  onClick={() => {
                    playSound('click');
                    speak(choiceQ.word.word);
                  }}
                  className="group inline-flex items-center gap-3 rounded-full bg-lime px-5 py-3 text-[14px] font-extrabold text-night shadow-lime transition-transform duration-200 hover:scale-[1.03] active:scale-[0.97]"
                >
                  <span className="grid h-9 w-9 place-items-center rounded-full bg-night text-lime">
                    <Volume2 size={18} />
                  </span>
                  Прослушать слово
                </button>
                <div className="flex flex-wrap justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => speak(choiceQ.word.word, { rate: 0.6 })}
                    className="rounded-full border border-white/15 bg-white/[0.06] px-3.5 py-1.5 text-[12px] font-bold text-white/75 transition-colors hover:bg-white/10"
                  >
                    🐢 Медленнее · 0.6x
                  </button>
                  <button
                    type="button"
                    onClick={() => speak(choiceQ.word.word, { rate: 0.8 })}
                    className="rounded-full border border-white/15 bg-white/[0.06] px-3.5 py-1.5 text-[12px] font-bold text-white/75 transition-colors hover:bg-white/10"
                  >
                    Медленнее · 0.8x
                  </button>
                </div>
                <p className="text-[11.5px] font-semibold text-white/40">
                  Голос и скорость озвучки меняются в настройках
                </p>
              </div>
            </div>

            <div className="mt-6 grid gap-2.5 sm:grid-cols-2">
              {choiceQ.options.map((opt, idx) => {
                const isAnswer = idx === choiceQ.answerIndex;
                const isChosen = idx === selected;
                const showCorrect = answered && isAnswer;
                const showWrong = answered && isChosen && !isAnswer;
                return (
                  <motion.button
                    key={opt.id}
                    type="button"
                    disabled={answered}
                    whileHover={answered ? undefined : { scale: 1.015 }}
                    whileTap={answered ? undefined : { scale: 0.985 }}
                    onClick={() => choose(idx)}
                    className={cx(
                      'flex items-center gap-3 rounded-2xl border-2 px-4 py-3.5 text-left text-[15px] font-extrabold leading-snug transition-colors',
                      showCorrect && 'border-emerald-500 bg-emerald-500/10 text-ink font-bold dark:border-emerald-400/70 dark:bg-emerald-400/15',
                      showWrong && 'border-rose-400 bg-rose-50 text-rose-800 line-through decoration-rose-500/70 dark:border-rose-400/60 dark:bg-rose-500/15 dark:text-rose-200',
                      !answered && 'border-ink/[0.07] bg-surface text-ink hover:border-ink/25 hover:bg-cream',
                      answered && !showCorrect && !showWrong && 'border-ink/[0.08] bg-surface text-ink/55',
                    )}
                  >
                    <span
                      className={cx(
                        'grid h-8 w-8 shrink-0 place-items-center rounded-xl text-[12.5px] font-extrabold',
                        showCorrect ? 'bg-mint text-white' : showWrong ? 'bg-rose-400 text-white' : 'bg-ink/[0.06] text-ink/55',
                      )}
                    >
                      {OPTION_LETTERS[idx]}
                    </span>
                    <span className="min-w-0 flex-1">{opt.word}</span>
                  </motion.button>
                );
              })}
            </div>
            {answered && (
              <AnswerFeedback
                word={choiceQ.word}
                isCorrect={selected === choiceQ.answerIndex}
                onNext={next}
                isLast={index + 1 >= total}
              />
            )}
          </>
        )}
      </motion.div>
    </div>
  );
}

function navigateHome() {
  window.location.hash = '#/';
}

function AnswerFeedback({
  word,
  isCorrect,
  onNext,
  isLast,
}: {
  word: Word;
  isCorrect: boolean;
  onNext: () => void;
  isLast: boolean;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="mt-5"
    >
      <div
        className={cx(
          'flex items-center gap-3 rounded-2xl border px-4 py-3.5',
          isCorrect ? 'border-mint/40 bg-mint/[0.08]' : 'border-coral/40 bg-coral/[0.08]',
        )}
      >
        <WordVisual word={word} size="xs" className="shrink-0" />
        <div className="min-w-0 flex-1">
          <p className={cx('text-[13.5px] font-extrabold', isCorrect ? 'text-[#15805a] dark:text-[#A9C9DE]' : 'text-[#b3442a] dark:text-[#C7D2E6]')}>
            {isCorrect ? 'Верно!' : 'Не угадали. Правильный ответ:'}{' '}
            <span className="text-ink">{word.word}</span>
            <span className="font-bold text-ink/50"> — {word.translation}</span>
          </p>
          {word.examples[0] && (
            <p className="mt-1 text-[12.5px] font-medium leading-snug text-ink/60">{word.examples[0].en}</p>
          )}
        </div>
        <SpeakButton text={word.word} size="sm" variant="outline" />
      </div>
      <div className="mt-4 flex justify-end">
        <Button variant="primary" size="lg" onClick={onNext} iconRight={isLast ? <Trophy size={17} /> : <ArrowRight size={17} />}>
          {isLast ? 'Показать результат' : 'Следующее слово'}
        </Button>
      </div>
    </motion.div>
  );
}

export function GamesPage() {
  const navigate = useNavigate();
  const { state } = useProgress();
  const [mode, setMode] = useState<GameMode | null>(null);
  const [roundKey, setRoundKey] = useState(0);

  const all = useMemo(() => getAllWords(state.customWords), [state.customWords]);
  const level = state.placement?.level ?? null;
  const pool = useMemo(() => pickGamePool(all, state.srs, level), [all, state.srs, level]);

  const { sessions, correct, total } = state.gameStats;
  const accuracy = total ? Math.round((correct / total) * 100) : 0;

  const startMode = (m: GameMode) => {
    setMode(m);
    setRoundKey((k) => k + 1);
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  if (mode) {
    const info = MODES.find((m) => m.id === mode) ?? MODES[0];
    return (
      <div>
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMode(null)}
              className="inline-flex h-10 items-center gap-1.5 rounded-full border border-ink/10 bg-surface px-4 text-[13px] font-bold text-ink/65 transition-colors hover:text-ink"
            >
              <ArrowLeft size={16} /> Все игры
            </button>
            <div>
              <p className="eyebrow">Мини-игра</p>
              <h1 className="font-display text-[18px] font-semibold leading-tight text-ink sm:text-[22px]">{info.title}</h1>
            </div>
          </div>
          <div className="hidden gap-2 sm:flex">
            {MODES.filter((m) => m.id !== mode).map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => startMode(m.id)}
                className="inline-flex h-9 items-center gap-1.5 rounded-full bg-ink/[0.05] px-3.5 text-[12.5px] font-bold text-ink/60 transition-colors hover:bg-ink/10 hover:text-ink"
              >
                <m.icon size={14} /> {m.short}
              </button>
            ))}
          </div>
        </div>

        <GameRound
          key={`${mode}-${roundKey}`}
          mode={mode}
          pool={pool}
          all={all}
          onReplay={() => setRoundKey((k) => k + 1)}
          onSwitch={() => setMode(null)}
          onExit={() => setMode(null)}
        />
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        eyebrow="Практика в игровой форме"
        title="Мини-игры"
        description="Три коротких режима, чтобы закрепить слова иначе, чем в карточках: узнавание по образу, активное воспроизведение по буквам и понимание на слух. Каждый раунд — 10 заданий и XP в общую копилку."
      />

      {/* ── Общая статистика ─────────────────────────────────────────────── */}
      <motion.div variants={staggerContainer} initial="hidden" animate="show" className="mb-6 grid grid-cols-3 gap-3">
        {[
          { label: 'Раундов сыграно', value: sessions, icon: Gamepad2, tone: 'bg-night text-lime' },
          { label: 'Точность ответов', value: `${accuracy}%`, icon: Target, tone: 'bg-lime/50 text-ink' },
          { label: 'Верных ответов', value: correct, icon: Trophy, tone: 'bg-sun/30 text-[#8a6200] dark:text-[#D5DEEE]' },
        ].map((s) => {
          const Icon = s.icon;
          return (
            <motion.div key={s.label} variants={fadeUp} className="card flex items-center gap-3 p-4">
              <span className={cx('grid h-10 w-10 shrink-0 place-items-center rounded-2xl', s.tone)}>
                <Icon size={18} />
              </span>
              <div className="min-w-0">
                <p className="font-display text-[22px] font-semibold leading-none text-ink">{s.value}</p>
                <p className="mt-1 text-[11.5px] font-bold leading-snug text-ink/45">{s.label}</p>
              </div>
            </motion.div>
          );
        })}
      </motion.div>

      {/* ── Карточки режимов ─────────────────────────────────────────────── */}
      <motion.div
        variants={staggerContainer}
        initial="hidden"
        animate="show"
        className="grid gap-4 lg:grid-cols-3"
      >
        {MODES.map((m) => {
          const Icon = m.icon;
          const unavailable = m.id === 'listening' && pool.length < 4;
          return (
            <motion.article
              key={m.id}
              variants={fadeUp}
              whileHover={{ y: -5 }}
              transition={{ type: 'spring', stiffness: 320, damping: 26 }}
              className="card flex flex-col overflow-hidden"
            >
              <div className={cx('relative h-36 overflow-hidden bg-gradient-to-br p-5', m.accent)}>
                <span
                  className="pointer-events-none absolute -right-8 -top-10 h-36 w-36 rounded-full bg-white/40"
                  aria-hidden
                />
                <span
                  className="pointer-events-none absolute -bottom-10 right-16 h-24 w-24 rounded-full bg-white/25"
                  aria-hidden
                />
                <span className={cx('relative grid h-12 w-12 place-items-center rounded-2xl shadow-soft', m.iconBg)}>
                  <Icon size={23} />
                </span>
                <span className="absolute bottom-4 right-5 font-display text-[42px] font-semibold leading-none text-ink/10">
                  0{MODES.indexOf(m) + 1}
                </span>
              </div>
              <div className="flex flex-1 flex-col p-5">
                <h2 className="font-display text-[19px] font-semibold leading-snug text-ink">{m.title}</h2>
                <p className="mt-2 text-[13.5px] leading-relaxed text-ink/60">{m.description}</p>
                <ul className="mt-4 space-y-1.5">
                  {m.bullets.map((b) => (
                    <li key={b} className="flex items-center gap-2 text-[12.5px] font-bold text-ink/60">
                      <span className="h-1.5 w-1.5 rounded-full bg-lime ring-2 ring-lime/30" />
                      {b}
                    </li>
                  ))}
                </ul>
                <div className="mt-4 flex items-center gap-2 text-[12px] font-bold text-ink/40">
                  <Timer size={14} /> ≈ 2 минуты · {ROUND_SIZE} заданий
                </div>
                <div className="mt-auto pt-5">
                  <Button
                    variant="primary"
                    full
                    disabled={unavailable}
                    onClick={() => startMode(m.id)}
                    icon={<Play size={16} />}
                  >
                    {unavailable ? 'Недоступно' : 'Играть'}
                  </Button>
                </div>
              </div>
            </motion.article>
          );
        })}
      </motion.div>

      {/* ── Как это влияет на прогресс ───────────────────────────────────── */}
      <motion.section
        variants={fadeUp}
        initial="hidden"
        whileInView="show"
        viewport={viewportOnce}
        className="mt-6 flex flex-col items-start justify-between gap-4 rounded-[28px] border border-dashed border-ink/15 bg-white/50 p-5 sm:flex-row sm:items-center sm:p-6"
      >
        <div className="flex items-start gap-3.5">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-violet/12 text-violet">
            <Lightbulb size={20} />
          </span>
          <div>
            <p className="text-[14px] font-extrabold text-ink">Игры берут слова из вашего словаря — и встроенные, и добавленные вами</p>
            <p className="mt-1 max-w-2xl text-[13px] leading-relaxed text-ink/55">
              Сначала в раунд попадают слова, которые вы уже начали учить, затем — подходящие по уровню. За верные ответы
              начисляется XP, а серия активных дней сохраняется. Ошибки в конце раунда собираются в список «Стоит повторить».
            </p>
          </div>
        </div>
        <Button variant="outline" size="sm" onClick={() => navigate('/vocabulary')} className="shrink-0">
          Открыть словарь
        </Button>
      </motion.section>
    </div>
  );
}
