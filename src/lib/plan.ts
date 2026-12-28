import { CEFR_ORDER } from '../data/stages';
import type {
  AppState,
  CEFR,
  DayActivity,
  Milestone,
  PlacementResult,
  SkillKey,
  StudyPlan,
} from '../types';
import { todayKey, clamp } from './utils';

export const LEVEL_META: Record<
  CEFR,
  { title: string; words: string; exam: string; color: string }
> = {
  A1: { title: 'Новичок', words: '≈ 500 базовых слов', exam: '—', color: 'rgb(var(--silver))' },
  A2: { title: 'Базовый', words: '≈ 1 000–1 500 слов', exam: '—', color: 'rgb(var(--silver))' },
  B1: { title: 'Средний', words: '≈ 2 000–2 500 слов', exam: 'IELTS 4.5–5.5 · TOEFL 42–71', color: 'rgb(var(--silver))' },
  B2: { title: 'Выше среднего', words: '≈ 3 500–4 000 слов', exam: 'IELTS 5.5–6.5 · TOEFL 72–94', color: 'rgb(var(--ember))' },
  C1: { title: 'Продвинутый', words: '≈ 6 000–8 000 слов', exam: 'IELTS 7.0–8.0 · TOEFL 95–120', color: '#B8A389' },
};

export const NEXT_LEVEL: Record<CEFR, CEFR | null> = {
  A1: 'A2',
  A2: 'B1',
  B1: 'B2',
  B2: 'C1',
  C1: null,
};

export const SKILL_SHORT: Record<SkillKey, string> = {
  vocab: 'лексика',
  grammar: 'грамматика',
  receptive: 'аудирование и контекст',
};

interface PlanPreset {
  dailyNewWords: number;
  dailyReviews: number;
  dailyRules: number;
  recommendedMinutes: number;
  focus: string[];
  rationale: string;
}

const PRESETS: Record<CEFR, PlanPreset> = {
  A1: {
    dailyNewWords: 5,
    dailyReviews: 10,
    dailyRules: 1,
    recommendedMinutes: 15,
    focus: [
      'Визуальные карточки: 5 новых слов в день',
      '1 базовое правило в день без сложных терминов',
      'Мини-игры на выбор перевода по картинке',
    ],
    rationale:
      'На старте важна регулярность, а не объём. Пять ярких слов и одно короткое правило в день формируют привычку и снимают страх перед английским.',
  },
  A2: {
    dailyNewWords: 8,
    dailyReviews: 15,
    dailyRules: 1,
    recommendedMinutes: 20,
    focus: [
      'Бытовая лексика и базовые глаголы',
      'Present Simple, Past Simple и Future',
      'Аудирование на слух с медленной скоростью 0.6x',
    ],
    rationale:
      'Фундамент уже заложен. Увеличиваем словарный запас до 8 слов в день и закрепляем времена, чтобы уверенно рассказывать о себе и повседневных ситуациях.',
  },
  B2: {
    dailyNewWords: 12,
    dailyReviews: 25,
    dailyRules: 2,
    recommendedMinutes: 35,
    focus: [
      'Academic Word List: 12 слов в день',
      'Writing: связки и академические синонимы',
      'Reading: пропуски и работа с контекстом',
    ],
    rationale:
      'Лексика и грамматика уже сильные. Главный приоритет — академическая точность и знакомство с логикой заданий IELTS Academic и TOEFL iBT.',
  },
  B1: {
    dailyNewWords: 10,
    dailyReviews: 20,
    dailyRules: 1,
    recommendedMinutes: 25,
    focus: [
      'Расширение словаря и фразовые глаголы',
      'Идиомы и естественные разговорные конструкции',
      'База IELTS/TOEFL: Academic Word List и связки',
    ],
    rationale:
      'Ты уверенно чувствуешь себя в базовых темах. Подключаем фразовые глаголы, идиомы и первые академические слова, чтобы плавно выйти на экзаменационный уровень.',
  },
  C1: {
    dailyNewWords: 15,
    dailyReviews: 30,
    dailyRules: 2,
    recommendedMinutes: 45,
    focus: [
      'Academic Word List и экзаменационные глаголы',
      'Writing Task 2 и TOEFL Independent Writing',
      'Reading: пропуски, Speaking Part 3 и беглость',
    ],
    rationale:
      'Уровень высокий, поэтому работаем над точностью и стратегией экзамена: академические коллокации, сложные обороты и тренировка реальных форматов IELTS Academic / TOEFL iBT.',
  },
};

function buildMilestones(level: CEFR, target: CEFR): Milestone[] {
  const list: Array<[string, string]> = [
    ['m-words-30', `Взять в работу 30 новых слов уровня ${target}`],
    ['m-rules-3', 'Завершить 3 правила грамматики с точностью 80%+'],
    ['m-games-5', 'Пройти 5 раундов мини-игр'],
    ['m-streak-7', 'Удержать ударный режим 7 дней подряд'],
  ];
  if (level === 'B1' || level === 'B2' || level === 'C1') {
    list.push(['m-reading-70', 'Пройти Reading с пропусками на 70%+']);
    list.push(['m-writing-80', 'Выполнить Writing-апгрейд на 80%+']);
  } else {
    list.push(['m-placement', 'Повторить тест через месяц и подтвердить рост']);
  }
  list.push(['m-trial', 'Пройти пробный экзаменационный блок IELTS/TOEFL']);
  return list.map(([id, title]) => ({ id, title, done: false }));
}

export function generatePlan(result: PlacementResult): StudyPlan {
  const preset = PRESETS[result.level];
  const focus = [...preset.focus];
  let dailyNewWords = preset.dailyNewWords;
  let dailyReviews = preset.dailyReviews;
  let dailyRules = preset.dailyRules;
  let minutes = preset.recommendedMinutes;
  let rationale = preset.rationale;

  // Персональная коррекция по слабому навыку.
  if (result.weakest === 'vocab') {
    dailyNewWords += 2;
    dailyReviews += 5;
    focus.unshift('Дополнительный упор на лексику: +2 новых слова в день');
    rationale += ' Тест показал, что словарный запас — главная точка роста, поэтому добавляем два слова и пять повторений.';
  } else if (result.weakest === 'grammar') {
    dailyRules += 1;
    focus.unshift('Дополнительный упор на грамматику: +1 правило в день');
    rationale += ' Грамматика оказалась самым слабым местом, поэтому добавляем ещё одно правило с пятью упражнениями.';
  } else {
    dailyReviews += 5;
    focus.unshift('Аудирование и контекст: мини-игры и прослушивание фраз');
    rationale += ' Понимание на слух требует больше практики, поэтому увеличиваем повторения и добавляем аудирование.';
  }

  const targetLevel: CEFR =
    result.level === 'C1' ? 'C1' : (NEXT_LEVEL[result.level] as CEFR);

  minutes = Math.round((dailyNewWords * 2.2 + dailyReviews * 0.55 + dailyRules * 6 + 8) / 5) * 5;

  return {
    dailyNewWords,
    dailyReviews,
    dailyRules,
    daysPerWeek: 6,
    targetLevel,
    focus,
    notes: '',
    rationale,
    recommendedMinutes: minutes,
    milestones: buildMilestones(result.level, targetLevel),
    customised: false,
  };
}

export function defaultPlan(): StudyPlan {
  return {
    dailyNewWords: 8,
    dailyReviews: 15,
    dailyRules: 1,
    daysPerWeek: 6,
    targetLevel: 'B1',
    focus: ['Бытовая лексика', 'Базовые времена', 'Аудирование на слух'],
    notes: '',
    rationale: 'Базовый сбалансированный план. Пройди стартовый тест, чтобы получить персональную настройку.',
    recommendedMinutes: 20,
    milestones: buildMilestones('A2', 'B1'),
    customised: false,
  };
}

export interface DailyGoal {
  newDone: number;
  newTarget: number;
  reviewDone: number;
  reviewTarget: number;
  reviewDue: number;
  reviewComplete: boolean;
  rulesDone: number;
  rulesTarget: number;
  percent: number;
  complete: boolean;
  xpToday: number;
  activity: DayActivity;
}

export function emptyActivity(): DayActivity {
  return { newWords: 0, reviews: 0, rules: 0, gameCorrect: 0, examTasks: 0, xp: 0 };
}

export function dueReviewCount(srs: AppState['srs'], now = Date.now()): number {
  return Object.values(srs).filter((c) => c.firstLearnedAt > 0 && c.dueAt <= now).length;
}

export function computeDailyGoal(
  state: Pick<AppState, 'plan' | 'activity' | 'srs'>,
  now = Date.now(),
): DailyGoal {
  const activity = state.activity[todayKey()] ?? emptyActivity();
  const { plan } = state;
  const due = dueReviewCount(state.srs, now);

  const newTarget = Math.max(1, plan.dailyNewWords);
  const rulesTarget = Math.max(1, plan.dailyRules);
  const reviewTarget = Math.max(1, plan.dailyReviews);

  const newRatio = clamp(activity.newWords / newTarget, 0, 1);
  const rulesRatio = clamp(activity.rules / rulesTarget, 0, 1);
  const reviewComplete = activity.reviews >= reviewTarget || due === 0;
  const reviewRatio = reviewComplete ? 1 : clamp(activity.reviews / reviewTarget, 0, 1);

  const complete =
    activity.newWords >= newTarget && activity.rules >= rulesTarget && reviewComplete;
  const percent = complete ? 100 : Math.round(((newRatio + rulesRatio + reviewRatio) / 3) * 100);

  return {
    newDone: activity.newWords,
    newTarget,
    reviewDone: activity.reviews,
    reviewTarget,
    reviewDue: due,
    reviewComplete,
    rulesDone: activity.rules,
    rulesTarget,
    percent,
    complete,
    xpToday: activity.xp,
    activity,
  };
}

export interface PlanEstimate {
  remainingWords: number;
  remainingRules: number;
  studyDays: number;
  calendarDays: number;
  weeks: number;
  label: string;
  targetLevel: CEFR;
  atCeiling: boolean;
}

export function estimateTimeToTarget(
  plan: StudyPlan,
  currentLevel: CEFR,
  allWords: Array<{ id: string; level: CEFR; stage: number }>,
  studiedIds: Set<string>,
  rules: Array<{ id: string; level: CEFR }>,
  completedRuleIds: Set<string>,
): PlanEstimate {
  const target = plan.targetLevel;
  const currentIdx = CEFR_ORDER.indexOf(currentLevel);
  const targetIdx = CEFR_ORDER.indexOf(target);
  const atCeiling = targetIdx <= currentIdx;
  const range = atCeiling
    ? [currentLevel]
    : CEFR_ORDER.slice(currentIdx, targetIdx + 1);

  const remainingWords = allWords.filter(
    (w) => range.includes(w.level) && !studiedIds.has(w.id),
  ).length;
  const remainingRules = rules.filter(
    (r) => range.includes(r.level) && !completedRuleIds.has(r.id),
  ).length;

  const daysWords = remainingWords / Math.max(1, plan.dailyNewWords);
  const daysRules = remainingRules / Math.max(1, plan.dailyRules);
  const rawStudyDays = Math.max(daysWords, daysRules);
  // Коэффициент консолидации: часть времени уходит на повторения и закрепление.
  const studyDays = rawStudyDays > 0 ? Math.ceil(rawStudyDays * 1.15) : 0;
  const calendarDays = Math.ceil((studyDays * 7) / Math.max(1, plan.daysPerWeek));
  const weeks = calendarDays / 7;

  let label: string;
  if (studyDays === 0) label = 'Цель по контенту достигнута';
  else if (calendarDays <= 1) label = '≈ 1 день';
  else if (calendarDays < 14) label = `≈ ${calendarDays} дн.`;
  else if (weeks < 9) label = `≈ ${Math.ceil(weeks)} нед.`;
  else label = `≈ ${Math.round(weeks / 4.345)} мес.`;

  return {
    remainingWords,
    remainingRules,
    studyDays,
    calendarDays,
    weeks,
    label,
    targetLevel: target,
    atCeiling,
  };
}

export function recommendedLevel(studiedInLevel: number, totalInLevel: number): boolean {
  if (totalInLevel === 0) return false;
  return studiedInLevel / totalInLevel >= 0.6;
}
