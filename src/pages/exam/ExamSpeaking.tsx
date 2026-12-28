import { motion } from 'framer-motion';
import { CheckCircle2, MessageCircle, Mic, Sparkles } from 'lucide-react';
import { useMemo, useState } from 'react';
import { SpeakButton } from '../../components/SpeakButton';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { SPEAKING_PHRASES } from '../../data/exam';
import { fadeUp, listItem, staggerContainer, viewportOnce } from '../../lib/motion';
import { playSound } from '../../lib/sound';
import { cx } from '../../lib/utils';
import { useProgress } from '../../store/ProgressContext';
import type { SpeakingPhrase } from '../../types';

type PartFilter = 'all' | SpeakingPhrase['part'];

const PART_TONES: Record<SpeakingPhrase['part'], 'violet' | 'coral' | 'sky' | 'mint'> = {
  'Part 1': 'mint',
  'Part 2': 'sky',
  'Part 3': 'violet',
  TOEFL: 'coral',
};

const FILTERS: Array<{ value: PartFilter; label: string; note: string }> = [
  { value: 'all', label: 'Все фразы', note: 'Весь банк' },
  { value: 'Part 1', label: 'IELTS Part 1', note: 'Простые вопросы о себе' },
  { value: 'Part 2', label: 'IELTS Part 2', note: 'Монолог 1–2 минуты' },
  { value: 'Part 3', label: 'IELTS Part 3', note: 'Дискуссия и аргументы' },
  { value: 'TOEFL', label: 'TOEFL Speaking', note: 'Independent + Integrated' },
];

function isPart(value: PartFilter): value is SpeakingPhrase['part'] {
  return value !== 'all';
}

export function ExamSpeaking() {
  const { state, recordExam } = useProgress();
  const [filter, setFilter] = useState<PartFilter>('all');
  const [practiced, setPracticed] = useState<Set<string>>(() => new Set());

  const list = useMemo(
    () => SPEAKING_PHRASES.filter((p) => !isPart(filter) || p.part === filter),
    [filter],
  );

  const totalPracticed = state.examStats.speakingPracticed;

  const markPracticed = (phrase: string) => {
    if (practiced.has(phrase)) return;
    setPracticed((prev) => new Set(prev).add(phrase));
    recordExam({ kind: 'speaking', xp: 3 });
    playSound('correct');
  };

  return (
    <div>
      {/* ── Вступление ───────────────────────────────────────────────────── */}
      <motion.section
        variants={fadeUp}
        initial="hidden"
        animate="show"
        className="relative mb-5 overflow-hidden rounded-[30px] border border-white/10 bg-night/75 p-5 text-white shadow-card backdrop-blur-xl sm:p-7"
      >
        <div
          className="pointer-events-none absolute -right-16 -top-24 h-72 w-72 rounded-full opacity-25"
          style={{ background: 'radial-gradient(circle, rgb(var(--silver)) 0%, transparent 70%)' }}
          aria-hidden
        />
        <div className="relative flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start gap-4">
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-accent text-night">
              <Mic size={22} />
            </span>
            <div>
              <p className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-accent">Speaking-банк</p>
              <h2 className="mt-1.5 text-balance font-display text-[21px] font-semibold leading-snug sm:text-[25px]">
                {SPEAKING_PHRASES.length} готовых фраз, которые звучат естественно
              </h2>
              <p className="mt-2 max-w-2xl text-[13.5px] leading-relaxed text-white/60">
                Прослушайте фразу и пример, повторите вслух своим голосом и отметьте «Отработано». Фразы сгруппированы
                по частям IELTS Speaking и формату TOEFL — используйте их как каркас для собственных ответов.
              </p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-3 rounded-2xl border border-white/[0.08] bg-white/[0.05] px-4 py-3">
            <Sparkles size={18} className="text-accent" />
            <div>
              <p className="font-display text-[22px] font-semibold leading-none">{totalPracticed}</p>
              <p className="mt-1 text-[11.5px] font-bold text-white/65">фраз отработано всего</p>
            </div>
          </div>
        </div>
      </motion.section>

      {/* ── Фильтр по частям ─────────────────────────────────────────────── */}
      <motion.div variants={fadeUp} initial="hidden" animate="show" className="no-scrollbar mb-5 flex gap-2 overflow-x-auto pb-1">
        {FILTERS.map((f) => {
          const active = filter === f.value;
          const count = f.value === 'all' ? SPEAKING_PHRASES.length : SPEAKING_PHRASES.filter((p) => p.part === f.value).length;
          return (
            <button
              key={f.value}
              type="button"
              onClick={() => {
                playSound('click');
                setFilter(f.value);
              }}
              aria-pressed={active}
              className={cx(
                'flex shrink-0 items-center gap-2 rounded-2xl border-2 px-4 py-2.5 text-[13px] font-extrabold transition-colors duration-200',
                active ? 'border-ink bg-night text-white' : 'border-transparent bg-surface text-ink/65 hover:border-ink/15 hover:text-ink',
              )}
            >
              {f.label}
              <span
                className={cx(
                  'rounded-full px-1.5 py-0.5 text-[10.5px] font-extrabold',
                  active ? 'bg-white/15 text-white/80' : 'bg-ink/[0.06] text-ink/60',
                )}
              >
                {count}
              </span>
            </button>
          );
        })}
      </motion.div>

      {/* ── Карточки фраз ────────────────────────────────────────────────── */}
      <motion.div
        key={filter}
        variants={staggerContainer}
        initial="hidden"
        animate="show"
        className="grid gap-4 md:grid-cols-2"
      >
        {list.map((p) => {
          const done = practiced.has(p.phrase);
          return (
            <motion.article key={p.phrase} variants={listItem} className="card flex flex-col p-5">
              <div className="flex items-start justify-between gap-3">
                <Badge tone={PART_TONES[p.part]} icon={<MessageCircle size={11} />}>
                  {p.part}
                </Badge>
                {done && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-silver/12 px-2.5 py-1 text-[11px] font-extrabold text-silver ">
                    <CheckCircle2 size={12} /> Отработано
                  </span>
                )}
              </div>

              <div className="mt-3.5 flex items-start justify-between gap-2">
                <h3 className="min-w-0 font-display text-[20px] font-semibold leading-snug text-ink sm:text-[22px]">
                  {p.phrase}
                </h3>
                <SpeakButton text={p.phrase} size="sm" variant="soft" className="shrink-0" />
              </div>
              <p className="mt-1.5 text-[14px] font-extrabold text-ink/60">{p.ru}</p>
              <p className="mt-2.5 text-[13px] leading-relaxed text-ink/65">{p.use}</p>

              <div className="mt-4 flex items-start gap-2.5 rounded-2xl bg-paper p-3.5">
                <p className="min-w-0 flex-1 text-[13.5px] font-semibold italic leading-relaxed text-ink/75">
                  “{p.example}”
                </p>
                <SpeakButton text={p.example} size="sm" variant="soft" className="shrink-0" />
              </div>

              <div className="mt-auto flex items-center justify-between gap-2 pt-4">
                <span className="text-[12px] font-semibold text-ink/65">Повторите вслух 2–3 раза</span>
                <Button
                  size="sm"
                  variant={done ? 'soft' : 'primary'}
                  disabled={done}
                  onClick={() => markPracticed(p.phrase)}
                  icon={done ? <CheckCircle2 size={14} /> : <Mic size={14} />}
                >
                  {done ? 'Готово' : 'Отработано'}
                </Button>
              </div>
            </motion.article>
          );
        })}
      </motion.div>

      <motion.p
        variants={fadeUp}
        initial="hidden"
        whileInView="show"
        viewport={viewportOnce}
        className="mt-6 text-center text-[12.5px] font-semibold leading-relaxed text-ink/60"
      >
        За каждую отработанную фразу начисляется +3 XP. Отметка сохраняется в статистике экзамена, а сама фраза снова
        доступна для практики.
      </motion.p>
    </div>
  );
}
