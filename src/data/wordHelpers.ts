import type { CEFR, StageId, Word, WordExample, WordKind } from '../types';

/**
 * Компактный формат слова:
 * [word, phonetic, translation, pos, emoji, ex1en, ex1ru, ex2en, ex2ru, definition?, synonyms?, collocations?, level?, tip?]
 */
export type WordSeed = [
  word: string,
  phonetic: string,
  translation: string,
  pos: string,
  emoji: string,
  ex1en: string,
  ex1ru: string,
  ex2en?: string,
  ex2ru?: string,
  definition?: string,
  synonyms?: string[],
  collocations?: string[],
  level?: CEFR,
  tip?: string,
];

export function wordId(word: string): string {
  return word
    .toLowerCase()
    .replace(/[’']/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function makeWords(
  moduleId: string,
  stage: StageId,
  defaultLevel: CEFR,
  kind: WordKind,
  seeds: WordSeed[],
): Word[] {
  return seeds.map((s) => {
    const examples: WordExample[] = [{ en: s[5], ru: s[6] }];
    if (s[7] && s[8]) examples.push({ en: s[7], ru: s[8] });
    const word: Word = {
      id: wordId(s[0]),
      word: s[0],
      phonetic: s[1],
      translation: s[2],
      pos: s[3],
      level: s[12] ?? defaultLevel,
      stage,
      moduleId,
      emoji: s[4],
      examples,
      kind,
    };
    if (s[9]) word.definition = s[9];
    if (s[10]?.length) word.synonyms = s[10];
    if (s[11]?.length) word.collocations = s[11];
    if (s[13]) word.tip = s[13];
    return word;
  });
}
