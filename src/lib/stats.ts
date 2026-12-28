import { CEFR_ORDER, MODULES } from '../data/stages';
import { getAllWords } from '../data/words';
import type { AppState, CEFR, Module, SrsCard, StageId, Word } from '../types';
import { shiftDateKey, todayKey, xpLevel } from './utils';

export interface ProgressCounts {
  total: number;
  learned: number;
  inProgress: number;
  percent: number;
}

export function learnedIdSet(srs: Record<string, SrsCard>): Set<string> {
  const set = new Set<string>();
  for (const card of Object.values(srs)) {
    if (card.firstLearnedAt > 0) set.add(card.wordId);
  }
  return set;
}

export function isLearned(card: SrsCard | undefined): boolean {
  return Boolean(card && card.firstLearnedAt > 0 && card.status === 'review');
}

export function countWords(words: Word[], srs: Record<string, SrsCard>): ProgressCounts {
  let learned = 0;
  let inProgress = 0;
  for (const w of words) {
    const card = srs[w.id];
    if (!card || card.firstLearnedAt === 0) continue;
    if (card.status === 'review') learned += 1;
    else inProgress += 1;
  }
  const total = words.length;
  return { total, learned, inProgress, percent: total ? Math.round((learned / total) * 100) : 0 };
}

export function moduleCounts(moduleId: string, srs: Record<string, SrsCard>, customWords: Word[]): ProgressCounts {
  return countWords(getAllWords(customWords).filter((w) => w.moduleId === moduleId), srs);
}

export function stageWords(stage: StageId, customWords: Word[]): Word[] {
  return getAllWords(customWords).filter((w) => w.stage === stage);
}

export function stageCounts(stage: StageId, srs: Record<string, SrsCard>, customWords: Word[]): ProgressCounts {
  return countWords(stageWords(stage, customWords), srs);
}

export function totalXp(activity: AppState['activity']): number {
  return Object.values(activity).reduce((sum, day) => sum + day.xp, 0);
}

export function todayXp(activity: AppState['activity'], today = todayKey()): number {
  return activity[today]?.xp ?? 0;
}

export function levelFromXp(activity: AppState['activity']) {
  return xpLevel(totalXp(activity));
}

export interface DayPoint {
  key: string;
  short: string;
  weekday: string;
  xp: number;
  studied: boolean;
  isToday: boolean;
}

const WEEKDAYS = ['вс', 'пн', 'вт', 'ср', 'чт', 'пт', 'сб'];

/** Последние 7 дней (сегодня — последний), для графика активности. */
export function lastSevenDays(activity: AppState['activity']): DayPoint[] {
  const out: DayPoint[] = [];
  const now = new Date();
  for (let offset = 6; offset >= 0; offset -= 1) {
    const key = shiftDateKey(-offset, now);
    const [y, m, d] = key.split('-').map(Number);
    const date = new Date(y, m - 1, d);
    const day = activity[key];
    const xp = day?.xp ?? 0;
    const studied = Boolean(
      day && (day.newWords > 0 || day.reviews > 0 || day.rules > 0 || day.gameCorrect > 0 || day.examTasks > 0),
    );
    out.push({
      key,
      short: String(d),
      weekday: offset === 0 ? 'сегодня' : WEEKDAYS[date.getDay()],
      xp,
      studied,
      isToday: offset === 0,
    });
  }
  return out;
}

/** Сколько дней подряд (заканчивая сегодня или вчера) была активность. */
export function activeDayStreak(activity: AppState['activity']): number {
  let streak = 0;
  for (let offset = 0; offset < 366; offset += 1) {
    const key = offset === 0 ? todayKey() : shiftDateKey(-offset);
    const day = activity[key];
    const studied = Boolean(
      day && (day.newWords > 0 || day.reviews > 0 || day.rules > 0 || day.gameCorrect > 0 || day.examTasks > 0),
    );
    if (studied) {
      streak += 1;
    } else if (offset === 0) {
      // Сегодня ещё можно начать — смотрим вчера.
      continue;
    } else {
      break;
    }
  }
  return streak;
}

export function completeness(card: SrsCard | undefined, now = Date.now()): 'new' | 'learning' | 'review' | 'due' {
  if (!card || card.firstLearnedAt === 0) return 'new';
  if (card.dueAt <= now) return 'due';
  if (card.status === 'review') return 'review';
  return 'learning';
}

export function levelIndex(level: CEFR): number {
  return CEFR_ORDER.indexOf(level);
}

/** Рекомендуемый модуль: первый модуль текущего этапа с наименьшим прогрессом. */
export function recommendedModule(state: AppState): { module: Module; counts: ProgressCounts } {
  const level = state.placement?.level ?? 'A1';
  const stage: StageId = level === 'A1' || level === 'A2' ? 1 : level === 'B1' || level === 'B2' ? 2 : 3;
  const stageModules = MODULES.filter((m) => m.stage === stage);
  let best = stageModules[0];
  let bestCounts = moduleCounts(best.id, state.srs, state.customWords);
  for (const m of stageModules) {
    const c = moduleCounts(m.id, state.srs, state.customWords);
    if (c.percent < bestCounts.percent) {
      best = m;
      bestCounts = c;
    }
    if (c.percent === 100) continue;
    if (c.percent > 0 && bestCounts.percent === 0) {
      best = m;
      bestCounts = c;
      break;
    }
  }
  return { module: best, counts: bestCounts };
}

/** Стабильное «слово дня»: зависит от даты и уровня пользователя. */
export function wordOfTheDay(words: Word[], level: CEFR | null, dayKey: string): Word | null {
  if (!words.length) return null;
  const idx = level ? Math.max(0, CEFR_ORDER.indexOf(level)) : 0;
  const allowed = CEFR_ORDER.slice(0, Math.min(CEFR_ORDER.length, idx + 2));
  const pool = words.filter((w) => allowed.includes(w.level) && w.examples.length > 0);
  const list = pool.length ? pool : words;
  let hash = 2166136261;
  for (let i = 0; i < dayKey.length; i += 1) {
    hash ^= dayKey.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const index = Math.abs(hash) % list.length;
  return list[index] ?? null;
}

/** Подбор слов для мини-игр: сначала слова в работе, потом подходящие по уровню. */
export function pickGamePool(
  words: Word[],
  srs: Record<string, SrsCard>,
  level: CEFR | null,
  opts?: { singleWordOnly?: boolean },
): Word[] {
  const idx = level ? Math.max(0, CEFR_ORDER.indexOf(level)) : 0;
  const maxIdx = Math.min(CEFR_ORDER.length - 1, idx + 1);
  const minIdx = Math.max(0, idx - 1);
  const seen = new Set<string>();
  const result: Word[] = [];
  const push = (w: Word) => {
    if (seen.has(w.id)) return;
    if (opts?.singleWordOnly && !/^[a-zA-Z]+$/.test(w.word)) return;
    if (!w.translation) return;
    seen.add(w.id);
    result.push(w);
  };

  const started = words.filter((w) => {
    const c = srs[w.id];
    return c && c.firstLearnedAt > 0;
  });
  const levelOk = (w: Word) => {
    const i = levelIndex(w.level);
    return i >= minIdx && i <= maxIdx;
  };
  started.filter(levelOk).forEach(push);
  started.forEach(push);
  words.filter((w) => levelOk(w) && levelIndex(w.level) <= maxIdx).forEach(push);
  words.forEach(push);
  return result;
}
