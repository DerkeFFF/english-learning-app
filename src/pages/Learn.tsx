import { motion } from 'framer-motion';
import {
  BookOpen,
  CheckCircle2,
  ChevronRight,
  Circle,
  Clock3,
  Layers,
  Lock,
  Play,
  RotateCcw,
  Sparkles,
  SpellCheck,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { SpeakButton } from '../components/SpeakButton';
import { Badge, LEVEL_TONES } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Modal } from '../components/ui/Modal';
import { PageHeader } from '../components/ui/PageHeader';
import { ProgressBar } from '../components/ui/ProgressBar';
import { WordVisual } from '../components/WordVisual';
import { ModuleIcon } from '../components/WordIcon';
import { GRAMMAR_RULES, grammarByStage } from '../data/grammar';
import { MODULES, STAGES, STAGE_ACCENT, modulesByStage } from '../data/stages';
import { getAllWords, wordsByModule } from '../data/words';
import { fadeUp, listItem, staggerContainer, viewportOnce } from '../lib/motion';
import { computeDailyGoal } from '../lib/plan';
import { moduleCounts, stageCounts } from '../lib/stats';
import { cx, plural } from '../lib/utils';
import { useProgress } from '../store/ProgressContext';
import type { CEFR, Module, SrsCard, StageId, Word } from '../types';

type StageTab = '1' | '2' | '3';

function recommendedStage(level: CEFR | undefined): StageId {
  if (!level) return 1;
  if (level === 'A1' || level === 'A2') return 1;
  if (level === 'B1' || level === 'B2') return 2;
  return 3;
}

function wordStatus(card: SrsCard | undefined, now: number): { label: string; tone: 'neutral' | 'sun' | 'mint' } {
  if (!card || card.firstLearnedAt === 0) return { label: 'Новое', tone: 'neutral' };
  if (card.status === 'review' && card.dueAt > now) return { label: 'Изучено', tone: 'mint' };
  if (card.dueAt <= now) return { label: 'К повторению', tone: 'sun' };
  return { label: 'В изучении', tone: 'sun' };
}

export function LearnPage() {
  const navigate = useNavigate();
  const { state } = useProgress();
  const { plan, srs, customWords, placement, rules } = state;
  const goal = useMemo(() => computeDailyGoal(state), [state]);
  const recStage = recommendedStage(placement?.level);

  const [stageTab, setStageTab] = useState<StageTab>(String(recStage) as StageTab);
  const stageId = Number(stageTab) as StageId;
  const stage = STAGES.find((s) => s.id === stageId) ?? STAGES[0];
  const modules = modulesByStage(stageId);
  const stageProg = useMemo(() => stageCounts(stageId, srs, customWords), [stageId, srs, customWords]);
  const stageRules = useMemo(() => grammarByStage(stageId), [stageId]);
  const rulesDoneInStage = stageRules.filter((r) => rules[r.id]?.completed).length;

  const [openModule, setOpenModule] = useState<Module | null>(null);
  const openWords = useMemo(
    () => (openModule ? wordsByModule(openModule.id, customWords) : []),
    [openModule, customWords],
  );
  const now = Date.now();

  const reviewDue = goal.reviewDue;
  const newRemaining = Math.max(0, goal.newTarget - goal.newDone);
  const rulesRemaining = Math.max(0, goal.rulesTarget - goal.rulesDone);
  const smartTotal = Math.min(reviewDue, Math.max(4, plan.dailyReviews)) + newRemaining;
  const hasSmart = smartTotal > 0;
  const customCount = customWords.length;

  return (
    <div>
      <PageHeader
        eyebrow="Программа обучения"
        title="Учёба"
        description="Три этапа от первых слов до экзаменационного уровня. Этапы рекомендуются по результатам теста, но любая тема открыта — выбирайте то, что нужно сейчас."
        actions={
          <Button size="md" variant="outline" onClick={() => navigate('/grammar')} icon={<SpellCheck size={16} />}>
            Грамматика
          </Button>
        }
      />

      {/* ── Умная сессия ─────────────────────────────────────────────────── */}
      <motion.section
        variants={fadeUp}
        initial="hidden"
        animate="show"
        className="relative mb-7 overflow-hidden rounded-[30px] border border-white/10 bg-night/75 p-5 text-white shadow-card backdrop-blur-xl sm:p-7"
      >
        <div
          className="pointer-events-none absolute -right-16 -top-24 h-72 w-72 rounded-full opacity-25"
          style={{ background: 'radial-gradient(circle, rgb(var(--silver)) 0%, transparent 70%)' }}
          aria-hidden
        />
        <div className="relative flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start gap-4">
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-accent text-night">
              <Sparkles size={22} />
            </span>
            <div>
              <p className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-accent">Умная сессия</p>
              <h2 className="mt-1.5 font-display text-[21px] font-semibold leading-snug sm:text-[25px]">
                {hasSmart
                  ? reviewDue > 0
                    ? `Пора повторить: ${Math.min(reviewDue, Math.max(4, plan.dailyReviews))} ${plural(Math.min(reviewDue, Math.max(4, plan.dailyReviews)), 'слово', 'слова', 'слов')} ждёт`
                    : `Выучить ${newRemaining} ${plural(newRemaining, 'новое слово', 'новых слова', 'новых слов')} по плану`
                  : 'Слова и повторения на сегодня закрыты'}
              </h2>
              <p className="mt-1.5 max-w-xl text-[13.5px] leading-relaxed text-white/60">
                {hasSmart
                  ? `Сначала просроченные повторения (${Math.min(reviewDue, Math.max(4, plan.dailyReviews))}), затем новые слова (${newRemaining}). Оценка SM-2 сама рассчитает следующий интервал.`
                  : `Дневная норма выполнена. Можно взять ещё 5 слов сверх плана или закрепить материал играми${rulesRemaining > 0 ? ' и грамматикой' : ''}.`}
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.08] px-3 py-1.5 text-[12px] font-bold text-white/75">
                  <RotateCcw size={13} className="text-accent" /> К повторению: {reviewDue}
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.08] px-3 py-1.5 text-[12px] font-bold text-white/75">
                  <Layers size={13} className="text-accent" /> Новых по плану: {newRemaining}
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.08] px-3 py-1.5 text-[12px] font-bold text-white/75">
                  <SpellCheck size={13} className="text-accent" /> Правил сегодня: {rulesRemaining > 0 ? rulesRemaining : 'готово'}
                </span>
              </div>
            </div>
          </div>
          <div className="flex shrink-0 flex-col gap-2.5 sm:flex-row lg:flex-col">
            {hasSmart ? (
              <Button variant="lime" size="xl" accent onClick={() => navigate('/study')} icon={<Play size={18} />}>
                Начать занятие
              </Button>
            ) : (
              <>
                <Button variant="lime" size="lg" onClick={() => navigate('/study?extra=5')} icon={<Play size={17} />}>
                  Учить ещё 5 слов
                </Button>
                {rulesRemaining > 0 && (
                  <Button
                    size="md"
                    onClick={() => navigate('/grammar')}
                    className="border border-white/15 bg-white/[0.06] text-white hover:bg-white/10"
                  >
                    К грамматике
                  </Button>
                )}
              </>
            )}
          </div>
        </div>
      </motion.section>

      {/* ── Этапы ────────────────────────────────────────────────────────── */}
      <motion.div variants={fadeUp} initial="hidden" animate="show" className="mb-5">
        <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
          {STAGES.map((s) => {
            const key = String(s.id) as StageTab;
            const active = key === stageTab;
            const prog = stageCounts(s.id, srs, customWords);
            const accent = STAGE_ACCENT[s.accent];
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => setStageTab(key)}
                aria-pressed={active}
                className={cx(
                  'flex min-w-[190px] shrink-0 items-center gap-3 rounded-2xl border-2 px-4 py-3 text-left transition-colors duration-200',
                  active ? 'border-ink bg-night text-white' : 'border-transparent bg-surface text-ink hover:border-ink/15',
                )}
              >
                <span
                  className={cx(
                    'grid h-9 w-9 shrink-0 place-items-center rounded-xl font-display text-sm font-bold',
                    accent.bg,
                    accent.text,
                  )}
                >
                  {s.id}
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-[13.5px] font-extrabold">{s.eyebrow.split('·')[1]?.trim() ?? s.eyebrow}</span>
                  <span className={cx('mt-0.5 block text-[11.5px] font-bold', active ? 'text-white/65' : 'text-ink/60')}>
                    {s.levels.join(' · ')} · {prog.percent}%
                  </span>
                </span>
                {key === String(recStage) && (
                  <span
                    className={cx(
                      'ml-auto hidden shrink-0 rounded-full px-2 py-0.5 text-[9.5px] font-extrabold uppercase tracking-wide sm:inline',
                      active ? 'bg-accent text-night' : 'bg-accent/50 text-night',
                    )}
                  >
                    Вам
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </motion.div>

      {/* ── Баннер этапа ─────────────────────────────────────────────────── */}
      <motion.section
        key={stage.id}
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
        className="card mb-5 p-5 sm:p-6"
      >
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="eyebrow">{stage.eyebrow}</span>
              {stageId === recStage && (
                <Badge tone="lime" icon={<Sparkles size={11} />}>
                  Рекомендуемый этап
                </Badge>
              )}
              {stage.levels.map((lv) => (
                <Badge key={lv} tone={LEVEL_TONES[lv]}>
                  {lv}
                </Badge>
              ))}
            </div>
            <h2 className="mt-2.5 font-display text-[22px] font-semibold leading-snug text-ink sm:text-[26px]">
              {stage.title}
            </h2>
            <p className="mt-2 text-[14px] leading-relaxed text-ink/60">{stage.description}</p>
          </div>
          <div className="w-full shrink-0 rounded-2xl bg-paper p-4 lg:w-72">
            <div className="flex items-baseline justify-between">
              <span className="text-[12px] font-extrabold uppercase tracking-wide text-ink/60">Прогресс этапа</span>
              <span className="font-display text-lg font-semibold text-ink">{stageProg.percent}%</span>
            </div>
            <ProgressBar value={stageProg.percent} tone={stage.accent === 'violet' ? 'violet' : stage.accent === 'coral' ? 'coral' : 'lime'} className="mt-2.5 h-2" />
            <p className="mt-2.5 text-[12px] font-semibold text-ink/65">
              Изучено {stageProg.learned} из {stageProg.total} {plural(stageProg.total, 'слова', 'слов', 'слов')} ·{' '}
              {modules.length} {plural(modules.length, 'модуль', 'модуля', 'модулей')}
            </p>
            <button
              type="button"
              onClick={() => navigate(`/grammar?stage=${stageId}`)}
              className="mt-3 flex w-full items-center justify-between gap-2 rounded-xl bg-surface px-3 py-2.5 text-left text-[12.5px] font-extrabold text-ink shadow-soft transition-colors hover:bg-cream"
            >
              <span className="inline-flex items-center gap-2">
                <SpellCheck size={15} className="text-silver" />
                Грамматика этапа
              </span>
              <span className="text-ink/60">
                {rulesDoneInStage}/{stageRules.length}
                <ChevronRight size={14} className="ml-0.5 inline" />
              </span>
            </button>
          </div>
        </div>
      </motion.section>

      {/* ── Модули ───────────────────────────────────────────────────────── */}
      <motion.div
        key={`modules-${stageId}`}
        variants={staggerContainer}
        initial="hidden"
        animate="show"
        className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3"
      >
        {modules.map((mod) => {
          const counts = moduleCounts(mod.id, srs, customWords);
          const accent = STAGE_ACCENT[mod.accent];
          const locked = stageProg.percent < mod.unlockPercent;
          const complete = counts.total > 0 && counts.percent === 100;
          const modWords = getAllWords(customWords).filter((w) => w.moduleId === mod.id);
          return (
            <motion.article
              key={mod.id}
              variants={listItem}
              whileHover={{ y: -4 }}
              transition={{ type: 'spring', stiffness: 320, damping: 26 }}
              className="card flex flex-col p-5"
            >
              <div className="flex items-start justify-between gap-3">
                <span className={cx('grid h-12 w-12 shrink-0 place-items-center rounded-2xl', accent.bg, accent.text)}>
                  <ModuleIcon name={mod.icon} size={22} />
                </span>
                <div className="flex flex-wrap justify-end gap-1.5">
                  {mod.levels.map((lv) => (
                    <Badge key={lv} tone={LEVEL_TONES[lv]}>
                      {lv}
                    </Badge>
                  ))}
                </div>
              </div>

              <button
                type="button"
                onClick={() => setOpenModule(mod)}
                className="mt-4 text-left"
                title="Посмотреть слова модуля"
              >
                <h3 className="font-display text-[17px] font-semibold leading-snug text-ink transition-colors group-hover:text-ink/80">
                  {mod.title}
                </h3>
                <p className="mt-1 text-[12px] font-bold text-ink/65">{mod.subtitle}</p>
              </button>
              <p className="mt-2.5 line-clamp-2 text-[13px] leading-relaxed text-ink/60">{mod.description}</p>

              <div className="mt-3 flex flex-wrap gap-1">
                {modWords.slice(0, 5).map((w) => (
                  <span
                    key={w.id}
                    className="rounded-full bg-paper px-2 py-0.5 text-[11px] font-bold text-ink/65"
                    title={w.translation}
                  >
                    {w.word}
                  </span>
                ))}
                {modWords.length > 5 && (
                  <span className="rounded-full px-1.5 py-0.5 text-[11px] font-bold text-ink/65">
                    +{modWords.length - 5}
                  </span>
                )}
              </div>

              <div className="mt-4">
                <div className="flex items-center justify-between text-[12px] font-extrabold">
                  <span className="text-ink/65">
                    {counts.learned} / {counts.total} {plural(counts.total, 'слово', 'слова', 'слов')}
                  </span>
                  <span className={complete ? 'text-silver ' : 'text-ink/65'}>{counts.percent}%</span>
                </div>
                <ProgressBar
                  value={counts.percent}
                  tone={mod.accent === 'violet' ? 'violet' : mod.accent === 'coral' ? 'coral' : mod.accent === 'sky' ? 'sky' : mod.accent === 'mint' ? 'mint' : mod.accent === 'sun' ? 'sun' : 'lime'}
                  className="mt-2 h-2"
                />
              </div>

              {locked && !complete && (
                <div className="mt-3 flex items-start gap-2 rounded-2xl bg-accent/20 px-3 py-2.5 text-[12px] font-semibold leading-snug text-accent ">
                  <Lock size={14} className="mt-0.5 shrink-0" />
                  <span>
                    Рекомендуем после {mod.unlockPercent}% этапа (сейчас {stageProg.percent}%). Можно открыть и раньше —
                    доступ свободный.
                  </span>
                </div>
              )}

              <div className="mt-auto flex items-center gap-2 pt-4">
                <Button
                  size="sm"
                  variant={locked ? 'outline' : complete ? 'outline' : 'primary'}
                  onClick={() => navigate(`/study?module=${mod.id}`)}
                  icon={complete ? <RotateCcw size={14} /> : <Play size={14} />}
                  className="flex-1"
                >
                  {complete ? 'Повторить' : locked ? 'Всё равно учить' : counts.inProgress > 0 ? 'Продолжить' : 'Учить'}
                </Button>
                <Button
                  size="sm"
                  variant="soft"
                  onClick={() => setOpenModule(mod)}
                  icon={<BookOpen size={14} />}
                >
                  Слова
                </Button>
              </div>
            </motion.article>
          );
        })}
      </motion.div>

      {/* ── Подсказка снизу ──────────────────────────────────────────────── */}
      <motion.section
        variants={fadeUp}
        initial="hidden"
        whileInView="show"
        viewport={viewportOnce}
        className="mt-6 flex flex-col items-start justify-between gap-4 rounded-[28px] border border-dashed border-white/15 bg-white/[0.04] p-5 sm:flex-row sm:items-center sm:p-6"
      >
        <div className="flex items-start gap-3.5">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-ink/[0.06] text-ink">
            <Clock3 size={20} />
          </span>
          <div>
            <p className="text-[14px] font-extrabold text-ink">
              В словаре {getAllWords(customWords).length} {plural(getAllWords(customWords).length, 'слово', 'слова', 'слов')}, из них {GRAMMAR_RULES.length} правил грамматики и {MODULES.length} модулей
            </p>
            <p className="mt-1 text-[13px] leading-relaxed text-ink/65">
              Не хватает тематической лексики? Добавьте свои слова в словарь{customCount > 0 ? ` (уже добавлено: ${customCount})` : ''} — они попадут в карточки, игры и сессии.
            </p>
          </div>
        </div>
        <Button variant="outline" size="sm" onClick={() => navigate('/vocabulary?add=1')} className="shrink-0">
          Добавить своё слово
        </Button>
      </motion.section>

      {/* ── Модалка со словами модуля ────────────────────────────────────── */}
      <Modal
        open={Boolean(openModule)}
        onClose={() => setOpenModule(null)}
        size="lg"
        title={openModule ? `${openModule.title}` : ''}
        subtitle={
          openModule
            ? `${openWords.length} ${plural(openWords.length, 'слово', 'слова', 'слов')} · ${openModule.subtitle}`
            : undefined
        }
        headerExtra={
          openModule ? (
            <Button
              size="sm"
              variant="primary"
              icon={<Play size={14} />}
              onClick={() => {
                const id = openModule.id;
                setOpenModule(null);
                navigate(`/study?module=${id}`);
              }}
            >
              Учить
            </Button>
          ) : undefined
        }
      >
        {openModule && (
          <div>
            <ul className="space-y-2">
              {openWords.map((w) => (
                <WordRow key={w.id} word={w} card={srs[w.id]} now={now} />
              ))}
            </ul>
            <p className="mt-4 text-center text-[12px] font-semibold text-ink/65">
              Учить можно в любом порядке — сессия соберёт слова модуля автоматически.
            </p>
          </div>
        )}
      </Modal>
    </div>
  );
}

function WordRow({ word, card, now }: { word: Word; card: SrsCard | undefined; now: number }) {
  const status = wordStatus(card, now);
  return (
    <li className="flex items-center gap-3 rounded-2xl bg-surface p-2.5 pr-3 shadow-soft">
      <WordVisual word={word} size="xs" className="shrink-0" />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
          <span className="text-[14px] font-extrabold text-ink">{word.word}</span>
          <span className="text-[11.5px] font-semibold text-ink/65">{word.phonetic}</span>
        </div>
        <p className="truncate text-[12.5px] font-semibold text-ink/60">{word.translation}</p>
      </div>
      <Badge tone={status.tone} className="hidden shrink-0 sm:inline-flex">
        {status.tone === 'mint' ? <CheckCircle2 size={11} /> : <Circle size={11} />}
        {status.label}
      </Badge>
      <SpeakButton text={word.word} size="sm" variant="soft" />
    </li>
  );
}
