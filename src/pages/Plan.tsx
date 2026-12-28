import { motion } from 'framer-motion';
import {
  BookOpenCheck,
  CalendarDays,
  CheckCircle2,
  Circle,
  Clock3,
  Flag,
  Languages,
  RotateCcw,
  Save,
  SpellCheck,
  Target,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Badge, LEVEL_TONES } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { PageHeader } from '../components/ui/PageHeader';
import { ProgressBar } from '../components/ui/ProgressBar';
import { GRAMMAR_RULES } from '../data/grammar';
import { CEFR_ORDER } from '../data/stages';
import { getAllWords } from '../data/words';
import { fadeUp, staggerContainer } from '../lib/motion';
import {
  computeDailyGoal,
  defaultPlan,
  estimateTimeToTarget,
  generatePlan,
  LEVEL_META,
  NEXT_LEVEL,
  SKILL_SHORT,
} from '../lib/plan';
import { playSound } from '../lib/sound';
import { cx, formatMinutes, plural } from '../lib/utils';
import { useProgress } from '../store/ProgressContext';
import type { CEFR, StudyPlan } from '../types';

const DAY_OPTIONS = [3, 4, 5, 6, 7];

function estimateMinutes(plan: Pick<StudyPlan, 'dailyNewWords' | 'dailyReviews' | 'dailyRules'>): number {
  return Math.round((plan.dailyNewWords * 2.2 + plan.dailyReviews * 0.55 + plan.dailyRules * 6 + 8) / 5) * 5;
}

function focusToText(focus: string[]): string {
  return focus.join('\n');
}

function textToFocus(text: string): string[] {
  return text
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .slice(0, 8);
}

export function PlanPage() {
  const navigate = useNavigate();
  const { state, updatePlan, toggleMilestone } = useProgress();
  const { plan, srs, customWords, rules, placement, placementHistory } = state;

  const currentLevel: CEFR = placement?.level ?? 'A1';
  const goal = useMemo(() => computeDailyGoal(state), [state]);

  const [draft, setDraft] = useState({
    dailyNewWords: plan.dailyNewWords,
    dailyReviews: plan.dailyReviews,
    dailyRules: plan.dailyRules,
    daysPerWeek: plan.daysPerWeek,
    targetLevel: plan.targetLevel,
    notes: plan.notes,
    focusText: focusToText(plan.focus),
  });
  const [savedAt, setSavedAt] = useState<number | null>(null);

  const patchDraft = (patch: Partial<typeof draft>) => {
    setDraft((prev) => ({ ...prev, ...patch }));
    setSavedAt(null);
  };

  const allWords = useMemo(() => getAllWords(customWords), [customWords]);
  const studiedIds = useMemo(
    () => new Set(Object.values(srs).filter((c) => c.firstLearnedAt > 0).map((c) => c.wordId)),
    [srs],
  );
  const completedRuleIds = useMemo(
    () => new Set(GRAMMAR_RULES.filter((r) => rules[r.id]?.completed).map((r) => r.id)),
    [rules],
  );

  const liveMinutes = estimateMinutes(draft);
  const estimate = useMemo(
    () =>
      estimateTimeToTarget(
        { ...plan, ...draft, focus: [], milestones: plan.milestones, recommendedMinutes: liveMinutes, customised: true },
        currentLevel,
        allWords,
        studiedIds,
        GRAMMAR_RULES,
        completedRuleIds,
      ),
    [plan, draft, liveMinutes, currentLevel, allWords, studiedIds, completedRuleIds],
  );

  const dirty =
    draft.dailyNewWords !== plan.dailyNewWords ||
    draft.dailyReviews !== plan.dailyReviews ||
    draft.dailyRules !== plan.dailyRules ||
    draft.daysPerWeek !== plan.daysPerWeek ||
    draft.targetLevel !== plan.targetLevel ||
    draft.notes !== plan.notes ||
    draft.focusText !== focusToText(plan.focus);

  const save = () => {
    updatePlan({
      dailyNewWords: draft.dailyNewWords,
      dailyReviews: draft.dailyReviews,
      dailyRules: draft.dailyRules,
      daysPerWeek: draft.daysPerWeek,
      targetLevel: draft.targetLevel,
      notes: draft.notes.trim(),
      focus: textToFocus(draft.focusText),
    });
    setSavedAt(Date.now());
    playSound('success');
  };

  const resetToRecommended = () => {
    const recommended = placement ? generatePlan(placement) : defaultPlan();
    updatePlan({
      dailyNewWords: recommended.dailyNewWords,
      dailyReviews: recommended.dailyReviews,
      dailyRules: recommended.dailyRules,
      daysPerWeek: recommended.daysPerWeek,
      targetLevel: recommended.targetLevel,
      focus: recommended.focus,
      rationale: recommended.rationale,
      notes: '',
      recommendedMinutes: recommended.recommendedMinutes,
    });
    setDraft({
      dailyNewWords: recommended.dailyNewWords,
      dailyReviews: recommended.dailyReviews,
      dailyRules: recommended.dailyRules,
      daysPerWeek: recommended.daysPerWeek,
      targetLevel: recommended.targetLevel,
      notes: '',
      focusText: focusToText(recommended.focus),
    });
    setSavedAt(Date.now());
    playSound('click');
  };

  const milestonesDone = plan.milestones.filter((m) => m.done).length;
  const milestonePct = plan.milestones.length ? (milestonesDone / plan.milestones.length) * 100 : 0;
  const targetMeta = LEVEL_META[draft.targetLevel];
  const levelMeta = LEVEL_META[currentLevel];
  const targetIdx = CEFR_ORDER.indexOf(draft.targetLevel);
  const currentIdx = CEFR_ORDER.indexOf(currentLevel);
  const targetBehind = targetIdx <= currentIdx;

  const weeklyNew = draft.dailyNewWords * draft.daysPerWeek;

  return (
    <div>
      <PageHeader
        eyebrow="Персональная программа"
        title="Мой план"
        description="План собран по результатам теста. Здесь можно настроить нагрузку, дни, цель и фокус — оценка срока пересчитывается сразу, пока вы двигаете ползунки."
        actions={
          <>
            <Button variant="outline" size="md" onClick={resetToRecommended} icon={<RotateCcw size={16} />}>
              Вернуть рекомендованный
            </Button>
            <Button variant="primary" size="md" onClick={save} disabled={!dirty} icon={<Save size={16} />}>
              {dirty ? 'Сохранить план' : savedAt ? 'Сохранено' : 'Нет изменений'}
            </Button>
          </>
        }
      />

      <motion.div variants={staggerContainer} initial="hidden" animate="show" className="grid gap-5 xl:grid-cols-[1.25fr_0.75fr] xl:items-start">
        <div className="space-y-5">
          {/* ── Оценка ────────────────────────────────────────────────────── */}
          <motion.section variants={fadeUp} className="relative overflow-hidden rounded-[30px] border border-white/10 bg-night/75 p-6 text-white shadow-card backdrop-blur-xl sm:p-8">
            <div
              className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full opacity-25"
              style={{ background: 'radial-gradient(circle, rgb(var(--accent)) 0%, transparent 70%)' }}
              aria-hidden
            />
            <div className="relative">
              <p className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-accent">Оценка до цели</p>
              <div className="mt-3 flex flex-wrap items-end gap-x-4 gap-y-2">
                <span className="font-display text-[44px] font-semibold leading-none tracking-tight sm:text-[54px]">
                  {targetBehind ? 'Цель достигнута' : estimate.label}
                </span>
                {!targetBehind && (
                  <span className="pb-1.5 text-[13.5px] font-bold text-white/65">
                    · {estimate.studyDays} учебных {plural(estimate.studyDays, 'день', 'дня', 'дней')}
                  </span>
                )}
              </div>
              <p className="mt-3 max-w-2xl text-[14px] leading-relaxed text-white/65">
                {targetBehind
                  ? `Цель ${draft.targetLevel} не выше вашего текущего уровня ${currentLevel}. Выберите следующий уровень, чтобы увидеть срок.`
                  : `От ${currentLevel} до ${draft.targetLevel}: осталось ${estimate.remainingWords} ${plural(estimate.remainingWords, 'слово', 'слова', 'слов')} и ${estimate.remainingRules} ${plural(estimate.remainingRules, 'правило', 'правила', 'правил')}. Оценка учитывает 15% времени на повторения и закрепление.`}
              </p>

              <div className="mt-6 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                {[
                  { icon: Clock3, value: formatMinutes(liveMinutes), label: 'в день' },
                  { icon: Languages, value: `${draft.dailyNewWords}`, label: 'новых слов / день' },
                  { icon: CalendarDays, value: `${weeklyNew}`, label: 'новых слов / неделю' },
                  { icon: SpellCheck, value: `${draft.dailyRules}`, label: plural(draft.dailyRules, 'правило', 'правила', 'правил') + ' / день' },
                ].map((item) => {
                  const Icon = item.icon;
                  return (
                    <div key={item.label} className="rounded-2xl border border-white/[0.07] bg-white/[0.05] p-3.5">
                      <Icon size={16} className="text-accent" />
                      <p className="mt-2 font-display text-[18px] font-semibold leading-none">{item.value}</p>
                      <p className="mt-1.5 text-[11px] font-bold text-white/60">{item.label}</p>
                    </div>
                  );
                })}
              </div>
            </div>
          </motion.section>

          {/* ── Настройки ─────────────────────────────────────────────────── */}
          <motion.section variants={fadeUp} className="card space-y-7 p-5 sm:p-7">
            <div>
              <p className="eyebrow">Нагрузка</p>
              <h2 className="mt-1.5 font-display text-xl font-semibold text-ink">Сколько заниматься</h2>
            </div>

            <SliderField
              label="Новые слова в день"
              value={draft.dailyNewWords}
              min={1}
              max={50}
              hint="Сколько новых карточек добавлять в день. 5–10 — устойчивый темп, 15+ — интенсивный."
              onChange={(v) => patchDraft({ dailyNewWords: v })}
            />
            <SliderField
              label="Повторения в день"
              value={draft.dailyReviews}
              min={5}
              max={150}
              step={5}
              hint="Лимит повторений SM-2. Просроченные карточки всё равно попадают в очередь, но не больше этого числа."
              onChange={(v) => patchDraft({ dailyReviews: v })}
            />
            <SliderField
              label="Правила грамматики в день"
              value={draft.dailyRules}
              min={1}
              max={6}
              hint="Одно правило — это теория и пять упражнений, около 6–8 минут."
              onChange={(v) => patchDraft({ dailyRules: v })}
            />

            <div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-[13.5px] font-extrabold text-ink">Дней в неделю</span>
                <span className="text-[12px] font-bold text-ink/60">{draft.daysPerWeek} из 7</span>
              </div>
              <div className="mt-3 grid grid-cols-5 gap-2">
                {DAY_OPTIONS.map((d) => (
                  <button
                    key={d}
                    type="button"
                    aria-pressed={draft.daysPerWeek === d}
                    onClick={() => {
                      playSound('click');
                      patchDraft({ daysPerWeek: d });
                    }}
                    className={cx(
                      'h-11 rounded-2xl text-[14px] font-extrabold transition-colors',
                      draft.daysPerWeek === d ? 'bg-night text-accent' : 'bg-paper text-ink/60 hover:bg-ink/[0.07] hover:text-ink',
                    )}
                  >
                    {d}
                  </button>
                ))}
              </div>
              <p className="mt-2.5 text-[12px] font-semibold text-ink/60">
                Один день отдыха в неделю помогает памяти закрепиться. Рекомендуем 6 дней.
              </p>
            </div>

            <div className="border-t border-ink/[0.06] pt-7">
              <p className="eyebrow">Цель</p>
              <h2 className="mt-1.5 font-display text-xl font-semibold text-ink">Куда движемся</h2>
              <div className="mt-4 grid gap-2.5 sm:grid-cols-5">
                {CEFR_ORDER.map((lv) => {
                  const active = draft.targetLevel === lv;
                  const meta = LEVEL_META[lv];
                  const disabled = CEFR_ORDER.indexOf(lv) <= currentIdx;
                  return (
                    <button
                      key={lv}
                      type="button"
                      disabled={disabled}
                      aria-pressed={active}
                      onClick={() => {
                        playSound('click');
                        patchDraft({ targetLevel: lv });
                      }}
                      className={cx(
                        'rounded-2xl border-2 px-3 py-3 text-left transition-colors duration-200 disabled:cursor-not-allowed disabled:opacity-40',
                        active ? 'border-ink bg-night text-white' : 'border-transparent bg-paper text-ink hover:border-ink/15',
                      )}
                    >
                      <span className="font-display text-[20px] font-semibold leading-none">{lv}</span>
                      <span className={cx('mt-1.5 block text-[11px] font-bold', active ? 'text-white/65' : 'text-ink/60')}>
                        {meta.title}
                      </span>
                    </button>
                  );
                })}
              </div>
              <p className="mt-3 text-[12.5px] font-semibold text-ink/65">
                {targetMeta.exam !== '—' ? `Ориентир: ${targetMeta.exam}.` : 'Уровень без экзаменационной цели — шлифуем базу.'}{' '}
                {NEXT_LEVEL[currentLevel] === draft.targetLevel ? 'Это следующий шаг от текущего уровня.' : ''}
              </p>
            </div>

            <div className="border-t border-ink/[0.06] pt-7">
              <p className="eyebrow">Фокус</p>
              <h2 className="mt-1.5 font-display text-xl font-semibold text-ink">Над чем работаем</h2>
              <label className="mt-4 block">
                <span className="mb-1.5 block text-[12px] font-bold text-ink/60">Каждый пункт — с новой строки (до 8)</span>
                <textarea
                  className="field min-h-[132px] resize-y leading-relaxed"
                  value={draft.focusText}
                  onChange={(e) => patchDraft({ focusText: e.target.value })}
                  placeholder="Например: Academic Word List по 10 слов в день"
                />
              </label>
              <label className="mt-4 block">
                <span className="mb-1.5 block text-[12px] font-bold text-ink/60">Мои заметки</span>
                <textarea
                  className="field min-h-[84px] resize-y leading-relaxed"
                  value={draft.notes}
                  onChange={(e) => patchDraft({ notes: e.target.value })}
                  placeholder="Когда удобнее заниматься, какой экзамен и к какой дате…"
                />
              </label>
            </div>

            <div className="flex flex-col gap-2.5 border-t border-ink/[0.06] pt-6 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-[12.5px] font-semibold text-ink/65">
                {dirty ? 'Есть несохранённые изменения.' : 'Все изменения сохранены.'}
              </p>
              <Button variant="primary" size="lg" onClick={save} disabled={!dirty} icon={<Save size={17} />}>
                Сохранить план
              </Button>
            </div>
          </motion.section>
        </div>

        <div className="space-y-5">
          {/* ── Сегодня ───────────────────────────────────────────────────── */}
          <motion.section variants={fadeUp} className="card p-5 sm:p-6">
            <p className="eyebrow">Сегодня</p>
            <div className="mt-3 flex items-center justify-between gap-3">
              <div>
                <p className="font-display text-[20px] font-semibold text-ink">{goal.percent}% цели дня</p>
                <p className="text-[12.5px] font-semibold text-ink/65">
                  Новые {Math.min(goal.newDone, goal.newTarget)}/{goal.newTarget} · Правила {Math.min(goal.rulesDone, goal.rulesTarget)}/
                  {goal.rulesTarget}
                </p>
              </div>
              {goal.complete && <Badge tone="mint" icon={<CheckCircle2 size={12} />}>Готово</Badge>}
            </div>
            <ProgressBar value={goal.percent} tone="lime" className="mt-4 h-2.5" />
            <Button variant="outline" size="sm" className="mt-4 w-full" onClick={() => navigate('/study')}>
              Открыть занятие
            </Button>
          </motion.section>

          {/* ── Уровень ───────────────────────────────────────────────────── */}
          <motion.section variants={fadeUp} className="card p-5 sm:p-6">
            <p className="eyebrow">Стартовый результат</p>
            {placement ? (
              <>
                <div className="mt-3 flex items-end gap-3">
                  <Badge tone={LEVEL_TONES[placement.level]}>{placement.level}</Badge>
                  <span className="pb-0.5 text-[13px] font-extrabold text-ink">{levelMeta.title}</span>
                </div>
                <div className="mt-4 space-y-3">
                  {(['vocab', 'grammar', 'receptive'] as const).map((k) => (
                    <div key={k}>
                      <div className="flex justify-between text-[12px] font-extrabold text-ink/60">
                        <span>{SKILL_SHORT[k]}</span>
                        <span>{placement.breakdown[k]}%</span>
                      </div>
                      <ProgressBar
                        value={placement.breakdown[k]}
                        tone={k === placement.weakest ? 'coral' : 'ink'}
                        className="mt-1.5 h-1.5"
                        delay={0.1}
                      />
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <p className="mt-3 text-[13px] leading-relaxed text-ink/65">
                Тест ещё не пройден — план построен по умолчанию. Пройдите тест, чтобы получить персональные значения.
              </p>
            )}
            <Button variant="ghost" size="sm" className="mt-4" onClick={() => navigate('/placement?retake=1')} icon={<RotateCcw size={14} />}>
              Пройти тест заново
            </Button>
            {placementHistory.length > 1 && (
              <div className="mt-4 border-t border-ink/[0.06] pt-4">
                <p className="text-[12px] font-extrabold uppercase tracking-wide text-ink/65">История тестов</p>
                <ul className="mt-2.5 space-y-2">
                  {placementHistory.slice(0, 5).map((h, i) => (
                    <li key={`${h.date}-${i}`} className="flex items-center justify-between text-[12.5px] font-semibold text-ink/60">
                      <span>{new Date(h.date).toLocaleDateString('ru-RU', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
                      <span className="flex items-center gap-2">
                        <Badge tone={LEVEL_TONES[h.level]}>{h.level}</Badge>
                        <span className="text-ink/60">{h.score}%</span>
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </motion.section>

          {/* ── Вехи ──────────────────────────────────────────────────────── */}
          <motion.section variants={fadeUp} className="card p-5 sm:p-6">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="eyebrow">Вехи</p>
                <h2 className="mt-1.5 font-display text-lg font-semibold text-ink">
                  {milestonesDone} из {plan.milestones.length} выполнено
                </h2>
              </div>
              <Flag size={20} className="text-silver" />
            </div>
            <ProgressBar value={milestonePct} tone="violet" className="mt-3.5 h-2" />
            <ul className="mt-4 space-y-2">
              {plan.milestones.map((m) => (
                <li key={m.id}>
                  <button
                    type="button"
                    onClick={() => {
                      playSound('click');
                      toggleMilestone(m.id);
                    }}
                    aria-pressed={m.done}
                    className={cx(
                      'flex w-full items-start gap-3 rounded-2xl border px-3.5 py-3 text-left transition-colors',
                      m.done ? 'border-silver/30 bg-silver/[0.07]' : 'border-ink/[0.07] bg-surface hover:border-ink/20',
                    )}
                  >
                    <span className={cx('mt-0.5 shrink-0', m.done ? 'text-silver ' : 'text-ink/65')}>
                      {m.done ? <CheckCircle2 size={18} /> : <Circle size={18} />}
                    </span>
                    <span
                      className={cx(
                        'text-[13px] font-bold leading-snug',
                        m.done ? 'text-ink/65 line-through decoration-ink/25' : 'text-ink/80',
                      )}
                    >
                      {m.title}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </motion.section>

          {/* ── Рекомендация ──────────────────────────────────────────────── */}
          <motion.section variants={fadeUp} className="rounded-[26px] bg-paper p-5 sm:p-6">
            <div className="flex items-center gap-2 text-ink/60">
              <Target size={16} />
              <p className="text-[12px] font-extrabold uppercase tracking-wide">Почему такой план</p>
            </div>
            <p className="mt-3 text-[13px] leading-relaxed text-ink/65">{plan.rationale}</p>
            <div className="mt-4 flex items-start gap-2 text-[12px] font-semibold text-ink/60">
              <BookOpenCheck size={14} className="mt-0.5 shrink-0" />
              Правила грамматики в базе: {GRAMMAR_RULES.length}, освоено: {completedRuleIds.size}.
            </div>
          </motion.section>
        </div>
      </motion.div>
    </div>
  );
}

function SliderField({
  label,
  value,
  min,
  max,
  step = 1,
  hint,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  hint: string;
  onChange: (value: number) => void;
}) {
  const pct = ((value - min) / (max - min)) * 100;
  return (
    <div>
      <div className="flex items-center justify-between gap-3">
        <label className="text-[13.5px] font-extrabold text-ink" htmlFor={`slider-${label}`}>
          {label}
        </label>
        <span className="rounded-full bg-night px-3 py-1 text-[13px] font-extrabold text-accent">{value}</span>
      </div>
      <input
        id={`slider-${label}`}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="fluenta-range mt-3.5 w-full"
        style={{ background: `linear-gradient(to right, rgb(var(--accent)) ${pct}%, rgb(var(--ink) / 0.12) ${pct}%)` }}
      />
      <p className="mt-2 text-[12px] font-semibold text-ink/60">{hint}</p>
    </div>
  );
}
