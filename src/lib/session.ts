import { MODULE_MAP } from '../data/stages';
import { getAllWords } from '../data/words';
import type { CEFR, DayActivity, SrsCard, StudyPlan, Word } from '../types';
import { emptyActivity } from './plan';
import { clamp } from './utils';

export interface QueueItem {
  word: Word;
  isNew: boolean;
  /** Метка для повторного показа после оценки «Снова». */
  repeat?: boolean;
}

export interface SessionQueue {
  items: QueueItem[];
  dueTotal: number;
  newTotal: number;
  scopeLabel: string;
}

function levelDistance(wordLevel: CEFR, target: CEFR): number {
  const order: CEFR[] = ['A1', 'A2', 'B1', 'B2', 'C1'];
  return Math.abs(order.indexOf(wordLevel) - order.indexOf(target));
}

/**
 * Собирает очередь занятия:
 *  - просроченные повторения (не больше дневного лимита);
 *  - новые слова (остаток дневной нормы, либо бонус extraNew, либо минимум 5 для конкретного модуля).
 */
export function buildSessionQueue(opts: {
  srs: Record<string, SrsCard>;
  plan: StudyPlan;
  activityToday?: DayActivity;
  customWords: Word[];
  currentLevel: CEFR;
  moduleId?: string;
  extraNew?: number;
  now?: number;
}): SessionQueue {
  const { srs, plan, customWords, currentLevel, moduleId } = opts;
  const now = opts.now ?? Date.now();
  const activity = opts.activityToday ?? emptyActivity();
  const all = getAllWords(customWords);

  const scoped = moduleId ? all.filter((w) => w.moduleId === moduleId) : all;
  const wordIndex = new Map(all.map((w, i) => [w.id, i]));

  const dueReviews = scoped
    .filter((w) => {
      const card = srs[w.id];
      return Boolean(card && card.firstLearnedAt > 0 && card.dueAt <= now);
    })
    .sort((a, b) => (srs[a.id]?.dueAt ?? 0) - (srs[b.id]?.dueAt ?? 0));
  const reviews = dueReviews.slice(0, Math.max(4, plan.dailyReviews));

  const remainingPlan = Math.max(0, plan.dailyNewWords - activity.newWords);
  let newTarget = remainingPlan + (opts.extraNew ?? 0);
  if (moduleId && newTarget === 0 && opts.extraNew === undefined) newTarget = 5;
  if (opts.extraNew !== undefined) newTarget = opts.extraNew;
  if (moduleId && opts.extraNew !== undefined) newTarget = opts.extraNew;

  const unseen = scoped.filter((w) => {
    const card = srs[w.id];
    return !card || card.firstLearnedAt === 0;
  });
  const orderedUnseen = moduleId
    ? unseen
    : [...unseen].sort((a, b) => {
        const da = levelDistance(a.level, currentLevel);
        const db = levelDistance(b.level, currentLevel);
        if (da !== db) return da - db;
        const ia = wordIndex.get(a.id) ?? 0;
        const ib = wordIndex.get(b.id) ?? 0;
        return ia - ib;
      });
  const newWords = orderedUnseen.slice(0, clamp(newTarget, 0, orderedUnseen.length));

  const items: QueueItem[] = [
    ...reviews.map((word) => ({ word, isNew: false })),
    ...newWords.map((word) => ({ word, isNew: true })),
  ];

  const scopeLabel = moduleId ? MODULE_MAP[moduleId]?.title ?? 'Модуль' : 'Умная сессия';

  return {
    items,
    dueTotal: dueReviews.length,
    newTotal: unseen.length,
    scopeLabel,
  };
}
