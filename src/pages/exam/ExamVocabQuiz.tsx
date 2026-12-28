import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, CheckCircle2, RotateCcw, Trophy, XCircle } from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import { SpeakButton } from '../../components/SpeakButton';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { ProgressBar } from '../../components/ui/ProgressBar';
import { RingProgress } from '../../components/ui/RingProgress';
import { EXAM_VOCAB } from '../../data/exam';
import { fadeUp, staggerContainer } from '../../lib/motion';
import { playSound } from '../../lib/sound';
import { cx, shuffle } from '../../lib/utils';
import { useProgress } from '../../store/ProgressContext';

const ROUND_SIZE = 8;
const OPTION_LETTERS = ['A', 'B', 'C', 'D', 'E'];

interface QuizQuestion {
  id: string;
  word: string;
  translation: string;
  definition: string;
  example: string;
  options: string[];
  correct: number;
}

function buildRound(): QuizQuestion[] {
  return shuffle(EXAM_VOCAB)
    .slice(0, ROUND_SIZE)
    .map((item) => {
      const indexed = item.options.map((text, index) => ({ text, index }));
      const mixed = shuffle(indexed);
      return {
        id: item.id,
        word: item.word,
        translation: item.translation,
        definition: item.definition,
        example: item.example,
        options: mixed.map((o) => o.text),
        correct: mixed.findIndex((o) => o.index === item.correct),
      };
    });
}

export function ExamVocabQuiz() {
  const { state, recordExam } = useProgress();
  const [roundKey, setRoundKey] = useState(0);
  const questions = useMemo(() => buildRound(), [roundKey]);
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [answers, setAnswers] = useState<boolean[]>([]);
  const [finished, setFinished] = useState(false);
  const [earnedXp, setEarnedXp] = useState(0);
  const recordedRef = useRef(false);

  const total = questions.length;
  const q = questions[index];
  const answered = selected !== null;
  const isCorrect = answered && selected === q.correct;
  const correctCount = answers.filter(Boolean).length;
  const best = state.examStats.vocabBest;

  const choose = (optionIdx: number) => {
    if (answered || finished || !q) return;
    const ok = optionIdx === q.correct;
    setSelected(optionIdx);
    setAnswers((prev) => [...prev, ok]);
    playSound(ok ? 'correct' : 'wrong');
  };

  const next = () => {
    if (!answered || finished) return;
    if (index + 1 >= total) {
      const finalAnswers = [...answers];
      const finalCorrect = finalAnswers.filter(Boolean).length;
      const percent = Math.round((finalCorrect / total) * 100);
      const xp = 6 + finalCorrect * 2;
      if (!recordedRef.current) {
        recordedRef.current = true;
        recordExam({ kind: 'vocab', percent, xp });
      }
      setEarnedXp(xp);
      setFinished(true);
      playSound('success');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      setIndex((i) => i + 1);
      setSelected(null);
    }
  };

  const restart = () => {
    recordedRef.current = false;
    setRoundKey((k) => k + 1);
    setIndex(0);
    setSelected(null);
    setAnswers([]);
    setFinished(false);
    setEarnedXp(0);
  };

  if (finished) {
    const percent = Math.round((correctCount / total) * 100);
    return (
      <motion.div variants={staggerContainer} initial="hidden" animate="show" className="mx-auto max-w-2xl">
        <motion.div variants={fadeUp} className="card overflow-hidden">
          <div className="relative overflow-hidden bg-night p-6 text-white sm:p-8">
            <div
              className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full opacity-30"
              style={{ background: 'radial-gradient(circle, rgb(var(--lime)) 0%, transparent 70%)' }}
              aria-hidden
            />
            <div className="relative flex flex-col items-center gap-6 sm:flex-row sm:justify-between">
              <div className="text-center sm:text-left">
                <p className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-lime">Academic Word List</p>
                <h2 className="mt-2 font-display text-[26px] font-semibold leading-tight sm:text-[32px]">
                  {percent >= 87 ? 'Превосходно!' : percent >= 62 ? 'Хороший результат!' : 'Стоит повторить слова'}
                </h2>
                <p className="mt-2.5 max-w-md text-[14px] leading-relaxed text-white/60">
                  Верно <b className="text-white">{correctCount}</b> из {total} ({percent}%). Начислено{' '}
                  <b className="text-lime">+{earnedXp} XP</b>. Лучший результат:{' '}
                  <b className="text-white">{Math.max(best, percent)}%</b>.
                </p>
              </div>
              <RingProgress value={percent} size={132} stroke={11} color="rgb(var(--lime))" track="rgba(255,255,255,0.12)">
                <span className="font-display text-[30px] font-semibold leading-none text-white">{percent}%</span>
                <span className="mt-1 text-[10px] font-extrabold uppercase tracking-[0.14em] text-white/45">результат</span>
              </RingProgress>
            </div>
          </div>
          <div className="p-5 sm:p-7">
            <ul className="space-y-2">
              {questions.map((item, i) => (
                <li key={item.id} className="flex items-center gap-3 rounded-2xl bg-surface p-3 shadow-soft">
                  <span
                    className={cx(
                      'grid h-8 w-8 shrink-0 place-items-center rounded-xl',
                      answers[i] ? 'bg-mint/15 text-[#15805a] dark:text-[#A9C9DE]' : 'bg-rose-100 dark:bg-rose-500/10 text-rose-600 dark:text-rose-300',
                    )}
                  >
                    {answers[i] ? <CheckCircle2 size={16} /> : <XCircle size={16} />}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[14px] font-extrabold text-ink">{item.word}</p>
                    <p className="truncate text-[12.5px] font-semibold text-ink/55">{item.translation}</p>
                  </div>
                  <SpeakButton text={item.word} size="sm" variant="soft" />
                </li>
              ))}
            </ul>
            <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
              <Button variant="primary" onClick={restart} icon={<RotateCcw size={16} />} className="flex-1">
                Новый раунд из 8 слов
              </Button>
            </div>
          </div>
        </motion.div>
      </motion.div>
    );
  }

  if (!q) return null;

  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="eyebrow">Тренажёр академической лексики</p>
          <h2 className="mt-1 font-display text-[20px] font-semibold leading-tight text-ink sm:text-[23px]">
            Выберите точный перевод
          </h2>
        </div>
        <div className="flex items-center gap-2.5">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-surface px-3 py-1.5 text-[12px] font-extrabold text-ink/55">
            <Trophy size={13} className="text-[#e0a400]" /> Лучший: {best ? `${best}%` : '—'}
          </span>
          <span className="rounded-full bg-night px-3.5 py-1.5 text-[12.5px] font-extrabold text-lime">
            {index + 1} / {total}
          </span>
        </div>
      </div>
      <ProgressBar value={(index / total) * 100} tone="coral" className="mb-4 h-2" />

      <AnimatePresence mode="wait">
        <motion.div
          key={`${roundKey}-${q.id}`}
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
          className="card p-5 sm:p-7"
        >
          <div className="rounded-3xl bg-night p-5 text-white sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <Badge tone="dark">AWL · академическое слово</Badge>
                <h3 className="mt-3 break-words font-display text-[30px] font-semibold leading-none tracking-tight text-lime sm:text-[38px]">
                  {q.word}
                </h3>
              </div>
              <SpeakButton text={q.word} size="md" variant="soft" />
            </div>
            <p className="mt-4 text-[14.5px] font-medium leading-relaxed text-white/80">{q.definition}</p>
            <div className="mt-4 flex items-start gap-2.5 rounded-2xl bg-white/[0.07] px-4 py-3">
              <p className="min-w-0 flex-1 text-[13.5px] font-medium italic leading-relaxed text-white/65">
                “{q.example}”
              </p>
              <SpeakButton text={q.example} size="sm" variant="dark" />
            </div>
          </div>

          <div className="mt-5 grid gap-2.5 sm:grid-cols-2">
            {q.options.map((option, idx) => {
              const chosen = selected === idx;
              const showCorrect = answered && idx === q.correct;
              const showWrong = answered && chosen && idx !== q.correct;
              return (
                <motion.button
                  key={`${option}-${idx}`}
                  type="button"
                  disabled={answered}
                  whileHover={answered ? undefined : { scale: 1.012 }}
                  whileTap={answered ? undefined : { scale: 0.988 }}
                  onClick={() => choose(idx)}
                  className={cx(
                    'flex w-full items-center gap-3 rounded-2xl border-2 px-4 py-3.5 text-left text-[14.5px] font-bold leading-snug transition-colors duration-200',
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
                  {isCorrect ? 'Верно!' : `Правильный перевод: ${q.translation}`}
                </p>
                <p className="mt-1.5 text-[13px] leading-relaxed text-ink/70">
                  <b className="text-ink">{q.word}</b> — {q.translation}. {q.definition}.
                </p>
              </motion.div>
            )}
          </AnimatePresence>

          <div className="mt-6 flex items-center justify-end">
            <Button
              variant={answered ? 'primary' : 'soft'}
              size="lg"
              disabled={!answered}
              onClick={next}
              iconRight={index + 1 >= total ? <Trophy size={17} /> : <ArrowRight size={17} />}
            >
              {index + 1 >= total ? 'Показать результат' : 'Следующее слово'}
            </Button>
          </div>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
