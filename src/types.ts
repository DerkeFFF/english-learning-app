export type CEFR = 'A1' | 'A2' | 'B1' | 'B2' | 'C1';
export type StageId = 1 | 2 | 3;
export type WordKind = 'word' | 'phrasal' | 'idiom' | 'linking' | 'phrase' | 'collocation' | 'academic';

export interface WordExample {
  en: string;
  ru: string;
}

export interface Word {
  id: string;
  word: string;
  phonetic: string;
  translation: string;
  pos: string;
  level: CEFR;
  stage: StageId;
  moduleId: string;
  emoji?: string;
  definition?: string;
  examples: WordExample[];
  synonyms?: string[];
  collocations?: string[];
  kind?: WordKind;
  tip?: string;
}

export interface Module {
  id: string;
  stage: StageId;
  title: string;
  subtitle: string;
  description: string;
  icon: string;
  levels: CEFR[];
  accent: 'lime' | 'violet' | 'coral' | 'sky' | 'mint' | 'sun';
  unlockPercent: number;
}

export interface StageInfo {
  id: StageId;
  eyebrow: string;
  title: string;
  description: string;
  levels: CEFR[];
  accent: string;
}

export type PlacementBlock = 'vocab' | 'grammar' | 'context' | 'listening';

export interface PlacementQuestion {
  id: string;
  block: PlacementBlock;
  level: 1 | 2 | 3 | 4 | 5;
  question: string;
  options: string[];
  correct: number;
  explanation: string;
  audioText?: string;
}

export interface PlacementAnswer {
  questionId: string;
  block: PlacementBlock;
  level: number;
  correct: boolean;
  chosen: number;
}

export type SkillKey = 'vocab' | 'grammar' | 'receptive';

export interface SkillBreakdown {
  vocab: number;
  grammar: number;
  receptive: number;
}

export interface PlacementResult {
  date: string;
  level: CEFR;
  score: number;
  correct: number;
  total: number;
  breakdown: SkillBreakdown;
  counts: Record<SkillKey, { correct: number; total: number }>;
  strongest: SkillKey;
  weakest: SkillKey;
  summary: string;
}

export interface Milestone {
  id: string;
  title: string;
  done: boolean;
}

export interface StudyPlan {
  dailyNewWords: number;
  dailyReviews: number;
  dailyRules: number;
  daysPerWeek: number;
  targetLevel: CEFR;
  focus: string[];
  notes: string;
  rationale: string;
  recommendedMinutes: number;
  milestones: Milestone[];
  customised: boolean;
}

export type VoiceProfileId = 'us-female' | 'us-male' | 'uk-female' | 'uk-male';
export type SpeechRate = 0.6 | 0.8 | 1 | 1.25;

/** Тема оформления: тёмная (по умолчанию) или светлая. */
export type ThemeMode = 'dark' | 'light';

export interface AppSettings {
  theme: ThemeMode;
  activeProfile: VoiceProfileId;
  voiceURI: string | null;
  rate: SpeechRate;
  /** Громкость озвучки, 0–100 %. */
  speechVolume: number;
  muted: boolean;
  /** Громкость звуков интерфейса, 0–100 %. */
  soundVolume: number;
  ttsProvider: 'browser' | 'openai' | 'elevenlabs';
  apiKey: string;
  elevenVoiceId: string;
  openaiVoice: string;
}

export type SrsGrade = 'again' | 'hard' | 'good' | 'easy';
export type CardStatus = 'learning' | 'review';

export interface SrsCard {
  wordId: string;
  ease: number;
  interval: number;
  reps: number;
  lapses: number;
  dueAt: number;
  lastReviewedAt: number;
  firstLearnedAt: number;
  status: CardStatus;
}

export interface RuleProgress {
  completed: boolean;
  bestScore: number;
  lastScore: number;
  attempts: number;
  lastCompletedDate: string | null;
}

export interface DayActivity {
  newWords: number;
  reviews: number;
  rules: number;
  gameCorrect: number;
  examTasks: number;
  xp: number;
}

export interface ExamStats {
  vocabBest: number;
  reading: Record<string, { best: number; attempts: number }>;
  writingBest: number;
  speakingPracticed: number;
}

export interface AppState {
  version: 1;
  onboarded: boolean;
  placement: PlacementResult | null;
  plan: StudyPlan;
  settings: AppSettings;
  srs: Record<string, SrsCard>;
  rules: Record<string, RuleProgress>;
  activity: Record<string, DayActivity>;
  streak: { current: number; longest: number; lastStudyDate: string | null };
  customImages: Record<string, string>;
  discoveredImages: Record<string, { url: string; credit: string }>;
  customWords: Word[];
  gameStats: { sessions: number; correct: number; total: number };
  examStats: ExamStats;
  placementHistory: PlacementResult[];
  goalCelebratedOn: string | null;
  createdAt: string;
}

export interface RuleExercise {
  question: string;
  options: string[];
  correct: number;
  explanation: string;
}

export interface GrammarRule {
  id: string;
  title: string;
  level: CEFR;
  stage: StageId;
  tagline: string;
  explanation: string;
  scheme: string[];
  examples: { en: string; ru: string }[];
  tip: string;
  exercises: RuleExercise[];
}

export interface ReadingPassage {
  id: string;
  exam: 'IELTS' | 'TOEFL' | 'IELTS / TOEFL';
  title: string;
  topic: string;
  level: string;
  text: string;
  blanks: { answer: string; hint: string }[];
  bank: string[];
  explanation: string;
}

export interface WritingUpgrade {
  id: string;
  simple: string;
  target: string;
  options: string[];
  correct: number;
  explanation: string;
  band: string;
}

export interface ExamVocabItem {
  id: string;
  word: string;
  translation: string;
  definition: string;
  example: string;
  options: string[];
  correct: number;
}

export interface SpeakingPhrase {
  phrase: string;
  ru: string;
  use: string;
  example: string;
  part: 'Part 1' | 'Part 2' | 'Part 3' | 'TOEFL';
}
