import { pad } from './helpers';
import { squareShortcut } from './part1';
import { makeTableCard } from './tables';
import type { Card } from './types';

/**
 * Procedural deck cycling.
 *
 * When a marathon session asks for more cards than a deck holds, later passes
 * reuse the same FSRS card ids but swap the operands for procedural cards
 * (tables, squares, cubes) so the learner sees fresh numbers instead of the
 * exact same prompt twice in a row.
 */
export function makeSessionVariant(card: Card, cycle: number): Card {
  if (!Number.isFinite(cycle) || cycle <= 0) return card;

  const mul = /^mul:(\d+)x(\d+)$/.exec(card.id);
  if (mul) {
    const a = Number(mul[1]);
    const b = Number(mul[2]);
    const a2 = (((a - 1 + cycle * 3) % 20) + 20) % 20 + 1;
    let b2 = (((b - 1 + cycle * 4 + 1) % 10) + 10) % 10 + 1;
    if (a2 === a && b2 === b) b2 = (b2 % 10) + 1;
    return makeTableCard(a2, b2, card.id);
  }

  const sq = /^sq:(\d+)$/.exec(card.id);
  if (sq) {
    const n = Number(sq[1]);
    let n2 = (((n - 1 + cycle * 7 + 3) % 30) + 30) % 30 + 1;
    if (n2 === n) n2 = (n2 % 30) + 1;
    const tier = n2 <= 10 ? 'squares-1-10' : n2 <= 20 ? 'squares-11-20' : 'squares-21-30';
    return pad({
      id: card.id,
      part: card.part,
      topicId: card.topicId,
      refId: tier === 'squares-21-30' ? 't2-squares-21-30' : 't2-squares-1-20',
      prompt: `${n2}^2 = ?`,
      answer: n2 * n2,
      shortcut: squareShortcut(n2),
      tags: ['squares', tier],
    });
  }

  const cube = /^cube:(\d+)$/.exec(card.id);
  if (cube) {
    const n = Number(cube[1]);
    let n2 = (((n - 1 + cycle * 5 + 2) % 15) + 15) % 15 + 1;
    if (n2 === n) n2 = (n2 % 15) + 1;
    return pad({
      id: card.id,
      part: card.part,
      topicId: card.topicId,
      refId: card.refId,
      prompt: `${n2}^3 = ?`,
      answer: n2 * n2 * n2,
      shortcut: `${n2}³ = ${n2}² × ${n2} = ${n2 * n2} × ${n2} = ${n2 * n2 * n2}.`,
      tags: ['cubes'],
    });
  }

  return card;
}
