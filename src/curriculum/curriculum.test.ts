import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  ALL_CARDS,
  CARD_BY_ID,
  CARDS_BY_PART,
  CATALOG,
  FRACTION_TABLE,
  REFERENCE_CHAPTERS,
  REFERENCE_SECTIONS,
  TOPICS,
  buildCatalogJson,
  chapterEntries,
  countChapterEntries,
} from './index';
import type { BlitzChoiceCard, BlitzPadCard, Card, ForgeCard, SlicerCard } from './types';

const EXPECTED_PRIMES = [
  2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59, 61, 67, 71, 73, 79, 83, 89, 97,
];

function isPrimeTrial(n: number): boolean {
  if (n < 2) return false;
  for (let d = 2; d * d <= n; d += 1) {
    if (n % d === 0) return false;
  }
  return true;
}

function card(id: string): Card {
  const c = CARD_BY_ID.get(id);
  if (!c) throw new Error(`Missing card ${id}`);
  return c;
}

function forgeSlots(id: string): string[] {
  const c = card(id);
  if (c.game !== 'forge') throw new Error(`${id} is not a forge card`);
  return c.slots;
}

function cardsWithTag(tag: string): Card[] {
  return ALL_CARDS.filter((c) => c.tags.includes(tag));
}

describe('Part 0 — Multiplication Tables 1–20', () => {
  it('contains every fact from 1×1 through 20×10 exactly once (200 facts)', () => {
    const tables = CARDS_BY_PART[0];
    expect(tables).toHaveLength(200);
    for (let a = 1; a <= 20; a += 1) {
      for (let b = 1; b <= 10; b += 1) {
        const c = card(`mul:${a}x${b}`) as BlitzPadCard;
        expect(c.part).toBe(0);
        expect(c.game).toBe('blitz');
        expect(c.mode).toBe('pad');
        const reverse = c.promptLatex.includes('\\div');
        if (reverse) {
          expect(c.promptLatex).toBe(`${a * b} \\div ${a} = ?`);
          expect(c.acceptNumbers[0]).toBe(b);
          expect(c.answerText).toBe(String(b));
        } else {
          expect(c.promptLatex).toBe(`${a} \\times ${b} = ?`);
          expect(c.acceptNumbers[0]).toBe(a * b);
          expect(c.answerText).toBe(String(a * b));
        }
        expect(c.tags).toEqual(expect.arrayContaining(['tables', 'topic:P0', 'part:0']));
      }
    }
  });

  it('groups facts into the three sub-decks: 1–10 (100), 11–15 (50), 16–20 (50)', () => {
    expect(cardsWithTag('tables-1-10')).toHaveLength(100);
    expect(cardsWithTag('tables-11-15')).toHaveLength(50);
    expect(cardsWithTag('tables-16-20')).toHaveLength(50);
  });

  it('includes reverse-division prompts for high-value facts such as 119 ÷ 17', () => {
    const reverse = cardsWithTag('reverse-division');
    expect(reverse.length).toBeGreaterThanOrEqual(9);
    const c = card('mul:17x7') as BlitzPadCard;
    expect(c.promptLatex).toBe('119 \\div 17 = ?');
    expect(c.acceptNumbers).toEqual([7]);
    // 17×7 stays a table fact for normal recall in other forms too.
    expect((card('mul:18x8') as BlitzPadCard).acceptNumbers[0]).toBe(144);
    expect((card('mul:19x6') as BlitzPadCard).acceptNumbers[0]).toBe(114);
    // 19×9 flips into reverse division (171 ÷ 19 = 9); 19×10 stays a direct fact.
    const rev199 = card('mul:19x9') as BlitzPadCard;
    expect(rev199.promptLatex).toBe('171 \\div 19 = ?');
    expect(rev199.acceptNumbers).toEqual([9]);
    expect((card('mul:19x10') as BlitzPadCard).acceptNumbers[0]).toBe(190);
  });
});

describe('Part 1 — Squares, cubes, roots, exponents, primes and fractions', () => {
  it('covers squares 1–30 with exact values', () => {
    const squares = cardsWithTag('squares');
    expect(squares).toHaveLength(30);
    for (let n = 1; n <= 30; n += 1) {
      const c = card(`sq:${n}`) as BlitzPadCard;
      expect(c.promptLatex).toBe(`${n}^2 = ?`);
      expect(c.acceptNumbers[0]).toBe(n * n);
    }
    expect(cardsWithTag('squares-1-10')).toHaveLength(10);
    expect(cardsWithTag('squares-11-20')).toHaveLength(10);
    expect(cardsWithTag('squares-21-30')).toHaveLength(10);
  });

  it('covers cubes 1–15 with exact values', () => {
    const cubes = cardsWithTag('cubes');
    expect(cubes).toHaveLength(15);
    for (let n = 1; n <= 15; n += 1) {
      const c = card(`cube:${n}`) as BlitzPadCard;
      expect(c.promptLatex).toBe(`${n}^3 = ?`);
      expect(c.acceptNumbers[0]).toBe(n * n * n);
    }
  });

  it('covers the seven decimal roots with the specified approximations', () => {
    const roots: Array<[number, string]> = [
      [2, '1.414'],
      [3, '1.732'],
      [5, '2.236'],
      [6, '2.449'],
      [7, '2.646'],
      [8, '2.828'],
      [10, '3.162'],
    ];
    for (const [n, value] of roots) {
      const c = card(`root:${n}`) as BlitzChoiceCard;
      expect(c.mode).toBe('choice');
      expect(c.choices[c.answerIndex]).toBe(value);
      expect(c.choices).toHaveLength(4);
      expect(new Set(c.choices).size).toBe(4);
    }
  });

  it('has all 9 exponent laws with the exact formulas', () => {
    const expected: Record<number, string> = {
      1: 'a^{m+n}',
      2: 'a^{m-n}',
      3: 'a^{m \\times n}',
      4: '(ab)^m',
      5: '\\left(\\frac{a}{b}\\right)^m',
      6: '1',
      7: '\\frac{1}{a^m}',
      8: '\\left(\\frac{b}{a}\\right)^m',
      9: '\\left(\\sqrt[n]{a}\\right)^m',
    };
    for (let n = 1; n <= 9; n += 1) {
      const c = card(`t3:exp-law-${n}`) as ForgeCard;
      expect(c.tags).toEqual(expect.arrayContaining(['exponents', `exp-law-${n}`]));
      expect(c.slots).toEqual([expected[n]]);
      expect(c.tiles).toContain(expected[n]);
    }
  });

  it('lists exactly the 25 primes from 1 to 100 and classifies traps correctly', () => {
    const primeCards = cardsWithTag('prime-list').filter((c) => c.id.startsWith('prime:'));
    const classifiedPrimes = primeCards
      .filter((c) => (c as SlicerCard).buckets[(c as SlicerCard).answerIndex] === 'PRIME')
      .map((c) => Number(c.id.split(':')[1]))
      .sort((a, b) => a - b);
    expect(classifiedPrimes).toEqual(EXPECTED_PRIMES);
    expect(classifiedPrimes).toHaveLength(25);

    for (const trap of [51, 57, 87, 91]) {
      const c = card(`prime:${trap}`) as SlicerCard;
      expect(c.buckets[c.answerIndex]).toBe('COMPOSITE');
      expect(c.tags).toContain('prime-trap');
      expect(isPrimeTrial(trap)).toBe(false);
    }
    const one = card('prime:1') as SlicerCard;
    expect(one.buckets[one.answerIndex]).toBe('NEITHER');

    // Every prime-classifier card agrees with trial division.
    for (const c of ALL_CARDS.filter((x) => x.id.startsWith('prime:'))) {
      const n = Number(c.id.split(':')[1]);
      const s = c as SlicerCard;
      const label = s.buckets[s.answerIndex];
      if (n === 1) expect(label).toBe('NEITHER');
      else expect(label).toBe(isPrimeTrial(n) ? 'PRIME' : 'COMPOSITE');
    }
  });

  it('covers divisibility rules 2–11 and validates every application card by arithmetic', () => {
    for (let d = 2; d <= 11; d += 1) {
      expect(card(`t1:div-rule-${d}`).tags).toContain(`div-rule-${d}`);
      expect(cardsWithTag(`div-apply-${d}`).length).toBeGreaterThanOrEqual(1);
    }
    const applyCards = ALL_CARDS.filter((c) => c.id.startsWith('t1:div-apply-'));
    expect(applyCards.length).toBeGreaterThanOrEqual(14);
    for (const c of applyCards) {
      const s = c as SlicerCard;
      const m = /^Is ([\d,]+) divisible by (\d+)\?$/.exec(s.promptText ?? '');
      expect(m).not.toBeNull();
      const n = Number(m![1]!.replace(/,/g, ''));
      const d = Number(m![2]);
      const answeredYes = s.buckets[s.answerIndex] === 'YES';
      expect(answeredYes).toBe(n % d === 0);
    }
  });

  it('encodes the full fraction table 1/2..1/25 and every listed multiple', () => {
    // Denominators 2..25 all have a unit-fraction benchmark.
    for (let q = 2; q <= 25; q += 1) {
      expect(CARD_BY_ID.has(`frac:1/${q}`), `missing 1/${q}`).toBe(true);
    }
    const required: Array<[number, number, string]> = [
      [1, 2, '50'], [3, 2, '150'], [1, 3, '33.33'], [2, 3, '66.67'], [1, 4, '25'], [3, 4, '75'],
      [1, 5, '20'], [2, 5, '40'], [3, 5, '60'], [4, 5, '80'], [1, 6, '16.67'], [5, 6, '83.33'],
      [1, 7, '14.28'], [2, 7, '28.57'], [3, 7, '42.85'], [1, 8, '12.5'], [3, 8, '37.5'], [5, 8, '62.5'],
      [7, 8, '87.5'], [1, 9, '11.11'], [1, 10, '10'], [1, 11, '9.09'], [1, 12, '8.33'], [5, 12, '41.67'],
      [1, 15, '6.67'], [1, 16, '6.25'], [3, 16, '18.75'], [1, 20, '5'], [3, 20, '15'], [7, 20, '35'],
      [1, 25, '4'], [2, 25, '8'], [3, 25, '12'],
    ];
    for (const [p, q, pct] of required) {
      const c = card(`frac:${p}/${q}`) as BlitzChoiceCard;
      expect(c.choices[c.answerIndex]).toBe(`${pct}\\%`);
      expect(c.answerLatex).toBe(`${pct}\\%`);
    }
    // Every table row is mathematically sound within 0.02 percentage points.
    expect(FRACTION_TABLE.length).toBe(49);
    for (const [p, q, pct] of FRACTION_TABLE) {
      const truePct = (p / q) * 100;
      expect(Math.abs(Number(pct) - truePct), `${p}/${q}`).toBeLessThan(0.02);
      const c = card(`frac:${p}/${q}`) as BlitzChoiceCard;
      expect(c.choices).toHaveLength(4);
      expect(new Set(c.choices).size).toBe(4);
      expect(c.choices[c.answerIndex]).toBe(`${pct}\\%`);
    }
  });

  it('includes the key Part 1 operations with exact formulas', () => {
    expect(forgeSlots('t4:op-butterfly')).toEqual(['\\frac{ad \\pm bc}{bd}']);
    expect(forgeSlots('t4:op-divide')).toEqual(['\\frac{a}{b} \\times \\frac{d}{c}']);
    expect(forgeSlots('t4:op-mirror')).toEqual(['B\\% \\text{ of } A']);
    expect(forgeSlots('t4:op-successive')).toEqual(['A + B + \\frac{AB}{100}']);
    expect(forgeSlots('t2:surd-2')).toEqual(['\\sqrt{a}\\sqrt{b}']);
    const trap = card('t2:surd-tf-trap-all') as SlicerCard;
    expect(trap.buckets[trap.answerIndex]).toBe('FALSE');
  });
});

describe('Part 2 — Algebra, ratios, financial math and set theory', () => {
  it('has all 9 algebraic identities with the exact formulas', () => {
    const expected: Record<number, string[]> = {
      1: ['a^2+2ab+b^2'],
      2: ['a^2-2ab+b^2'],
      3: ['(a-b)(a+b)'],
      4: ['(a+b)', 'ab'],
      5: ['3ab', '(a+b)'],
      6: ['a^3-b^3-3ab(a-b)'],
      7: ['a^2-ab+b^2'],
      8: ['a^2+ab+b^2'],
      9: ['2(ab+bc+ca)'],
    };
    for (let n = 1; n <= 9; n += 1) {
      const c = card(`t5:identity-${n}`) as ForgeCard;
      expect(c.tags).toEqual(expect.arrayContaining(['identities', `identity-${n}`]));
      expect(c.slots).toEqual(expected[n]);
    }
  });

  it('verifies identities numerically on sample values', () => {
    const a = 3;
    const b = 5;
    const c = 2;
    expect((a + b) ** 2).toBe(a ** 2 + 2 * a * b + b ** 2);
    expect((a - b) ** 2).toBe(a ** 2 - 2 * a * b + b ** 2);
    expect(a ** 2 - b ** 2).toBe((a - b) * (a + b));
    expect(a ** 3 + b ** 3).toBe((a + b) * (a ** 2 - a * b + b ** 2));
    expect(a ** 3 - b ** 3).toBe((a - b) * (a ** 2 + a * b + b ** 2));
    expect((a + b + c) ** 2).toBe(a ** 2 + b ** 2 + c ** 2 + 2 * (a * b + b * c + c * a));
    expect((a + b) ** 3).toBe(a ** 3 + b ** 3 + 3 * a * b * (a + b));
    expect((a + b) ** 2 + (a - b) ** 2).toBe(2 * (a ** 2 + b ** 2));
    expect((a + b) ** 2 - (a - b) ** 2).toBe(4 * a * b);
  });

  it('has the quadratic shortcuts and formulas', () => {
    expect(forgeSlots('t5:shortcut-recip-plus')).toEqual(['k^2-2']);
    expect(forgeSlots('t5:shortcut-recip-minus')).toEqual(['k^2+2']);
    expect(forgeSlots('t5:quadratic-roots')).toEqual(['-\\frac{b}{a}', '\\frac{c}{a}']);
    expect(forgeSlots('t5:quadratic-formula')).toEqual(['\\frac{-b \\pm \\sqrt{b^2-4ac}}{2a}']);
  });

  it('has all ratio and financial formulas from the curriculum', () => {
    expect(forgeSlots('t6:proportion')).toEqual(['bc']);
    expect(forgeSlots('t6:merging')).toEqual(['ac:bc:bd']);
    expect(forgeSlots('t6:inverse')).toEqual(['A_1B_1 = A_2B_2']);
    expect(forgeSlots('t7:profit-pct')).toEqual(['\\frac{\\text{Profit}}{CP} \\times 100']);
    expect(forgeSlots('t7:discount-multiplier')).toEqual(['\\frac{100-D}{100}']);
    expect(forgeSlots('t7:si')).toEqual(['\\frac{PRT}{100}']);
    expect(forgeSlots('t7:ci-amount')).toEqual(['P\\left(1+\\frac{R}{100}\\right)^T']);
    expect(forgeSlots('t7:ci-half-yearly')).toEqual(['P\\left(1+\\frac{R}{200}\\right)^{2T}']);
    expect(forgeSlots('t7:ci-quarterly')).toEqual(['P\\left(1+\\frac{R}{400}\\right)^{4T}']);
    expect(forgeSlots('t7:ci-si-gap')).toEqual(['P\\left(\\frac{R}{100}\\right)^2']);
    expect(forgeSlots('t7:depreciation')).toEqual(['P\\left(1-\\frac{R}{100}\\right)^T']);
    expect(forgeSlots('t7:rule-72')).toEqual(['\\frac{72}{R}']);
  });

  it('covers set theory formulas and all four Venn operations with diagrams', () => {
    expect(forgeSlots('t8:subsets')).toEqual(['2^n']);
    expect(forgeSlots('t8:proper-subsets')).toEqual(['2^n-1']);
    expect(forgeSlots('t8:union-2')).toEqual(['n(A)+n(B)-n(A\\cap B)']);
    expect(forgeSlots('t8:union-3')).toEqual(['n(A\\cap B)+n(B\\cap C)+n(C\\cap A)']);
    for (const key of ['union', 'intersection', 'onlyA', 'onlyB']) {
      const s = card(`t8:venn-${key}`) as SlicerCard;
      expect(s.diagram).toEqual({ kind: 'venn2', highlight: key });
    }
  });
});

describe('Part 3 — Measurements, geometry, coordinates, statistics and probability', () => {
  it('covers all measurement conversions and speed factors', () => {
    const expectedConversions: Array<[string, number]> = [
      ['t9:len-cm-mm', 10], ['t9:len-m-cm', 100], ['t9:len-km-m', 1000], ['t9:len-ft-in', 12],
      ['t9:mass-g-mg', 1000], ['t9:mass-kg-g', 1000], ['t9:mass-quintal', 100], ['t9:mass-tonne', 1000],
      ['t9:cap-l-ml', 1000], ['t9:time-hr-s', 3600], ['t9:area-cm2', 100], ['t9:area-m2', 10000],
      ['t9:area-hectare', 10000], ['t9:vol-m3', 1000000], ['t9:vol-cm3-ml', 1], ['t9:vol-l', 1],
      ['t9:vol-m3-l', 1000], ['t9:speed-54', 15], ['t9:speed-10', 36],
    ];
    for (const [id, value] of expectedConversions) {
      expect((card(id) as BlitzPadCard).acceptNumbers[0]).toBe(value);
    }
    expect(forgeSlots('t9:speed-kmh')).toEqual(['\\frac{5}{18}']);
    expect(forgeSlots('t9:speed-ms')).toEqual(['\\frac{18}{5}']);
    for (const tag of ['conv-length', 'conv-mass', 'conv-capacity', 'conv-time', 'conv-area', 'conv-volume', 'conv-speed']) {
      expect(cardsWithTag(tag).length).toBeGreaterThan(0);
    }
  });

  it('validates every angle-classification card against its diagram', () => {
    const cards = ALL_CARDS.filter((c) => c.id.startsWith('t10:angle-'));
    expect(cards.length).toBe(8);
    const seen = new Set<string>();
    for (const c of cards) {
      const s = c as SlicerCard;
      expect(s.diagram?.kind).toBe('angle');
      const deg = (s.diagram as { kind: 'angle'; degrees: number }).degrees;
      const label = s.buckets[s.answerIndex]!;
      seen.add(label);
      if (deg < 90) expect(label).toBe('ACUTE');
      else if (deg === 90) expect(label).toBe('RIGHT');
      else if (deg < 180) expect(label).toBe('OBTUSE');
      else if (deg === 180) expect(label).toBe('STRAIGHT');
      else if (deg < 360) expect(label).toBe('REFLEX');
      else expect(label).toBe('FULL');
    }
    expect(seen).toEqual(new Set(['ACUTE', 'RIGHT', 'OBTUSE', 'STRAIGHT', 'REFLEX', 'FULL']));
  });

  it('marks C-shape co-interior angles as supplementary and X/Z/F as equal', () => {
    const expected: Record<string, number> = { X: 0, Z: 0, F: 0, C: 1 };
    for (const [shape, idx] of Object.entries(expected)) {
      const s = card(`t10:transversal-${shape}`) as SlicerCard;
      expect(s.diagram).toEqual({ kind: 'transversal', shape });
      expect(s.answerIndex).toBe(idx);
      expect(s.buckets[s.answerIndex]).toBe(idx === 0 ? 'EQUAL' : 'SUPPLEMENTARY');
    }
    expect(forgeSlots('t10:co-interior')).toEqual(['180^\\circ']);
  });

  it('has polygon, 2D and 3D formulas with the exact curriculum content', () => {
    expect(forgeSlots('t10:polygon-interior-sum')).toEqual(['(n-2)\\times 180^\\circ']);
    expect(forgeSlots('t10:polygon-exterior-sum')).toEqual(['360^\\circ']);
    expect(forgeSlots('t10:polygon-regular-interior')).toEqual(['\\frac{(n-2)\\times 180^\\circ}{n}']);
    expect(forgeSlots('t10:polygon-diagonals')).toEqual(['\\frac{n(n-3)}{2}']);
    expect(forgeSlots('t10:square-diagonal')).toEqual(['a\\sqrt{2}']);
    expect(forgeSlots('t10:heron')).toEqual(['\\sqrt{s(s-a)(s-b)(s-c)}']);
    expect(forgeSlots('t10:equilateral')).toEqual(['\\frac{\\sqrt{3}}{2}a', '\\frac{\\sqrt{3}}{4}a^2']);
    expect(forgeSlots('t10:rhombus')).toEqual(['4a', '\\frac{1}{2}d_1d_2']);
    expect(forgeSlots('t10:trapezium')).toEqual(['\\frac{1}{2}(a+b)h']);
    expect(forgeSlots('t10:circle')).toEqual(['2\\pi r', '\\pi r^2']);
    expect(forgeSlots('t10:sector')).toEqual(['\\frac{\\theta}{360}\\cdot 2\\pi r', '\\frac{\\theta}{360}\\cdot \\pi r^2']);
    expect(forgeSlots('t10:cube-v-tsa')).toEqual(['a^3', '6a^2']);
    expect(forgeSlots('t10:cube-lsa-diagonal')).toEqual(['4a^2', 'a\\sqrt{3}']);
    expect(forgeSlots('t10:cuboid-v-tsa')).toEqual(['lbh', '2(lb+bh+hl)']);
    expect(forgeSlots('t10:cuboid-lsa')).toEqual(['2h(l+b)']);
    expect(forgeSlots('t10:cylinder-v-tsa')).toEqual(['\\pi r^2h', '2\\pi r(r+h)']);
    expect(forgeSlots('t10:cylinder-csa')).toEqual(['2\\pi rh']);
    expect(forgeSlots('t10:cone-v-tsa')).toEqual(['\\frac{1}{3}\\pi r^2h', '\\pi r(l+r)']);
    expect(forgeSlots('t10:cone-slant')).toEqual(['\\sqrt{r^2+h^2}']);
    expect(forgeSlots('t10:cone-csa')).toEqual(['\\pi rl']);
    expect(forgeSlots('t10:sphere')).toEqual(['\\frac{4}{3}\\pi r^3', '4\\pi r^2']);
    expect(forgeSlots('t10:hemisphere')).toEqual(['\\frac{2}{3}\\pi r^3', '3\\pi r^2']);
    expect(forgeSlots('t10:euler')).toEqual(['2']);
  });

  it('matches each 3D SVG card to the volume formula of the pictured solid', () => {
    const expected: Record<string, number> = { cylinder: 0, cone: 1, sphere: 2, cube: 3 };
    for (const [solid, idx] of Object.entries(expected)) {
      const s = card(`t10:solid-svg-${solid}`) as SlicerCard;
      expect(s.diagram).toEqual({ kind: 'solid', solid });
      expect(s.answerIndex).toBe(idx);
    }
  });

  it('has coordinate geometry formulas and quadrant diagram cards', () => {
    expect(forgeSlots('t11:distance')).toEqual(['\\sqrt{(x_2-x_1)^2+(y_2-y_1)^2}']);
    expect(forgeSlots('t11:origin')).toEqual(['\\sqrt{x^2+y^2}']);
    expect(forgeSlots('t11:midpoint')).toEqual(['\\frac{x_1+x_2}{2}', '\\frac{y_1+y_2}{2}']);
    expect(forgeSlots('t11:slope')).toEqual(['\\frac{y_2-y_1}{x_2-x_1}']);
    expect(forgeSlots('t11:perpendicular')).toEqual(['-1']);
    for (let i = 1; i <= 4; i += 1) {
      const s = card(`t11:quadrant-${i}`) as SlicerCard;
      const d = s.diagram as { kind: 'quadrant'; x: number; y: number };
      const q = d.x > 0 && d.y > 0 ? 'I' : d.x < 0 && d.y > 0 ? 'II' : d.x < 0 && d.y < 0 ? 'III' : 'IV';
      expect(s.buckets[s.answerIndex]).toBe(q);
    }
  });

  it('has banking statistics formulas and probability formulas', () => {
    expect(forgeSlots('t12:mean')).toEqual(['\\frac{\\sum x}{n}']);
    expect(forgeSlots('t12:weighted-mean')).toEqual(['\\frac{\\sum(f \\times x)}{\\sum f}']);
    expect(forgeSlots('t12:range')).toEqual(['\\text{Max}-\\text{Min}']);
    expect(forgeSlots('t12:empirical')).toEqual(['3(\\text{Median})-2(\\text{Mean})']);
    expect(forgeSlots('t12:median-position')).toEqual(['\\frac{n+1}{2}']);
    expect(forgeSlots('t13:prob-formula')).toEqual(['\\frac{\\text{Favorable}}{\\text{Total}}']);
    expect(forgeSlots('t13:prob-complement')).toEqual(['1-P(E)']);
    expect(forgeSlots('t13:prob-coins')).toEqual(['2^n']);
    expect(forgeSlots('t13:prob-dice')).toEqual(['6^n']);
    expect(forgeSlots('t13:prob-or')).toEqual(['P(A)+P(B)']);
    expect(forgeSlots('t13:prob-and')).toEqual(['P(A)\\times P(B)']);
  });

  it('has SVG cards for dice, playing cards and the 52-card deck facts', () => {
    expect(ALL_CARDS.filter((c) => c.id.startsWith('t13:card-svg-'))).toHaveLength(4);
    expect(ALL_CARDS.filter((c) => c.id.startsWith('t13:deck-'))).toHaveLength(6);
    const k = card('t13:card-svg-K') as SlicerCard;
    expect(k.buckets[k.answerIndex]).toBe('FACE CARD');
    const ace = card('t13:card-svg-A') as SlicerCard;
    expect(ace.buckets[ace.answerIndex]).toBe('ACE');
    const acesFace = card('t13:deck-aces-face') as SlicerCard;
    expect(acesFace.buckets[acesFace.answerIndex]).toBe('NO');
    const sums = card('t13:app-4') as BlitzPadCard;
    expect(sums.acceptNumbers[0]).toBe(7);
  });
});

describe('Whole-curriculum coverage and structure', () => {
  it('covers all 13 topics across Parts 1–3, each with at least 5 cards', () => {
    const topicIds = TOPICS.filter((t) => t.id !== 'P0').map((t) => t.id);
    expect(topicIds).toEqual(['T1', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'T8', 'T9', 'T10', 'T11', 'T12', 'T13']);
    for (const t of TOPICS) {
      const count = cardsWithTag(`topic:${t.id}`).length;
      expect(count, `topic ${t.id} (${t.title})`).toBeGreaterThanOrEqual(5);
    }
  });

  it('exports a complete and up-to-date Rust catalog', () => {
    expect(CATALOG).toHaveLength(ALL_CARDS.length);
    expect(CATALOG).toHaveLength(663);
    const onDisk = readFileSync(resolve(process.cwd(), 'src-tauri/src/catalog.json'), 'utf8');
    expect(onDisk).toBe(buildCatalogJson());
    expect(JSON.parse(onDisk)).toEqual(CATALOG);
    expect(CATALOG.map((e) => e.id)).toEqual(ALL_CARDS.map((c) => c.id));
  });

  it('keeps every card structurally valid', () => {
    for (const c of ALL_CARDS) {
      const topic = TOPICS.find((t) => t.id === c.topicId);
      expect(topic, `unknown topic on ${c.id}`).toBeDefined();
      expect(topic!.part, `part mismatch on ${c.id}`).toBe(c.part);
      expect(c.id.length).toBeGreaterThan(2);
      expect(c.shortcut.trim().length).toBeGreaterThan(4);
      expect(c.refId.length).toBeGreaterThan(1);
      expect(c.tags).toContain(`topic:${c.topicId}`);
      expect(c.tags).toContain(`part:${c.part}`);

      if (c.game === 'blitz' && c.mode === 'pad') {
        expect(c.promptLatex.length).toBeGreaterThan(0);
        expect(c.acceptNumbers.length).toBeGreaterThan(0);
        expect(c.acceptNumbers.every((n) => Number.isFinite(n))).toBe(true);
        expect(c.answerText.length).toBeGreaterThan(0);
      } else if (c.game === 'blitz' && c.mode === 'choice') {
        expect(c.choices.length).toBeGreaterThanOrEqual(2);
        expect(c.choices.length).toBeLessThanOrEqual(4);
        expect(new Set(c.choices).size).toBe(c.choices.length);
        expect(c.answerIndex).toBeGreaterThanOrEqual(0);
        expect(c.answerIndex).toBeLessThan(c.choices.length);
        expect(c.answerLatex).toBe(c.choices[c.answerIndex]);
      } else if (c.game === 'forge') {
        expect(c.slots.length).toBeGreaterThanOrEqual(1);
        expect(c.slots.length).toBeLessThanOrEqual(2);
        expect(c.segments.length).toBe(c.slots.length + 1);
        expect(c.tiles.length).toBeGreaterThanOrEqual(4);
        expect(new Set(c.tiles).size).toBe(c.tiles.length);
        for (const slot of c.slots) expect(c.tiles).toContain(slot);
      } else if (c.game === 'slicer') {
        const labels = c.bucketsLatex ?? c.buckets;
        expect(labels.length).toBeGreaterThanOrEqual(2);
        expect(labels.length).toBeLessThanOrEqual(4);
        if (c.bucketsLatex) {
          expect(c.buckets.length === 0 || c.buckets.length === c.bucketsLatex.length).toBe(true);
        }
        expect(new Set(labels).size).toBe(labels.length);
        expect(c.answerIndex).toBeGreaterThanOrEqual(0);
        expect(c.answerIndex).toBeLessThan(labels.length);
        expect(c.shortcut.length).toBeGreaterThan(4);
      }
    }
  });

  it('keeps the reference drawer complete for every topic', () => {
    const refTopics = new Set(REFERENCE_SECTIONS.map((s) => s.topicId));
    for (const t of TOPICS) expect(refTopics.has(t.id), `reference missing ${t.id}`).toBe(true);
    expect(REFERENCE_SECTIONS.flatMap((s) => s.entries).length).toBeGreaterThanOrEqual(161);
  });
});

describe('Quick Paper Reference book — chapters and rich entries', () => {
  it('ships the eleven chapter tabs in the requested order with entry counts', () => {
    expect(REFERENCE_CHAPTERS.map((c) => c.id)).toEqual([
      'all',
      'tables',
      'number-systems',
      'fractions',
      'roots',
      'exponents',
      'algebra',
      'ratio',
      'finance',
      'geometry',
      'stats',
    ]);
    expect(REFERENCE_CHAPTERS.map((c) => c.title)).toEqual([
      'All / Search',
      'Tables 1–20',
      'Number Systems',
      'Fractions & %',
      'Squares, Cubes & Roots',
      'Exponents & Powers',
      'Algebra & Identities',
      'Ratios & Proportions',
      'Profit/Loss & SI/CI',
      'Geometry & 3D Solids',
      'Statistics & Set Theory',
    ]);
    const total = countChapterEntries('all');
    expect(total).toBeGreaterThanOrEqual(161);
    expect(countChapterEntries('tables')).toBe(20);
    expect(countChapterEntries('number-systems')).toBe(23);
    expect(countChapterEntries('fractions')).toBe(13);
    expect(countChapterEntries('roots')).toBe(11);
    expect(countChapterEntries('exponents')).toBe(9);
    expect(countChapterEntries('algebra')).toBe(15);
    expect(countChapterEntries('ratio')).toBe(6);
    expect(countChapterEntries('finance')).toBe(11);
    expect(countChapterEntries('geometry')).toBe(36);
    expect(countChapterEntries('stats')).toBe(17);
    const chapterSum = REFERENCE_CHAPTERS.filter((c) => c.id !== 'all').reduce((acc, c) => acc + countChapterEntries(c.id), 0);
    expect(chapterSum).toBe(total);
    for (const c of REFERENCE_CHAPTERS) {
      expect(chapterEntries(c.id).every((s) => s.entries.length > 0), `empty section in ${c.id}`).toBe(true);
    }
  });

  it('every entry has a formula/rule, plain-English explanation, worked example and memory hook', () => {
    const problems: string[] = [];
    let entries = 0;
    for (const chapter of REFERENCE_CHAPTERS) {
      for (const section of chapterEntries(chapter.id)) {
        if (chapter.id !== 'all') {
          expect(REFERENCE_SECTIONS.some((s) => s.id === section.id), `unknown section ${section.id}`).toBe(true);
        }
        for (const entry of section.entries) {
          if (chapter.id === 'all') entries += 1;
          const label = `${section.id} / ${entry.title}`;
          const hasRule = Boolean(entry.latex || (entry.formulas && entry.formulas.length > 0) || (entry.cells && entry.cells.length > 0) || (entry.lines && entry.lines.length > 0));
          if (!hasRule) problems.push(`${label}: missing formula/rule/table`);
          if (entry.explanation.trim().split(/[.!?]\s/).length < 2) problems.push(`${label}: explanation too thin`);
          if (entry.explanation.trim().length < 60) problems.push(`${label}: explanation too short`);
          if (entry.example.length < 2) problems.push(`${label}: worked example needs steps`);
          if (entry.example.some((s) => s.trim().length < 8)) problems.push(`${label}: empty example step`);
          if (entry.shortcut.trim().length < 10) problems.push(`${label}: shortcut too short`);
        }
      }
    }
    expect(problems).toEqual([]);
    expect(entries).toBeGreaterThanOrEqual(161);
  });
});
