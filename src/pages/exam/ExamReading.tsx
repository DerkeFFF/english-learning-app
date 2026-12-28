import { motion } from 'framer-motion';
import { ArrowRight, CheckCircle2, Eraser, FileText, RotateCcw, Sparkles, XCircle } from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { READING_PASSAGES } from '../../data/exam';
import { fadeUp, staggerContainer } from '../../lib/motion';
import { playSound } from '../../lib/sound';
import { cx } from '../../lib/utils';
import { useProgress } from '../../store/ProgressContext';
import type { ReadingPassage } from '../../types';

interface BlankResult {
  correct: boolean;
  given: string;
}

export function ExamReading() {
  const { state } = useProgress();
  const { reading } = state.examStats;

  const firstUnfinished = READING_PASSAGES.find((p) => (reading[p.id]?.best ?? 0) < 100) ?? READING_PASSAGES[0];
  const [selectedId, setSelectedId] = useState(firstUnfinished.id);
  const passage = READING_PASSAGES.find((p) => p.id === selectedId) ?? READING_PASSAGES[0];

  return (
    <div>
      {/* ── Выбор текста ─────────────────────────────────────────────────── */}
      <div className="mb-5">
        <p className="eyebrow mb-3">Выберите текст</p>
        <div className="no-scrollbar -mx-1 flex gap-2.5 overflow-x-auto px-1 pb-2">
          {READING_PASSAGES.map((p) => {
            const stat = reading[p.id];
            const active = p.id === selectedId;
            const best = stat?.best ?? 0;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  playSound('click');
                  setSelectedId(p.id);
                }}
                aria-pressed={active}
                className={cx(
                  'flex w-[230px] shrink-0 flex-col rounded-2xl border-2 p-3.5 text-left transition-colors duration-200 sm:w-[250px]',
                  active ? 'border-ink bg-night text-white' : 'border-transparent bg-surface text-ink hover:border-ink/15',
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={cx(
                      'rounded-full px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wide',
                      active ? 'bg-lime text-night' : 'bg-coral/15 text-[#b3442a] dark:text-[#FF9A80]',
                    )}
                  >
                    {p.exam}
                  </span>
                  <span className={cx('text-[11px] font-extrabold', active ? 'text-white/55' : 'text-ink/40')}>
                    {p.blanks.length} пропусков
                  </span>
                </div>
                <span className="mt-2.5 line-clamp-2 text-[14px] font-extrabold leading-snug">{p.title}</span>
                <span className={cx('mt-1 text-[11.5px] font-bold', active ? 'text-white/50' : 'text-ink/45')}>
                  {p.topic} · {p.level}
                </span>
                <span className="mt-3 flex items-center gap-1.5 text-[11.5px] font-extrabold">
                  {best >= 100 ? (
                    <CheckCircle2 size={13} className="text-mint" />
                  ) : (
                    <FileText size={13} className={active ? 'text-lime' : 'text-ink/35'} />
                  )}
                  <span className={active ? 'text-white/70' : 'text-ink/55'}>
                    {stat ? `Лучший результат: ${best}% · попыток ${stat.attempts}` : 'Ещё не проходили'}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <ReadingRunner
        key={passage.id}
        passage={passage}
        onNext={() => {
          const idx = READING_PASSAGES.findIndex((p) => p.id === passage.id);
          setSelectedId(READING_PASSAGES[(idx + 1) % READING_PASSAGES.length].id);
        }}
      />
    </div>
  );
}

function ReadingRunner({ passage, onNext }: { passage: ReadingPassage; onNext: () => void }) {
  const { recordExam } = useProgress();
  const [filled, setFilled] = useState<Record<number, string>>({});
  const [activeBlank, setActiveBlank] = useState<number | null>(0);
  const [checked, setChecked] = useState(false);
  const [results, setResults] = useState<BlankResult[]>([]);
  const [earnedXp, setEarnedXp] = useState(0);
  const recordedRef = useRef(false);

  const blanksCount = passage.blanks.length;
  const allFilled = useMemo(
    () => passage.blanks.every((_, i) => Boolean(filled[i])),
    [filled, passage.blanks],
  );
  const filledCount = Object.values(filled).filter(Boolean).length;
  const usedWords = useMemo(() => new Set(Object.values(filled).filter(Boolean)), [filled]);

  const parts = useMemo(() => {
    const out: Array<{ type: 'text'; value: string } | { type: 'blank'; index: number }> = [];
    const regex = /\{\{(\d+)\}\}/g;
    let last = 0;
    let match: RegExpExecArray | null;
    while ((match = regex.exec(passage.text)) !== null) {
      if (match.index > last) out.push({ type: 'text', value: passage.text.slice(last, match.index) });
      out.push({ type: 'blank', index: Number(match[1]) });
      last = regex.lastIndex;
    }
    if (last < passage.text.length) out.push({ type: 'text', value: passage.text.slice(last) });
    return out;
  }, [passage.text]);

  const correctCount = results.filter((r) => r.correct).length;
  const percent = results.length ? Math.round((correctCount / results.length) * 100) : 0;

  const clickBlank = (idx: number) => {
    if (checked) return;
    playSound('click');
    if (filled[idx]) {
      // Клик по заполненному пропуску очищает его и делает активным.
      setFilled((prev) => {
        const next = { ...prev };
        delete next[idx];
        return next;
      });
    }
    setActiveBlank(idx);
  };

  const clickWord = (word: string) => {
    if (checked) return;
    playSound('click');
    let blankIdx: number;
    if (activeBlank !== null) {
      blankIdx = activeBlank;
    } else {
      const empty = passage.blanks.findIndex((_, i) => !filled[i]);
      if (empty < 0) {
        // Все пропуски заполнены — активируем первый, чтобы можно было заменить слово.
        setActiveBlank(0);
        return;
      }
      blankIdx = empty;
    }

    // Одно слово банка не может стоять в двух пропусках: убираем его из прежнего места.
    const next: Record<number, string> = {};
    for (const [key, value] of Object.entries(filled)) {
      if (value !== word && Number(key) !== blankIdx) next[Number(key)] = value;
    }
    next[blankIdx] = word;
    setFilled(next);

    // Переводим фокус на следующий незаполненный пропуск.
    const nextEmpty = passage.blanks.findIndex((_, i) => !next[i]);
    setActiveBlank(nextEmpty >= 0 ? nextEmpty : null);
  };

  const check = () => {
    if (!allFilled || checked) return;
    const res: BlankResult[] = passage.blanks.map((b, i) => {
      const given = filled[i] ?? '';
      return { correct: given.trim().toLowerCase() === b.answer.trim().toLowerCase(), given };
    });
    const correct = res.filter((r) => r.correct).length;
    const pct = Math.round((correct / blanksCount) * 100);
    const xp = 6 + correct * 2;
    setResults(res);
    setChecked(true);
    setEarnedXp(xp);
    playSound(pct >= 60 ? 'success' : 'wrong');
    if (!recordedRef.current) {
      recordedRef.current = true;
      recordExam({ kind: 'reading', passageId: passage.id, percent: pct, xp });
    }
  };

  const reset = () => {
    setFilled({});
    setActiveBlank(0);
    setChecked(false);
    setResults([]);
    setEarnedXp(0);
    recordedRef.current = false;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const bankWords = passage.bank;

  return (
    <motion.div variants={staggerContainer} initial="hidden" animate="show" className="grid gap-5 lg:grid-cols-[1.35fr_0.65fr] lg:items-start">
      {/* ── Текст ────────────────────────────────────────────────────────── */}
      <motion.article variants={fadeUp} className="card overflow-hidden">
        <div className="border-b border-ink/[0.06] p-5 sm:p-6">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="coral">{passage.exam}</Badge>
            <Badge tone="neutral">{passage.topic}</Badge>
            <Badge tone="outline">{passage.level}</Badge>
          </div>
          <h2 className="mt-3 text-balance font-display text-[22px] font-semibold leading-snug text-ink sm:text-[26px]">
            {passage.title}
          </h2>
          <p className="mt-1.5 text-[13px] font-semibold text-ink/50">
            Вставьте подходящие слова из банка в пропуски. {blanksCount} пропусков, в банке {bankWords.length} слов — три лишних.
          </p>
        </div>

        <div className="p-5 sm:p-6">
          <p className="text-[15.5px] leading-[2.05] text-ink/85 sm:text-[16.5px]">
            {parts.map((part, i) => {
              if (part.type === 'text') return <span key={i}>{part.value}</span>;
              const idx = part.index;
              const value = filled[idx];
              const res = checked ? results[idx] : undefined;
              const isActive = activeBlank === idx && !checked;
              return (
                <button
                  key={i}
                  type="button"
                  disabled={checked}
                  onClick={() => clickBlank(idx)}
                  title={passage.blanks[idx]?.hint}
                  className={cx(
                    'mx-0.5 inline-flex min-w-[92px] max-w-full items-center justify-center gap-1 rounded-xl border-2 px-2.5 py-0.5 align-baseline text-[14.5px] font-extrabold leading-snug transition-colors duration-150',
                    !value && isActive && 'border-violet bg-violet/[0.07] text-violet',
                    !value && !isActive && 'border-dashed border-ink/25 bg-paper text-ink/35 hover:border-ink/45',
                    value && !checked && 'border-ink bg-night text-lime',
                    value && checked && res?.correct && 'border-mint bg-mint/15 text-[#11684a] dark:text-[#6EE7B7]',
                    value && checked && !res?.correct && 'border-rose-300 bg-rose-50 dark:bg-rose-500/15 text-rose-700 dark:text-rose-300 line-through decoration-rose-400/60',
                  )}
                >
                  {value ? (
                    <>
                      {checked && res?.correct && <CheckCircle2 size={13} className="shrink-0" />}
                      {checked && !res?.correct && <XCircle size={13} className="shrink-0" />}
                      {value}
                    </>
                  ) : (
                    <span className="font-bold">{idx + 1}</span>
                  )}
                </button>
              );
            })}
          </p>

          {checked && (
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3 }}
              className={cx(
                'mt-6 rounded-3xl border p-4 sm:p-5',
                percent >= 60 ? 'border-mint/40 bg-mint/[0.07]' : 'border-coral/40 bg-coral/[0.07]',
              )}
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span
                    className={cx(
                      'grid h-11 w-11 shrink-0 place-items-center rounded-2xl text-white',
                      percent >= 60 ? 'bg-mint' : 'bg-coral',
                    )}
                  >
                    <Sparkles size={20} />
                  </span>
                  <div>
                    <p className="font-display text-[19px] font-semibold leading-tight text-ink">
                      {percent >= 60 ? 'Текст разобран!' : 'Есть над чем поработать'}
                    </p>
                    <p className="text-[12.5px] font-bold text-ink/55">
                      Верно {correctCount} из {blanksCount} · {percent}% · +{earnedXp} XP
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button size="sm" variant="outline" onClick={reset} icon={<RotateCcw size={14} />}>
                    Ещё раз
                  </Button>
                  <Button size="sm" variant="primary" onClick={onNext} iconRight={<ArrowRight size={14} />}>
                    Следующий текст
                  </Button>
                </div>
              </div>

              <p className="mt-4 text-[13.5px] leading-relaxed text-ink/70">{passage.explanation}</p>
            </motion.div>
          )}
        </div>
      </motion.article>

      {/* ── Банк слов и подсказки ────────────────────────────────────────── */}
      <motion.aside variants={fadeUp} className="space-y-4 lg:sticky lg:top-24">
        <section className="card p-4 sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <p className="eyebrow">Банк слов</p>
            <span className="text-[11.5px] font-extrabold text-ink/45">
              {filledCount} / {blanksCount} заполнено
            </span>
          </div>
          <p className="mt-2 text-[12px] font-semibold leading-relaxed text-ink/50">
            {checked
              ? 'Проверка выполнена. Нажмите «Ещё раз», чтобы попробовать снова.'
              : activeBlank !== null
                ? `Активен пропуск №${activeBlank + 1}. Нажмите слово, чтобы вставить его.`
                : 'Нажмите на пропуск в тексте, затем выберите слово.'}
          </p>
          <div className="mt-3.5 flex flex-wrap gap-2">
            {bankWords.map((word) => {
              const used = usedWords.has(word);
              return (
                <motion.button
                  key={word}
                  type="button"
                  disabled={checked}
                  whileHover={checked ? undefined : { scale: 1.04, y: -2 }}
                  whileTap={checked ? undefined : { scale: 0.96 }}
                  transition={{ type: 'spring', stiffness: 420, damping: 26 }}
                  onClick={() => clickWord(word)}
                  className={cx(
                    'rounded-xl border-2 px-3 py-2 text-[13px] font-extrabold leading-none transition-colors',
                    used
                      ? 'border-ink/[0.06] bg-paper text-ink/30'
                      : 'border-ink/10 bg-surface text-ink shadow-soft hover:border-ink/35',
                    checked && 'cursor-default',
                  )}
                >
                  {word}
                </motion.button>
              );
            })}
          </div>
          {!checked && (
            <div className="mt-4 flex flex-wrap gap-2">
              <Button size="sm" variant="primary" disabled={!allFilled} onClick={check} icon={<CheckCircle2 size={15} />}>
                Проверить
              </Button>
              <Button
                size="sm"
                variant="ghost"
                disabled={filledCount === 0}
                onClick={() => {
                  setFilled({});
                  setActiveBlank(0);
                }}
                icon={<Eraser size={14} />}
              >
                Очистить
              </Button>
            </div>
          )}
        </section>

        <section className="card p-4 sm:p-5">
          <p className="eyebrow">Подсказки к пропускам</p>
          <ul className="mt-3 space-y-2">
            {passage.blanks.map((b, i) => {
              const res = checked ? results[i] : undefined;
              return (
                <li
                  key={i}
                  className={cx(
                    'flex items-start gap-2.5 rounded-2xl px-3 py-2.5 text-[12.5px] leading-snug',
                    checked
                      ? res?.correct
                        ? 'bg-mint/[0.09]'
                        : 'bg-rose-50 dark:bg-rose-500/15'
                      : activeBlank === i
                        ? 'bg-violet/[0.08]'
                        : 'bg-paper',
                  )}
                >
                  <span
                    className={cx(
                      'mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-md text-[10.5px] font-extrabold',
                      checked
                        ? res?.correct
                          ? 'bg-mint text-white'
                          : 'bg-rose-400 text-white'
                        : 'bg-night text-lime',
                    )}
                  >
                    {i + 1}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold text-ink/65">{b.hint}</span>
                    {checked ? (
                      <span className="mt-1 block font-extrabold text-ink">
                        {res?.correct ? (
                          <>Верно: {b.answer}</>
                        ) : (
                          <>
                            Ваш ответ: <span className="text-rose-600 dark:text-rose-300 line-through">{res?.given}</span> · Верно:{' '}
                            <span className="text-[#11684a] dark:text-[#6EE7B7]">{b.answer}</span>
                          </>
                        )}
                      </span>
                    ) : filled[i] ? (
                      <span className="mt-1 block font-extrabold text-ink">{filled[i]}</span>
                    ) : null}
                  </span>
                </li>
              );
            })}
          </ul>
        </section>
      </motion.aside>
    </motion.div>
  );
}
