import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { CEFR_ORDER } from '../data/stages';
import { computeDailyGoal, defaultPlan, emptyActivity } from '../lib/plan';
import { scheduleCard, type SrsSchedule } from '../lib/srs';
import { playSound, setSoundMuted, setSoundVolume } from '../lib/sound';
import { daysBetweenKeys, shiftDateKey, slugToId, todayKey } from '../lib/utils';
import type {
  AppSettings,
  AppState,
  CEFR,
  ExamStats,
  PlacementResult,
  RuleProgress,
  SrsGrade,
  StageId,
  StudyPlan,
  Word,
} from '../types';

export const STORAGE_KEY = 'fluenta.progress.v1';

export interface CustomWordInput {
  word: string;
  translation: string;
  phonetic?: string;
  level: CEFR;
  emoji?: string;
  exampleEn?: string;
  exampleRu?: string;
  definition?: string;
  synonyms?: string[];
}

export type ExamKind = 'vocab' | 'reading' | 'writing' | 'speaking';

export interface ExamRecord {
  kind: ExamKind;
  xp: number;
  /** Для vocab / writing — процент 0–100; для reading — id текста и процент. */
  percent?: number;
  passageId?: string;
}

interface ProgressContextValue {
  state: AppState;
  celebration: boolean;
  storageError: string | null;
  finishPlacement: (result: PlacementResult, plan: StudyPlan) => void;
  updatePlan: (patch: Partial<StudyPlan>) => void;
  toggleMilestone: (id: string) => void;
  rateWord: (wordId: string, grade: SrsGrade) => SrsSchedule;
  completeRule: (ruleId: string, correct: number, total: number) => { passed: boolean; firstTime: boolean };
  recordGame: (correct: number, total: number) => void;
  recordExam: (record: ExamRecord) => void;
  setSettings: (patch: Partial<AppSettings>) => void;
  setCustomImage: (wordId: string, url: string) => void;
  setDiscoveredImage: (wordId: string, url: string, credit: string) => void;
  addCustomWord: (input: CustomWordInput) => Word;
  removeCustomWord: (id: string) => void;
  importBackup: (raw: unknown) => { ok: boolean; error?: string };
  resetAll: () => void;
  exportBackup: () => string;
}

const ProgressContext = createContext<ProgressContextValue | null>(null);

const DEFAULT_SETTINGS: AppSettings = {
  theme: 'dark',
  activeProfile: 'us-female',
  voiceURI: null,
  rate: 1,
  speechVolume: 80,
  muted: false,
  soundVolume: 70,
  ttsProvider: 'browser',
  apiKey: '',
  elevenVoiceId: '',
  openaiVoice: 'nova',
};

export function createInitialState(): AppState {
  return {
    version: 1,
    onboarded: false,
    placement: null,
    plan: defaultPlan(),
    settings: { ...DEFAULT_SETTINGS },
    srs: {},
    rules: {},
    activity: {},
    streak: { current: 0, longest: 0, lastStudyDate: null },
    customImages: {},
    discoveredImages: {},
    customWords: [],
    gameStats: { sessions: 0, correct: 0, total: 0 },
    examStats: { vocabBest: 0, reading: {}, writingBest: 0, speakingPracticed: 0 },
    placementHistory: [],
    goalCelebratedOn: null,
    createdAt: new Date().toISOString(),
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

const VALID_PROFILES = ['us-female', 'us-male', 'uk-female', 'uk-male'];
const VALID_RATES = [0.6, 0.8, 1, 1.25];

/** Мягкая валидация и слияние с дефолтами — используется и при загрузке, и при импорте. */
export function normalizeState(raw: unknown): AppState | null {
  if (!isRecord(raw)) return null;
  if (raw.version !== 1) return null;
  if (typeof raw.onboarded !== 'boolean') return null;
  if (!isRecord(raw.plan) || !isRecord(raw.settings)) return null;

  const base = createInitialState();
  const rawPlan = raw.plan as Partial<StudyPlan>;
  const rawSettings = raw.settings as Partial<AppSettings>;
  const rawStreak = isRecord(raw.streak) ? raw.streak : {};

  const plan: StudyPlan = {
    ...base.plan,
    ...rawPlan,
    dailyNewWords: clampInt(rawPlan.dailyNewWords, 1, 50, base.plan.dailyNewWords),
    dailyReviews: clampInt(rawPlan.dailyReviews, 5, 150, base.plan.dailyReviews),
    dailyRules: clampInt(rawPlan.dailyRules, 1, 6, base.plan.dailyRules),
    daysPerWeek: clampInt(rawPlan.daysPerWeek, 3, 7, base.plan.daysPerWeek),
    targetLevel: CEFR_ORDER.includes(rawPlan.targetLevel as CEFR)
      ? (rawPlan.targetLevel as CEFR)
      : base.plan.targetLevel,
    focus: Array.isArray(rawPlan.focus) ? rawPlan.focus.filter((x): x is string => typeof x === 'string') : base.plan.focus,
    milestones: Array.isArray(rawPlan.milestones) ? rawPlan.milestones : base.plan.milestones,
  };

  const settings: AppSettings = {
    ...base.settings,
    ...rawSettings,
    activeProfile: VALID_PROFILES.includes(rawSettings.activeProfile ?? '')
      ? (rawSettings.activeProfile as AppSettings['activeProfile'])
      : base.settings.activeProfile,
    rate: VALID_RATES.includes(Number(rawSettings.rate))
      ? (Number(rawSettings.rate) as AppSettings['rate'])
      : base.settings.rate,
    theme: ['light', 'dark', 'system'].includes(rawSettings.theme ?? '')
      ? (rawSettings.theme as AppSettings['theme'])
      : base.settings.theme,
    speechVolume: clampInt(rawSettings.speechVolume, 0, 100, base.settings.speechVolume),
    muted: Boolean(rawSettings.muted),
    soundVolume: clampInt(rawSettings.soundVolume, 0, 100, base.settings.soundVolume),
    ttsProvider: ['browser', 'openai', 'elevenlabs'].includes(rawSettings.ttsProvider ?? '')
      ? (rawSettings.ttsProvider as AppSettings['ttsProvider'])
      : 'browser',
  };

  return {
    ...base,
    ...raw,
    version: 1,
    plan,
    settings,
    srs: isRecord(raw.srs) ? (raw.srs as AppState['srs']) : {},
    rules: isRecord(raw.rules) ? (raw.rules as AppState['rules']) : {},
    activity: isRecord(raw.activity) ? (raw.activity as AppState['activity']) : {},
    streak: {
      current: typeof rawStreak.current === 'number' ? rawStreak.current : 0,
      longest: typeof rawStreak.longest === 'number' ? rawStreak.longest : 0,
      lastStudyDate: typeof rawStreak.lastStudyDate === 'string' ? rawStreak.lastStudyDate : null,
    },
    customImages: isRecord(raw.customImages) ? (raw.customImages as Record<string, string>) : {},
    discoveredImages: isRecord(raw.discoveredImages)
      ? (raw.discoveredImages as AppState['discoveredImages'])
      : {},
    customWords: Array.isArray(raw.customWords) ? (raw.customWords as Word[]) : [],
    gameStats: isRecord(raw.gameStats)
      ? { ...base.gameStats, ...(raw.gameStats as Partial<AppState['gameStats']>) }
      : base.gameStats,
    examStats: isRecord(raw.examStats)
      ? { ...base.examStats, ...(raw.examStats as Partial<ExamStats>) }
      : base.examStats,
    placementHistory: Array.isArray(raw.placementHistory)
      ? (raw.placementHistory as PlacementResult[])
      : [],
    placement: raw.placement && isRecord(raw.placement) ? (raw.placement as unknown as PlacementResult) : null,
    goalCelebratedOn: typeof raw.goalCelebratedOn === 'string' ? raw.goalCelebratedOn : null,
  };
}

function clampInt(value: unknown, min: number, max: number, fallback: number): number {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, Math.round(n)));
}

function loadState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialState();
    const normalized = normalizeState(JSON.parse(raw));
    return normalized ?? createInitialState();
  } catch {
    return createInitialState();
  }
}

function touchStreak(state: AppState, today: string): AppState['streak'] {
  const { streak } = state;
  if (streak.lastStudyDate === today) return streak;
  let current = 1;
  if (streak.lastStudyDate) {
    const diff = daysBetweenKeys(streak.lastStudyDate, today);
    current = diff === 1 ? streak.current + 1 : 1;
  }
  return {
    current,
    longest: Math.max(streak.longest, current),
    lastStudyDate: today,
  };
}

function stageForLevel(level: CEFR): StageId {
  if (level === 'A1' || level === 'A2') return 1;
  if (level === 'B1' || level === 'B2') return 2;
  return 3;
}

function cleanUrl(value: string): string {
  const trimmed = value.trim();
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

export function ProgressProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState>(loadState);
  const stateRef = useRef(state);
  const [celebration, setCelebration] = useState(false);
  const [storageError, setStorageError] = useState<string | null>(null);
  const celebrationTimer = useRef<number | undefined>(undefined);

  const themePref = state.settings.theme;
  useEffect(() => {
    const root = document.documentElement;
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const apply = () => {
      const dark = themePref === 'dark' || (themePref === 'system' && media.matches);
      root.classList.toggle('dark', dark);
    };
    apply();
    if (themePref !== 'system') return undefined;
    media.addEventListener('change', apply);
    return () => media.removeEventListener('change', apply);
  }, [themePref]);

  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  useEffect(() => {
    setSoundMuted(state.settings.muted);
    setSoundVolume(state.settings.soundVolume);
  }, [state.settings.muted, state.settings.soundVolume]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      setStorageError(null);
    } catch {
      setStorageError('Не удалось сохранить прогресс: хранилище браузера переполнено или недоступно.');
    }
  }, [state]);

  useEffect(
    () => () => {
      if (celebrationTimer.current) window.clearTimeout(celebrationTimer.current);
    },
    [],
  );

  const update = useCallback(
    (updater: (prev: AppState) => AppState, checkGoal = false) => {
      const prev = stateRef.current;
      let next = updater(prev);
      let justCompleted = false;
      if (checkGoal && next.onboarded) {
        const today = todayKey();
        const before = computeDailyGoal(prev).complete;
        const after = computeDailyGoal(next).complete;
        if (!before && after && next.goalCelebratedOn !== today) {
          next = { ...next, goalCelebratedOn: today };
          justCompleted = true;
        }
      }
      stateRef.current = next;
      setState(next);
      if (justCompleted) {
        playSound('goal');
        setCelebration(true);
        if (celebrationTimer.current) window.clearTimeout(celebrationTimer.current);
        celebrationTimer.current = window.setTimeout(() => setCelebration(false), 5200);
      }
    },
    [],
  );

  const finishPlacement = useCallback(
    (result: PlacementResult, plan: StudyPlan) => {
      update((prev) => ({
        ...prev,
        onboarded: true,
        placement: result,
        plan,
        placementHistory: [result, ...prev.placementHistory.filter((r) => r.date !== result.date)].slice(0, 12),
      }));
    },
    [update],
  );

  const updatePlan = useCallback(
    (patch: Partial<StudyPlan>) => {
      update((prev) => {
        const merged: StudyPlan = { ...prev.plan, ...patch, customised: true };
        merged.dailyNewWords = clampInt(merged.dailyNewWords, 1, 50, prev.plan.dailyNewWords);
        merged.dailyReviews = clampInt(merged.dailyReviews, 5, 150, prev.plan.dailyReviews);
        merged.dailyRules = clampInt(merged.dailyRules, 1, 6, prev.plan.dailyRules);
        merged.daysPerWeek = clampInt(merged.daysPerWeek, 3, 7, prev.plan.daysPerWeek);
        if (!CEFR_ORDER.includes(merged.targetLevel)) merged.targetLevel = prev.plan.targetLevel;
        merged.recommendedMinutes =
          Math.round((merged.dailyNewWords * 2.2 + merged.dailyReviews * 0.55 + merged.dailyRules * 6 + 8) / 5) * 5;
        return { ...prev, plan: merged };
      });
    },
    [update],
  );

  const toggleMilestone = useCallback(
    (id: string) => {
      update((prev) => ({
        ...prev,
        plan: {
          ...prev.plan,
          milestones: prev.plan.milestones.map((m) => (m.id === id ? { ...m, done: !m.done } : m)),
        },
      }));
    },
    [update],
  );

  const rateWord = useCallback(
    (wordId: string, grade: SrsGrade): SrsSchedule => {
      const now = Date.now();
      const prev = stateRef.current;
      const schedule = scheduleCard(prev.srs[wordId], wordId, grade, now);
      update((current) => {
        const today = todayKey();
        const act = current.activity[today] ?? emptyActivity();
        const nextAct = {
          ...act,
          newWords: act.newWords + (schedule.isNew ? 1 : 0),
          reviews: act.reviews + (schedule.isNew ? 0 : 1),
          xp: act.xp + (schedule.isNew ? 10 : grade === 'again' ? 2 : 4),
        };
        return {
          ...current,
          srs: { ...current.srs, [wordId]: schedule.card },
          activity: { ...current.activity, [today]: nextAct },
          streak: touchStreak(current, today),
        };
      }, true);
      return schedule;
    },
    [update],
  );

  const completeRule = useCallback(
    (ruleId: string, correct: number, total: number) => {
      const today = todayKey();
      const prev = stateRef.current;
      const old: RuleProgress | undefined = prev.rules[ruleId];
      const passed = total > 0 && correct / total >= 0.6;
      const firstTime = passed && !old?.completed;
      const countsToday = passed && old?.lastCompletedDate !== today;
      const xp = countsToday ? (old?.completed ? 6 : 20) : 0;

      update((current) => {
        const oldCur = current.rules[ruleId];
        const progress: RuleProgress = {
          completed: Boolean(oldCur?.completed) || passed,
          bestScore: Math.max(oldCur?.bestScore ?? 0, correct),
          lastScore: correct,
          attempts: (oldCur?.attempts ?? 0) + 1,
          lastCompletedDate: passed ? today : oldCur?.lastCompletedDate ?? null,
        };
        const act = current.activity[today] ?? emptyActivity();
        const nextAct = {
          ...act,
          rules: act.rules + (countsToday ? 1 : 0),
          xp: act.xp + xp,
        };
        return {
          ...current,
          rules: { ...current.rules, [ruleId]: progress },
          activity: { ...current.activity, [today]: nextAct },
          streak: countsToday ? touchStreak(current, today) : current.streak,
        };
      }, true);
      return { passed, firstTime };
    },
    [update],
  );

  const recordGame = useCallback(
    (correct: number, total: number) => {
      const today = todayKey();
      update((current) => {
        const act = current.activity[today] ?? emptyActivity();
        const nextAct = {
          ...act,
          gameCorrect: act.gameCorrect + correct,
          xp: act.xp + correct * 2 + 2,
        };
        return {
          ...current,
          activity: { ...current.activity, [today]: nextAct },
          gameStats: {
            sessions: current.gameStats.sessions + 1,
            correct: current.gameStats.correct + correct,
            total: current.gameStats.total + total,
          },
          streak: correct > 0 ? touchStreak(current, today) : current.streak,
        };
      }, true);
    },
    [update],
  );

  const recordExam = useCallback(
    ({ kind, xp, percent = 0, passageId }: ExamRecord) => {
      const today = todayKey();
      update((current) => {
        const act = current.activity[today] ?? emptyActivity();
        const nextAct = { ...act, examTasks: act.examTasks + 1, xp: act.xp + xp };
        let examStats: ExamStats = current.examStats;
        if (kind === 'vocab') {
          examStats = { ...examStats, vocabBest: Math.max(examStats.vocabBest, Math.round(percent)) };
        } else if (kind === 'writing') {
          examStats = { ...examStats, writingBest: Math.max(examStats.writingBest, Math.round(percent)) };
        } else if (kind === 'reading' && passageId) {
          const prev = examStats.reading[passageId];
          examStats = {
            ...examStats,
            reading: {
              ...examStats.reading,
              [passageId]: {
                best: Math.max(prev?.best ?? 0, Math.round(percent)),
                attempts: (prev?.attempts ?? 0) + 1,
              },
            },
          };
        } else if (kind === 'speaking') {
          examStats = { ...examStats, speakingPracticed: examStats.speakingPracticed + 1 };
        }
        return {
          ...current,
          activity: { ...current.activity, [today]: nextAct },
          examStats,
          streak: touchStreak(current, today),
        };
      }, true);
    },
    [update],
  );

  const setSettings = useCallback(
    (patch: Partial<AppSettings>) => {
      update((prev) => ({ ...prev, settings: { ...prev.settings, ...patch } }));
    },
    [update],
  );

  const setCustomImage = useCallback(
    (wordId: string, url: string) => {
      const clean = cleanUrl(url);
      update((prev) => {
        const next = { ...prev.customImages };
        if (clean) next[wordId] = clean;
        else delete next[wordId];
        return { ...prev, customImages: next };
      });
    },
    [update],
  );

  const setDiscoveredImage = useCallback(
    (wordId: string, url: string, credit: string) => {
      const clean = cleanUrl(url);
      if (!clean) return;
      update((prev) => ({
        ...prev,
        discoveredImages: { ...prev.discoveredImages, [wordId]: { url: clean, credit } },
      }));
    },
    [update],
  );

  const addCustomWord = useCallback(
    (input: CustomWordInput): Word => {
      const wordText = input.word.trim();
      const baseId = `custom-${slugToId(wordText) || Date.now().toString(36)}`;
      let id = baseId;
      const prev = stateRef.current;
      let n = 2;
      while (prev.customWords.some((w) => w.id === id)) {
        id = `${baseId}-${n}`;
        n += 1;
      }
      const examples = [];
      if (input.exampleEn?.trim()) {
        examples.push({ en: input.exampleEn.trim(), ru: input.exampleRu?.trim() || 'Перевод примера не указан.' });
      }
      if (!examples.length) {
        examples.push({
          en: `I am learning the word “${wordText}”.`,
          ru: `Я учу слово «${input.translation.trim()}».`,
        });
      }
      const newWord: Word = {
        id,
        word: wordText,
        phonetic: input.phonetic?.trim() || '',
        translation: input.translation.trim(),
        pos: 'сущ.',
        level: input.level,
        stage: stageForLevel(input.level),
        moduleId: 'custom',
        emoji: input.emoji?.trim() || '📝',
        definition: input.definition?.trim() || undefined,
        examples,
        synonyms: input.synonyms?.filter(Boolean),
        kind: 'word',
      };
      update((current) => {
        const today = todayKey();
        const act = current.activity[today] ?? emptyActivity();
        return {
          ...current,
          customWords: [...current.customWords, newWord],
          activity: { ...current.activity, [today]: { ...act, xp: act.xp + 5 } },
        };
      });
      return newWord;
    },
    [update],
  );

  const removeCustomWord = useCallback(
    (id: string) => {
      update((prev) => {
        const srs = { ...prev.srs };
        delete srs[id];
        const customImages = { ...prev.customImages };
        delete customImages[id];
        const discoveredImages = { ...prev.discoveredImages };
        delete discoveredImages[id];
        return {
          ...prev,
          customWords: prev.customWords.filter((w) => w.id !== id),
          srs,
          customImages,
          discoveredImages,
        };
      });
    },
    [update],
  );

  const importBackup = useCallback((raw: unknown): { ok: boolean; error?: string } => {
    const normalized = normalizeState(raw);
    if (!normalized) {
      return {
        ok: false,
        error: 'Файл не похож на резервную копию Fluenta (нет обязательных полей или неподдерживаемая версия).',
      };
    }
    stateRef.current = normalized;
    setState(normalized);
    setSoundMuted(normalized.settings.muted);
    setSoundVolume(normalized.settings.soundVolume);
    return { ok: true };
  }, []);

  const resetAll = useCallback(() => {
    const fresh = createInitialState();
    stateRef.current = fresh;
    setState(fresh);
    setSoundMuted(fresh.settings.muted);
    setSoundVolume(fresh.settings.soundVolume);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
  }, []);

  const exportBackup = useCallback(() => JSON.stringify(stateRef.current, null, 2), []);

  const value = useMemo<ProgressContextValue>(
    () => ({
      state,
      celebration,
      storageError,
      finishPlacement,
      updatePlan,
      toggleMilestone,
      rateWord,
      completeRule,
      recordGame,
      recordExam,
      setSettings,
      setCustomImage,
      setDiscoveredImage,
      addCustomWord,
      removeCustomWord,
      importBackup,
      resetAll,
      exportBackup,
    }),
    [
      state,
      celebration,
      storageError,
      finishPlacement,
      updatePlan,
      toggleMilestone,
      rateWord,
      completeRule,
      recordGame,
      recordExam,
      setSettings,
      setCustomImage,
      setDiscoveredImage,
      addCustomWord,
      removeCustomWord,
      importBackup,
      resetAll,
      exportBackup,
    ],
  );

  return <ProgressContext.Provider value={value}>{children}</ProgressContext.Provider>;
}

export function useProgress(): ProgressContextValue {
  const ctx = useContext(ProgressContext);
  if (!ctx) throw new Error('useProgress must be used inside ProgressProvider');
  return ctx;
}

/** Эффективный стрик: если последняя учёба была не сегодня и не вчера — серия прервалась. */
export function effectiveStreak(streak: AppState['streak'], today = todayKey()): number {
  if (!streak.lastStudyDate) return 0;
  if (streak.lastStudyDate === today || streak.lastStudyDate === shiftDateKey(-1)) {
    return streak.current;
  }
  return 0;
}
