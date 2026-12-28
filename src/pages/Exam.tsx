import { motion } from 'framer-motion';
import { BookOpenText, GraduationCap, Mic, PenLine, Sparkles } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { PageHeader } from '../components/ui/PageHeader';
import { Segmented } from '../components/ui/Segmented';
import { EXAM_FACTS, EXAM_VOCAB, READING_PASSAGES, SPEAKING_PHRASES, WRITING_UPGRADES } from '../data/exam';
import { fadeUp, staggerContainer } from '../lib/motion';
import { playSound } from '../lib/sound';
import { cx, plural } from '../lib/utils';
import { useProgress } from '../store/ProgressContext';
import { ExamReading } from './exam/ExamReading';
import { ExamSpeaking } from './exam/ExamSpeaking';
import { ExamVocabQuiz } from './exam/ExamVocabQuiz';
import { ExamWriting } from './exam/ExamWriting';

type TabId = 'vocab' | 'reading' | 'writing' | 'speaking';

interface TabInfo {
  id: TabId;
  label: string;
  icon: typeof Sparkles;
  description: string;
}

const TABS: TabInfo[] = [
  {
    id: 'vocab',
    label: 'Академическая лексика',
    icon: Sparkles,
    description: 'AWL-квиз: определения и точный перевод академических слов.',
  },
  {
    id: 'reading',
    label: 'Reading',
    icon: BookOpenText,
    description: 'Текст с пропусками: выберите слово из банка и проверьте себя.',
  },
  {
    id: 'writing',
    label: 'Writing',
    icon: PenLine,
    description: 'Замена простых фраз на академические синонимы для Task 1–2.',
  },
  {
    id: 'speaking',
    label: 'Speaking',
    icon: Mic,
    description: 'Банк фраз для IELTS Part 1–3 и TOEFL с примерами и озвучкой.',
  },
];

export function ExamPage() {
  const { state } = useProgress();
  const [tab, setTab] = useState<TabId>('vocab');
  const { examStats } = state;

  const readingDone = READING_PASSAGES.filter((p) => (examStats.reading[p.id]?.best ?? 0) >= 60).length;
  const counters: Record<TabId, { value: string; label: string }> = {
    vocab: { value: examStats.vocabBest ? `${examStats.vocabBest}%` : '—', label: 'лучший AWL-квиз' },
    reading: { value: `${readingDone}/${READING_PASSAGES.length}`, label: 'текстов на 60%+' },
    writing: { value: examStats.writingBest ? `${examStats.writingBest}%` : '—', label: 'лучший Writing' },
    speaking: { value: `${examStats.speakingPracticed}`, label: 'фраз отработано' },
  };

  const current = TABS.find((t) => t.id === tab) ?? TABS[0];

  const content: Record<TabId, ReactNode> = {
    vocab: <ExamVocabQuiz />,
    reading: <ExamReading />,
    writing: <ExamWriting />,
    speaking: <ExamSpeaking />,
  };

  return (
    <div>
      <PageHeader
        eyebrow="IELTS Academic & TOEFL iBT"
        title="Подготовка к экзамену"
        description="Четыре тренажёра: академическая лексика, Reading с пропусками, апгрейд Writing и Speaking-фразы. Прогресс по каждому разделу сохраняется и идёт в общую статистику."
      />

      {/* ── Сводка ───────────────────────────────────────────────────────── */}
      <motion.div variants={staggerContainer} initial="hidden" animate="show" className="mb-5 grid gap-3.5 lg:grid-cols-[1.1fr_0.9fr]">
        <motion.div variants={fadeUp} className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {TABS.map((t) => {
            const c = counters[t.id];
            const active = t.id === tab;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  playSound('click');
                  setTab(t.id);
                }}
                aria-pressed={active}
                className={cx(
                  'card flex flex-col items-start gap-2 p-4 text-left transition-colors duration-200',
                  active ? 'border-ink/20 ring-2 ring-lime' : 'hover:border-ink/15',
                )}
              >
                <span className={cx('grid h-9 w-9 place-items-center rounded-xl', active ? 'bg-night text-lime' : 'bg-ink/[0.06] text-ink/60')}>
                  <t.icon size={17} />
                </span>
                <span className="font-display text-[19px] font-semibold leading-none text-ink">{c.value}</span>
                <span className="text-[11.5px] font-bold leading-tight text-ink/45">{c.label}</span>
              </button>
            );
          })}
        </motion.div>

        <motion.div variants={fadeUp} className="card flex flex-col justify-between gap-4 p-5">
          <div className="flex items-start gap-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-coral/15 text-[#c94d30] dark:text-[#C7D2E6]">
              <GraduationCap size={19} />
            </span>
            <div className="space-y-2.5">
              {EXAM_FACTS.map((f) => (
                <div key={f.label}>
                  <p className="text-[12.5px] font-extrabold text-ink">{f.label}</p>
                  <p className="text-[12px] leading-snug text-ink/55">{f.value}</p>
                  <p className="text-[11.5px] font-bold text-ink/40">{f.note}</p>
                </div>
              ))}
            </div>
          </div>
          <p className="text-[11.5px] font-semibold text-ink/40">
            В базе: {EXAM_VOCAB.length} AWL-слов, {READING_PASSAGES.length} Reading-текстов, {WRITING_UPGRADES.length}{' '}
            {plural(WRITING_UPGRADES.length, 'Writing-фраза', 'Writing-фразы', 'Writing-фраз')}, {SPEAKING_PHRASES.length} Speaking-фраз.
          </p>
        </motion.div>
      </motion.div>

      {/* ── Переключатель раздела ────────────────────────────────────────── */}
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Segmented
          ariaLabel="Раздел экзамена"
          options={TABS.map((t) => ({ value: t.id, label: t.label }))}
          value={tab}
          onChange={(value) => setTab(value)}
          className="w-full sm:w-auto"
        />
        <p className="text-[12.5px] font-semibold text-ink/50">{current.description}</p>
      </div>

      <motion.div key={tab} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}>
        {content[tab]}
      </motion.div>
    </div>
  );
}
