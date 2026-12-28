import type { CEFR, StageId, Word } from '../types';
import { WORDS_STAGE_1 } from './wordsStage1';
import { WORDS_STAGE_2 } from './wordsStage2';
import { WORDS_STAGE_3 } from './wordsStage3';

export const WORDS: Word[] = [...WORDS_STAGE_1, ...WORDS_STAGE_2, ...WORDS_STAGE_3];

export const WORD_MAP: Record<string, Word> = Object.fromEntries(WORDS.map((w) => [w.id, w]));

export function getAllWords(customWords: Word[] = []): Word[] {
  return customWords.length ? [...WORDS, ...customWords] : WORDS;
}

export function getWord(id: string, customWords: Word[] = []): Word | undefined {
  return WORD_MAP[id] ?? customWords.find((w) => w.id === id);
}

export function wordsByModule(moduleId: string, customWords: Word[] = []): Word[] {
  return getAllWords(customWords).filter((w) => w.moduleId === moduleId);
}

export function wordsByStage(stage: StageId): Word[] {
  return WORDS.filter((w) => w.stage === stage);
}

export const WORDS_BY_LEVEL: Record<CEFR, Word[]> = {
  A1: WORDS.filter((w) => w.level === 'A1'),
  A2: WORDS.filter((w) => w.level === 'A2'),
  B1: WORDS.filter((w) => w.level === 'B1'),
  B2: WORDS.filter((w) => w.level === 'B2'),
  C1: WORDS.filter((w) => w.level === 'C1'),
};

export const CORE_WORD_COUNT = WORDS.filter((w) => w.stage === 1).length;
