export function cx(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(' ');
}

export function pad2(n: number): string {
  return n < 10 ? `0${n}` : String(n);
}

/** Локальная дата в формате YYYY-MM-DD (не UTC, чтобы день не «перескакивал»). */
export function dateKey(date: Date = new Date()): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

export function todayKey(): string {
  return dateKey(new Date());
}

export function addDays(date: Date, days: number): Date {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

export function shiftDateKey(days: number, from: Date = new Date()): string {
  return dateKey(addDays(from, days));
}

export function daysBetweenKeys(earlier: string, later: string): number {
  const [ey, em, ed] = earlier.split('-').map(Number);
  const [ly, lm, ld] = later.split('-').map(Number);
  const a = Date.UTC(ey, em - 1, ed);
  const b = Date.UTC(ly, lm - 1, ld);
  return Math.round((b - a) / 86_400_000);
}

export function formatShortDate(key: string): string {
  const [, m, d] = key.split('-').map(Number);
  const months = ['янв', 'фев', 'мар', 'апр', 'мая', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек'];
  return `${d} ${months[m - 1]}`;
}

export function formatMinutes(total: number): string {
  if (total < 60) return `${Math.max(1, Math.round(total))} мин`;
  const h = Math.floor(total / 60);
  const m = Math.round(total % 60);
  return m ? `${h} ч ${m} мин` : `${h} ч`;
}

export function plural(n: number, one: string, few: string, many: string): string {
  const mod10 = Math.abs(n) % 10;
  const mod100 = Math.abs(n) % 100;
  if (mod10 === 1 && mod100 !== 11) return one;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return few;
  return many;
}

export function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}

export function pct(done: number, total: number): number {
  if (!total) return 0;
  return clamp(Math.round((done / total) * 100), 0, 100);
}

export function shuffle<T>(items: readonly T[], rng: () => number = Math.random): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/** Детерминированный хеш строки — для стабильных «случайных» картинок и цветов. */
export function hashString(value: string): number {
  let h = 2166136261;
  for (let i = 0; i < value.length; i += 1) {
    h ^= value.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

export function uid(prefix = 'id'): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export function normalizeAnswer(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, ' ');
}

export function slugToId(value: string): string {
  return value
    .toLowerCase()
    .replace(/[’']/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function downloadTextFile(filename: string, content: string, type = 'application/json'): void {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export function xpLevel(xp: number): { level: number; into: number; need: number } {
  // 1 уровень = 100 XP, каждый следующий требует на 40 XP больше.
  let level = 1;
  let remaining = xp;
  let need = 100;
  while (remaining >= need && level < 99) {
    remaining -= need;
    level += 1;
    need += 40;
  }
  return { level, into: remaining, need };
}

export function scoreTone(ratio: number): 'good' | 'ok' | 'bad' {
  if (ratio >= 0.8) return 'good';
  if (ratio >= 0.5) return 'ok';
  return 'bad';
}
