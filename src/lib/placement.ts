import { PLACEMENT_BANK, PLACEMENT_STEPS, PLACEMENT_TOTAL } from '../data/placement';
import type {
  CEFR,
  PlacementAnswer,
  PlacementBlock,
  PlacementQuestion,
  PlacementResult,
  SkillKey,
} from '../types';
import { clamp } from './utils';

export const BLOCK_LABELS: Record<PlacementBlock, string> = {
  vocab: 'Лексика',
  grammar: 'Грамматика',
  context: 'Контекст',
  listening: 'Аудирование',
};

export const SKILL_LABELS: Record<SkillKey, string> = {
  vocab: 'Лексика',
  grammar: 'Грамматика',
  receptive: 'Понимание и аудирование',
};

export interface PlacementStep {
  question: PlacementQuestion;
  index: number;
  total: number;
  block: PlacementBlock;
  blockIndex: number;
  blockTotal: number;
  targetLevel: number;
}

/**
 * Адаптивный движок: стартуем со сложности A2, после правильного ответа
 * поднимаем уровень на ступень, после ошибки — опускаем. Внутри блока
 * вопросы не повторяются; если на нужном уровне вопросы закончились,
 * берём ближайший по сложности.
 */
export function getNextPlacementQuestion(
  answers: PlacementAnswer[],
  bank: PlacementQuestion[] = PLACEMENT_BANK,
): PlacementStep | null {
  const index = answers.length;
  if (index >= PLACEMENT_STEPS.length) return null;

  const block = PLACEMENT_STEPS[index];
  const blockAnswers = answers.filter((a) => a.block === block);
  let target = 2;
  if (blockAnswers.length) {
    const last = blockAnswers[blockAnswers.length - 1];
    target = last.correct ? last.level + 1 : last.level - 1;
  }
  target = clamp(target, 1, 5);

  const used = new Set(answers.map((a) => a.questionId));
  const pool = bank.filter((q) => q.block === block && !used.has(q.id));
  let candidates = pool.filter((q) => q.level === target);

  if (!candidates.length) {
    const distances = pool.map((q) => Math.abs(q.level - target));
    const min = Math.min(...distances);
    candidates = pool.filter((q) => Math.abs(q.level - target) === min);
  }
  const question = candidates[0];
  if (!question) return null;

  const blockTotal = PLACEMENT_STEPS.filter((b) => b === block).length;
  return {
    question,
    index,
    total: PLACEMENT_TOTAL,
    block,
    blockIndex: blockAnswers.length,
    blockTotal,
    targetLevel: target,
  };
}

export function answerPlacementQuestion(
  question: PlacementQuestion,
  isCorrect: boolean,
  chosenIndex: number,
): PlacementAnswer {
  return {
    questionId: question.id,
    block: question.block,
    level: question.level,
    correct: isCorrect,
    chosen: chosenIndex,
  };
}

export function computePlacementResult(
  answers: PlacementAnswer[],
  bank: PlacementQuestion[] = PLACEMENT_BANK,
): PlacementResult {
  const byId = new Map(bank.map((q) => [q.id, q]));

  let weighted = 0;
  let maxWeighted = 0;
  let correct = 0;

  const blockAbility: Record<PlacementBlock, number> = {
    vocab: 1,
    grammar: 1,
    context: 1,
    listening: 1,
  };
  const blockHasCorrect: Record<PlacementBlock, boolean> = {
    vocab: false,
    grammar: false,
    context: false,
    listening: false,
  };

  const skillPoints: Record<SkillKey, { got: number; max: number; correct: number; total: number }> = {
    vocab: { got: 0, max: 0, correct: 0, total: 0 },
    grammar: { got: 0, max: 0, correct: 0, total: 0 },
    receptive: { got: 0, max: 0, correct: 0, total: 0 },
  };

  for (const a of answers) {
    const q = byId.get(a.questionId);
    if (!q) continue;
    const skill: SkillKey = a.block === 'vocab' ? 'vocab' : a.block === 'grammar' ? 'grammar' : 'receptive';
    maxWeighted += a.level;
    skillPoints[skill].max += a.level;
    skillPoints[skill].total += 1;
    if (a.correct) {
      weighted += a.level;
      correct += 1;
      skillPoints[skill].got += a.level;
      skillPoints[skill].correct += 1;
      if (!blockHasCorrect[a.block] || a.level > blockAbility[a.block]) {
        blockAbility[a.block] = a.level;
        blockHasCorrect[a.block] = true;
      }
    }
  }

  // Уровень определяется адаптивной «лестницей»: самый высокий уровень,
  // на котором в каждом блоке был дан верный ответ, усреднённый по 3 навыкам.
  const receptiveAbility = (blockAbility.context + blockAbility.listening) / 2;
  const ability = (blockAbility.vocab + blockAbility.grammar + receptiveAbility) / 3;

  let level: CEFR;
  if (ability < 1.5) level = 'A1';
  else if (ability < 2.5) level = 'A2';
  else if (ability < 3.5) level = 'B1';
  else if (ability < 4.5) level = 'B2';
  else level = 'C1';

  const percent = (s: SkillKey) =>
    skillPoints[s].max ? Math.round((skillPoints[s].got / skillPoints[s].max) * 100) : 0;

  const breakdown = {
    vocab: percent('vocab'),
    grammar: percent('grammar'),
    receptive: percent('receptive'),
  };

  const skillKeys: SkillKey[] = ['vocab', 'grammar', 'receptive'];
  const strongest = [...skillKeys].sort((a, b) => breakdown[b] - breakdown[a])[0];
  const weakest = [...skillKeys].sort((a, b) => breakdown[a] - breakdown[b])[0];

  const summaries: Record<CEFR, string> = {
    A1: 'Отличный старт! Ты уже знаешь базовые слова. Сейчас важнее всего — визуальные карточки, простая грамматика и короткие фразы каждый день.',
    A2: 'База уже есть: бытовые темы и простые времена тебе по силам. Укрепим фундамент и начнём уверенно говорить о повседневном.',
    B1: 'Уверенный средний старт. Ты справляешься с основными временами — пора расширять словарь, подключать фразовые глаголы и простые аргументы.',
    B2: 'Сильный результат! Ты понимаешь сложные конструкции. Сфокусируемся на точности, академической лексике и формате IELTS/TOEFL.',
    C1: 'Продвинутый уровень! Твоя задача — отточить академический стиль, редкие конструкции и экзаменационные стратегии IELTS Academic / TOEFL iBT.',
  };

  return {
    date: new Date().toISOString(),
    level,
    score: maxWeighted ? Math.round((weighted / maxWeighted) * 100) : 0,
    correct,
    total: answers.length,
    breakdown,
    counts: {
      vocab: { correct: skillPoints.vocab.correct, total: skillPoints.vocab.total },
      grammar: { correct: skillPoints.grammar.correct, total: skillPoints.grammar.total },
      receptive: { correct: skillPoints.receptive.correct, total: skillPoints.receptive.total },
    },
    strongest,
    weakest,
    summary: summaries[level],
  };
}

/** Варианты ответа для UI: перемешиваем, сохраняя правильный индекс. */
export function shuffledOptions(question: PlacementQuestion): { options: string[]; correct: number } {
  const indexed = question.options.map((text, i) => ({ text, isCorrect: i === question.correct }));
  for (let i = indexed.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [indexed[i], indexed[j]] = [indexed[j], indexed[i]];
  }
  return {
    options: indexed.map((o) => o.text),
    correct: indexed.findIndex((o) => o.isCorrect),
  };
}
