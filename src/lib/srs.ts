import type { SrsCard, SrsGrade } from '../types';

/**
 * Упрощённый SM-2 (как в Anki):
 *  - «Снова» сбрасывает интервал и возвращает карточку через 10 минут;
 *  - «Трудно» — небольшой шаг, ease уменьшается;
 *  - «Хорошо» — классический SM-2;
 *  - «Легко» — ускоренный шаг, ease растёт.
 */
export const GRADE_QUALITY: Record<SrsGrade, number> = {
  again: 1,
  hard: 3,
  good: 4,
  easy: 5,
};

export const MIN_EASE = 1.3;
export const AGAIN_DELAY_MS = 10 * 60 * 1000;
export const DAY_MS = 24 * 60 * 60 * 1000;

export interface SrsSchedule {
  card: SrsCard;
  /** true, если карточка впервые попала в систему (новое слово). */
  isNew: boolean;
  /** Через сколько дней (дробно) вернётся карточка. */
  nextIntervalDays: number;
}

export function createCard(wordId: string, now = Date.now()): SrsCard {
  return {
    wordId,
    ease: 2.5,
    interval: 0,
    reps: 0,
    lapses: 0,
    dueAt: now,
    lastReviewedAt: 0,
    firstLearnedAt: 0,
    status: 'learning',
  };
}

export function scheduleCard(
  existing: SrsCard | undefined,
  wordId: string,
  grade: SrsGrade,
  now = Date.now(),
): SrsSchedule {
  const isNew = !existing || existing.firstLearnedAt === 0;
  const card: SrsCard = existing
    ? { ...existing }
    : createCard(wordId, now);

  const q = GRADE_QUALITY[grade];
  card.lastReviewedAt = now;
  if (isNew) card.firstLearnedAt = now;

  let nextIntervalDays = 0;

  if (grade === 'again') {
    card.lapses = existing && !isNew ? existing.lapses + 1 : existing?.lapses ?? 0;
    card.reps = 0;
    card.interval = 0;
    card.status = 'learning';
    card.ease = Math.max(MIN_EASE, card.ease - 0.2);
    card.dueAt = now + AGAIN_DELAY_MS;
    nextIntervalDays = AGAIN_DELAY_MS / DAY_MS;
  } else if (grade === 'hard') {
    if (card.reps === 0) {
      card.interval = 0.5;
    } else {
      card.interval = Math.max(1, card.interval * 1.2);
    }
    card.ease = Math.max(MIN_EASE, card.ease - 0.15);
    card.reps += 1;
    card.status = 'review';
    card.dueAt = now + card.interval * DAY_MS;
    nextIntervalDays = card.interval;
  } else if (grade === 'good') {
    if (card.reps === 0) {
      card.interval = 1;
    } else if (card.reps === 1) {
      card.interval = 3;
    } else {
      card.interval = Math.round(card.interval * card.ease * 10) / 10;
    }
    card.reps += 1;
    card.status = 'review';
    card.dueAt = now + card.interval * DAY_MS;
    nextIntervalDays = card.interval;
  } else {
    // easy
    if (card.reps === 0) {
      card.interval = 3;
    } else {
      card.interval = Math.round(card.interval * card.ease * 1.35 * 10) / 10;
    }
    card.ease = Math.min(3.2, card.ease + 0.15);
    card.reps += 1;
    card.status = 'review';
    card.dueAt = now + card.interval * DAY_MS;
    nextIntervalDays = card.interval;
  }

  // SM-2 ease для «good» остаётся прежним (формула корректировки даёт +0 при q=4).
  void q;

  return { card, isNew, nextIntervalDays };
}

export function isCardDue(card: SrsCard | undefined, now = Date.now()): boolean {
  return Boolean(card && card.firstLearnedAt > 0 && card.dueAt <= now);
}

export function isCardLearned(card: SrsCard | undefined): boolean {
  return Boolean(card && card.firstLearnedAt > 0 && card.status === 'review' && card.reps >= 1);
}

export function formatInterval(days: number): string {
  if (days < 1 / 24) return `${Math.max(1, Math.round(days * 24 * 60))} мин`;
  if (days < 1) return `${Math.round(days * 24)} ч`;
  if (days < 30) {
    const rounded = Math.round(days);
    return `${rounded} дн.`;
  }
  if (days < 365) return `${Math.round(days / 30)} мес.`;
  return `${(days / 365).toFixed(1)} г.`;
}

export const GRADE_META: Record<SrsGrade, { label: string; hint: string; className: string }> = {
  again: { label: 'Снова', hint: 'через 10 минут', className: 'bg-rose-50 dark:bg-rose-500/10 text-rose-600 dark:text-rose-300 border-rose-200 dark:border-rose-900/60 hover:bg-rose-100 dark:bg-rose-500/10' },
  hard: { label: 'Трудно', hint: 'небольшой шаг', className: 'bg-amber-50 dark:bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-200 hover:bg-amber-100 dark:bg-amber-500/10' },
  good: { label: 'Хорошо', hint: 'по плану SM-2', className: 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-200 hover:bg-emerald-100 dark:bg-emerald-500/10' },
  easy: { label: 'Легко', hint: 'уверенное знание', className: 'bg-sky-50 dark:bg-slate-400/10 text-sky-700 dark:text-slate-300 border-sky-200 hover:bg-sky-100 dark:bg-slate-400/10' },
};

/** Прогноз интервала для кнопок оценки без изменения состояния. */
export function previewInterval(card: SrsCard | undefined, grade: SrsGrade): number {
  return scheduleCard(card, card?.wordId ?? 'preview', grade, Date.now()).nextIntervalDays;
}
