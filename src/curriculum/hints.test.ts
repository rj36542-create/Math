import { describe, expect, it } from 'vitest';
import { ALL_CARDS, CARD_BY_ID, getSessionCard, hintFor } from './index';
import { isCompleteHint } from './hints';
import type { BlitzPadCard, Card, SlicerCard } from './types';

const CYCLES = [0, 1, 2];

function hintText(hint: ReturnType<typeof hintFor>): string {
  return [
    hint.concept,
    hint.shortcut,
    ...hint.method,
    ...hint.solution.map((line) => line.text ?? line.latex ?? ''),
    hint.finalAnswer.text ?? hint.finalAnswer.latex ?? '',
  ].join(' ');
}

describe('Unlimited hint system — every drill card produces a real, tailored hint', () => {
  it('is complete for every card and every deck cycle (cycle 0, 1, 2)', () => {
    const failures: string[] = [];
    let checked = 0;
    for (const base of ALL_CARDS) {
      for (const cycle of CYCLES) {
        const card = getSessionCard(base.id, cycle);
        if (!card) {
          failures.push(`${base.id} cycle ${cycle}: missing card`);
          continue;
        }
        const hint = hintFor(card);
        checked += 1;
        if (!isCompleteHint(hint)) failures.push(`${base.id} (cycle ${cycle}): incomplete hint`);
        if (hint.method.length < 3) failures.push(`${base.id} (cycle ${cycle}): method needs 3+ steps`);
        if (hint.solution.length < 2) failures.push(`${base.id} (cycle ${cycle}): solution needs 2+ steps`);
        const texts = [hint.concept, hint.shortcut, ...hint.method, ...hint.solution.map((l) => l.text ?? ''), hint.finalAnswer.text ?? ''].filter(Boolean);
        for (const text of texts) {
          if (/\\[a-zA-Z]+/.test(text) || /\$[^$]+\$/.test(text)) {
            failures.push(`${base.id} (cycle ${cycle}): raw LaTeX in plain hint text: ${text}`);
          }
          if (/lorem|placeholder|generic hint/i.test(text)) failures.push(`${base.id}: placeholder text`);
        }
        if (!hint.ruleLatex && !hint.concept) failures.push(`${base.id}: missing rule`);
      }
    }
    expect(failures).toEqual([]);
    expect(checked).toBe(ALL_CARDS.length * CYCLES.length);
    expect(checked).toBeGreaterThanOrEqual(663 * 3);
  });

  it('multiplication hints show the exact product and split method', () => {
    const card = CARD_BY_ID.get('mul:7x8') as Card;
    const hint = hintFor(card);
    expect(hint.concept).toContain('7');
    expect(hint.solution.some((l) => (l.latex ?? '').includes('56') || (l.text ?? '').includes('56'))).toBe(true);
    expect(hint.finalAnswer.latex).toBe('56');
    const big = hintFor(CARD_BY_ID.get('mul:13x4') as Card);
    expect(big.solution.some((l) => (l.latex ?? '').includes('10 \\times 4 = 40'))).toBe(true);
    expect(big.solution.some((l) => (l.latex ?? '').includes('3 \\times 4 = 12'))).toBe(true);
    expect(big.solution.some((l) => (l.latex ?? '').includes('40 + 12 = 52'))).toBe(true);
    expect(big.finalAnswer.latex).toBe('52');
  });

  it('reverse-division table cards hint with the related multiplication fact', () => {
    const reverse = CARD_BY_ID.get('mul:13x7') as BlitzPadCard;
    expect(reverse.promptLatex).toContain('\\div');
    const hint = hintFor(reverse);
    expect(hint.concept.toLowerCase()).toContain('division');
    expect(hint.solution.some((l) => (l.text ?? '').includes('missing factor'))).toBe(true);
    expect(hint.finalAnswer.latex).toBe('7');
  });

  it('prime, square, cube and root hints carry the real number and answer', () => {
    const prime = hintFor(CARD_BY_ID.get('prime:97') as Card);
    expect(hintText(prime)).toContain('97');
    expect(prime.finalAnswer.text).toBe('PRIME');

    const notPrime = hintFor(CARD_BY_ID.get('prime:91') as Card);
    expect(hintText(notPrime)).toContain('7');
    expect(notPrime.finalAnswer.text).toBe('COMPOSITE');

    const sq = CARD_BY_ID.get('sq:17') as Card;
    const sqHint = hintFor(sq);
    expect(sqHint.finalAnswer.latex).toBe(sq.answerLatex);
    expect(sqHint.solution.some((l) => (l.text ?? '').includes('289') || (l.latex ?? '').includes('289'))).toBe(true);

    const cube = CARD_BY_ID.get('cube:9') as Card;
    const cubeHint = hintFor(cube);
    expect(cubeHint.finalAnswer.latex).toBe(cube.answerLatex);
    expect(cubeHint.solution.some((l) => (l.text ?? '').includes('729') || (l.latex ?? '').includes('729'))).toBe(true);
  });

  it('fraction and percentage hints show the exact decimal/percent value', () => {
    const frac = ALL_CARDS.find((c) => c.id.startsWith('frac:')) as Card;
    expect(frac).toBeDefined();
    const hint = hintFor(frac);
    expect(isCompleteHint(hint)).toBe(true);
    expect(hint.finalAnswer.text ?? hint.finalAnswer.latex).toBe(frac.answerLatex);
  });

  it('divisibility apply hints walk the actual rule check for the given number', () => {
    const apply = ALL_CARDS.filter((c) => c.id.startsWith('t1:div-apply-'));
    expect(apply.length).toBeGreaterThan(0);
    for (const card of apply) {
      const hint = hintFor(card);
      const m = /^Is ([\d,]+) divisible by (\d+)\?$/.exec((card as SlicerCard).promptText ?? '');
      expect(m, card.id).not.toBeNull();
      expect(hintText(hint)).toContain(m![1]);
      expect(hint.finalAnswer.text).toBe((card as SlicerCard).buckets[(card as SlicerCard).answerIndex]);
      expect(hint.solution.length).toBeGreaterThanOrEqual(3);
    }
  });

  it('number-system true/false hints quote the statement and name the concept', () => {
    const nt = ALL_CARDS.filter((c) => c.id.startsWith('t1:nt-'));
    expect(nt.length).toBe(16);
    for (const card of nt) {
      const hint = hintFor(card);
      const text = hintText(hint);
      expect(hint.concept.length, card.id).toBeGreaterThan(3);
      expect(text).toContain((card as SlicerCard).promptText ?? '');
      expect(hint.finalAnswer.text).toBe((card as SlicerCard).buckets[(card as SlicerCard).answerIndex]);
      expect(hint.method).toHaveLength(3);
    }
  });

  it('forge cards end on the highlighted correct formula and every family card gets a matched rule', () => {
    const forgeCards = ALL_CARDS.filter((c) => c.game === 'forge');
    expect(forgeCards.length).toBeGreaterThan(50);
    for (const card of forgeCards) {
      const hint = hintFor(card);
      expect(hint.finalAnswer.latex, card.id).toBe(card.answerLatex);
      expect(hint.solution.some((l) => l.latex === card.answerLatex), card.id).toBe(true);
      expect(hint.method.length, card.id).toBeGreaterThanOrEqual(3);
    }
    const pad = CARD_BY_ID.get('t6:app-1') as BlitzPadCard;
    const padHint = hintFor(pad);
    expect(padHint.finalAnswer.latex).toBe('240');
    expect(padHint.concept.length).toBeGreaterThan(2);
  });
});
