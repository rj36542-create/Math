import { pad } from './helpers';
import type { BlitzPadCard } from './types';

/**
 * Part 0: every multiplication fact from 1×1 through 20×10 (200 facts).
 * Selected high-value facts (11×7..19×7 and 19×9) flip into reverse division prompts.
 */

export function isReverseDivision(a: number, b: number): boolean {
  return (b === 7 && a >= 11 && a <= 19) || (a === 19 && b === 9);
}

function tableShortcut(a: number, b: number): string {
  if (a === 1) return `1 × ${b} is just ${b}.`;
  if (b === 1) return `${a} × 1 is just ${a}.`;
  if (b === 10) return `Append a zero: ${a} × 10 = ${a * 10}.`;
  if (b === 9) return `10 × ${a} minus ${a}: ${10 * a} − ${a} = ${a * 9}.`;
  if (b === 5) return `Half of 10 × ${a}: ${10 * a} ÷ 2 = ${a * 5}.`;
  if (a >= 11) {
    return `Split ${a} into 10 + ${a - 10}: 10×${b} + ${a - 10}×${b} = ${10 * b} + ${(a - 10) * b} = ${a * b}.`;
  }
  return `Add one more ${a}: ${a}×${b - 1} + ${a} = ${a * (b - 1)} + ${a} = ${a * b}.`;
}

function deckTag(a: number): string {
  if (a <= 10) return 'tables-1-10';
  if (a <= 15) return 'tables-11-15';
  return 'tables-16-20';
}

/** Build one table card. `id` is injectable so procedural variants keep the same FSRS card id. */
export function makeTableCard(a: number, b: number, id: string = `mul:${a}x${b}`): BlitzPadCard {
  const product = a * b;
  const reverse = isReverseDivision(a, b);
  const answer = reverse ? b : product;
  const tags = ['tables', deckTag(a)];
  if (reverse) tags.push('reverse-division');
  return pad({
    id,
    part: 0,
    topicId: 'P0',
    refId: 'tables',
    prompt: reverse ? `${product} \\div ${a} = ?` : `${a} \\times ${b} = ?`,
    answer,
    answerLatex: reverse
      ? `${b} \\quad (\\text{since } ${a} \\times ${b} = ${product})`
      : `${product}`,
    shortcut: reverse
      ? `Ask: ${a} × ? = ${product}. Since ${a} × ${b} = ${product}, the answer is ${b}.`
      : tableShortcut(a, b),
    tags,
  });
}

function buildTables(): BlitzPadCard[] {
  const cards: BlitzPadCard[] = [];
  for (let a = 1; a <= 20; a += 1) {
    for (let b = 1; b <= 10; b += 1) {
      cards.push(makeTableCard(a, b));
    }
  }
  return cards;
}

export const tableCards: BlitzPadCard[] = buildTables();
