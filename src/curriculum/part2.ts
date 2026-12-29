import { choice, forge, pad, slicer } from './helpers';
import type { Card } from './types';

/** PART 2 — Algebra, Ratios, Financial Math & Set Theory (Topics 5-8). */

function buildAlgebraCards(): Card[] {
  const cards: Card[] = [];

  // The 9 core algebraic identities.
  cards.push(
    forge({
      id: 't5:identity-1',
      part: 2,
      topicId: 'T5',
      refId: 't5-identities',
      segments: ['(a+b)^2 = ', ''],
      slots: ['a^2+2ab+b^2'],
      tiles: ['a^2+2ab+b^2', 'a^2-2ab+b^2', 'a^2+b^2', 'a^2+ab+b^2'],
      shortcut: 'Square of a sum: square both terms, then add 2ab. 103² = 10000 + 600 + 9 = 10609.',
      tags: ['identities', 'identity-1'],
    }),
    forge({
      id: 't5:identity-2',
      part: 2,
      topicId: 'T5',
      refId: 't5-identities',
      segments: ['(a-b)^2 = ', ''],
      slots: ['a^2-2ab+b^2'],
      tiles: ['a^2-2ab+b^2', 'a^2+2ab+b^2', 'a^2-b^2', 'a^2-2ab-b^2'],
      shortcut: 'Square of a difference: the middle term is −2ab. 98² = 10000 − 400 + 4 = 9604.',
      tags: ['identities', 'identity-2'],
    }),
    forge({
      id: 't5:identity-3',
      part: 2,
      topicId: 'T5',
      refId: 't5-identities',
      segments: ['a^2-b^2 = ', ''],
      slots: ['(a-b)(a+b)'],
      tiles: ['(a-b)(a+b)', '(a-b)^2', '(a+b)^2', '(a-b)(a^2+ab+b^2)'],
      shortcut: 'Difference of squares: one factor with −, one with +. 54² − 46² = 8 × 100 = 800.',
      tags: ['identities', 'identity-3'],
    }),
    forge({
      id: 't5:identity-4',
      part: 2,
      topicId: 'T5',
      refId: 't5-identities',
      segments: ['(x+a)(x+b) = x^2 + ', 'x + ', ''],
      slots: ['(a+b)', 'ab'],
      tiles: ['(a+b)', 'ab', '2ab', '(a-b)', 'a^2b'],
      shortcut: 'Common first term x: the x-coefficient is a + b, the constant is ab. (x+3)(x+5) = x² + 8x + 15.',
      tags: ['identities', 'identity-4'],
    }),
    forge({
      id: 't5:identity-5',
      part: 2,
      topicId: 'T5',
      refId: 't5-identities',
      segments: ['(a+b)^3 = a^3 + b^3 + ', ' \\cdot ', ''],
      slots: ['3ab', '(a+b)'],
      tiles: ['3ab', '(a+b)', '3(a+b)', 'ab', '-3ab', '(a-b)'],
      shortcut: 'Cube of a sum: a³ + b³ + 3ab(a + b).',
      tags: ['identities', 'identity-5'],
    }),
    forge({
      id: 't5:identity-6',
      part: 2,
      topicId: 'T5',
      refId: 't5-identities',
      segments: ['(a-b)^3 = ', ''],
      slots: ['a^3-b^3-3ab(a-b)'],
      tiles: ['a^3-b^3-3ab(a-b)', 'a^3-b^3+3ab(a-b)', 'a^3-b^3-3ab(a+b)', 'a^3-b^3'],
      shortcut: 'Cube of a difference: every sign is minus: a³ − b³ − 3ab(a − b).',
      tags: ['identities', 'identity-6'],
    }),
    forge({
      id: 't5:identity-7',
      part: 2,
      topicId: 'T5',
      refId: 't5-identities',
      segments: ['a^3+b^3 = (a+b)(', ')'],
      slots: ['a^2-ab+b^2'],
      tiles: ['a^2-ab+b^2', 'a^2+ab+b^2', 'a^2-2ab+b^2', 'a^2+b^2'],
      shortcut: 'Sum of cubes: the second bracket carries a MINUS on ab.',
      tags: ['identities', 'identity-7'],
    }),
    forge({
      id: 't5:identity-8',
      part: 2,
      topicId: 'T5',
      refId: 't5-identities',
      segments: ['a^3-b^3 = (a-b)(', ')'],
      slots: ['a^2+ab+b^2'],
      tiles: ['a^2+ab+b^2', 'a^2-ab+b^2', 'a^2+b^2', 'a^2-2ab+b^2'],
      shortcut: 'Difference of cubes: the second bracket carries a PLUS on ab.',
      tags: ['identities', 'identity-8'],
    }),
    forge({
      id: 't5:identity-9',
      part: 2,
      topicId: 'T5',
      refId: 't5-identities',
      segments: ['(a+b+c)^2 = a^2+b^2+c^2 + ', ''],
      slots: ['2(ab+bc+ca)'],
      tiles: ['2(ab+bc+ca)', 'ab+bc+ca', '2abc', '-2(ab+bc+ca)'],
      shortcut: 'Three-term square: square each term, then add 2 times each pair product.',
      tags: ['identities', 'identity-9'],
    }),
  );

  cards.push(
    forge({
      id: 't5:shortcut-squares-plus',
      part: 2,
      topicId: 'T5',
      refId: 't5-shortcuts',
      segments: ['(a+b)^2 + (a-b)^2 = ', ''],
      slots: ['2(a^2+b^2)'],
      tiles: ['2(a^2+b^2)', '4ab', '2ab', '4(a^2+b^2)'],
      shortcut: 'Adding the two square formulas cancels 2ab and leaves 2(a² + b²).',
      tags: ['identities', 'shortcuts'],
    }),
    forge({
      id: 't5:shortcut-squares-minus',
      part: 2,
      topicId: 'T5',
      refId: 't5-shortcuts',
      segments: ['(a+b)^2 - (a-b)^2 = ', ''],
      slots: ['4ab'],
      tiles: ['4ab', '2ab', '2(a^2+b^2)', '4(a^2-b^2)'],
      shortcut: 'Subtracting the square formulas cancels a² and b² and leaves 4ab.',
      tags: ['identities', 'shortcuts'],
    }),
    forge({
      id: 't5:shortcut-recip-plus',
      part: 2,
      topicId: 'T5',
      refId: 't5-shortcuts',
      segments: ['x+\\frac{1}{x}=k \\Rightarrow x^2+\\frac{1}{x^2} = ', ''],
      slots: ['k^2-2'],
      tiles: ['k^2-2', 'k^2+2', 'k^2', 'k^2-4'],
      shortcut: 'Square k: (x + 1/x)² = x² + 2 + 1/x², so subtract 2.',
      tags: ['identities', 'shortcuts', 'reciprocals'],
    }),
    forge({
      id: 't5:shortcut-recip-minus',
      part: 2,
      topicId: 'T5',
      refId: 't5-shortcuts',
      segments: ['x-\\frac{1}{x}=k \\Rightarrow x^2+\\frac{1}{x^2} = ', ''],
      slots: ['k^2+2'],
      tiles: ['k^2+2', 'k^2-2', 'k^2', 'k^2+4'],
      shortcut: 'Square k: (x − 1/x)² = x² − 2 + 1/x², so add 2.',
      tags: ['identities', 'shortcuts', 'reciprocals'],
    }),
    forge({
      id: 't5:quadratic-roots',
      part: 2,
      topicId: 'T5',
      refId: 't5-shortcuts',
      segments: ['\\alpha+\\beta = ', ',\\qquad \\alpha\\beta = ', ''],
      slots: ['-\\frac{b}{a}', '\\frac{c}{a}'],
      tiles: ['-\\frac{b}{a}', '\\frac{c}{a}', '\\frac{b}{a}', '-\\frac{c}{a}', '\\frac{a}{c}'],
      shortcut: 'For ax² + bx + c = 0: sum of roots = −b/a, product of roots = c/a.',
      tags: ['identities', 'shortcuts', 'quadratics'],
    }),
    forge({
      id: 't5:quadratic-formula',
      part: 2,
      topicId: 'T5',
      refId: 't5-shortcuts',
      segments: ['x = ', ''],
      slots: ['\\frac{-b \\pm \\sqrt{b^2-4ac}}{2a}'],
      tiles: ['\\frac{-b \\pm \\sqrt{b^2-4ac}}{2a}', '\\frac{-b \\pm \\sqrt{b^2+4ac}}{2a}', '\\frac{b \\pm \\sqrt{b^2-4ac}}{2a}', '\\frac{-b \\pm \\sqrt{b^2-4ac}}{a}'],
      shortcut: 'Quadratic formula: x = (−b ± √(b² − 4ac)) / (2a).',
      tags: ['identities', 'shortcuts', 'quadratics'],
    }),
  );

  cards.push(
    pad({ id: 't5:app-1', part: 2, topicId: 'T5', refId: 't5-identities', prompt: '103^2 = ?', answer: 10609, shortcut: '(100 + 3)² = 10000 + 600 + 9 = 10609.', tags: ['identity-1'] }),
    pad({ id: 't5:app-2', part: 2, topicId: 'T5', refId: 't5-identities', prompt: '98^2 = ?', answer: 9604, shortcut: '(100 − 2)² = 10000 − 400 + 4 = 9604.', tags: ['identity-2'] }),
    pad({ id: 't5:app-3', part: 2, topicId: 'T5', refId: 't5-identities', prompt: '54^2 - 46^2 = ?', answer: 800, shortcut: '(54 − 46)(54 + 46) = 8 × 100 = 800.', tags: ['identity-3'] }),
    pad({ id: 't5:app-4', part: 2, topicId: 'T5', refId: 't5-shortcuts', prompt: 'x + \\frac{1}{x} = 5 \\Rightarrow x^2 + \\frac{1}{x^2} = ?', answer: 23, shortcut: 'k² − 2 = 25 − 2 = 23.', tags: ['shortcuts', 'reciprocals'] }),
    pad({ id: 't5:app-5', part: 2, topicId: 'T5', refId: 't5-identities', prompt: '(x+3)(x+5) = x^2 + ?x + 15', answer: 8, shortcut: 'Coefficient of x is a + b = 3 + 5 = 8.', tags: ['identity-4'] }),
    pad({ id: 't5:app-6', part: 2, topicId: 'T5', refId: 't5-shortcuts', prompt: 'x^2 - 5x + 6 = 0 \\Rightarrow \\alpha\\beta = ?', answer: 6, shortcut: 'Product of roots = c/a = 6/1 = 6.', tags: ['quadratics'] }),
    pad({ id: 't5:app-7', part: 2, topicId: 'T5', refId: 't5-shortcuts', prompt: 'x^2 - 5x + 6 = 0 \\Rightarrow \\alpha + \\beta = ?', answer: 5, shortcut: 'Sum of roots = −b/a = −(−5)/1 = 5.', tags: ['quadratics'] }),
  );

  return cards;
}

function buildRatioCards(): Card[] {
  const cards: Card[] = [];
  cards.push(
    forge({
      id: 't6:split',
      part: 2,
      topicId: 'T6',
      refId: 't6-ratio',
      segments: ['\\text{Split } T \\text{ in } a:b: \\quad \\text{first share} = ', ''],
      slots: ['\\frac{a}{a+b}T'],
      tiles: ['\\frac{a}{a+b}T', '\\frac{a}{b}T', '\\frac{b}{a+b}T', '\\frac{a+b}{a}T'],
      shortcut: 'First share = a parts out of (a + b) total parts.',
      tags: ['ratios'],
    }),
    forge({
      id: 't6:proportion',
      part: 2,
      topicId: 'T6',
      refId: 't6-ratio',
      segments: ['a:b :: c:d \\Rightarrow ad = ', ''],
      slots: ['bc'],
      tiles: ['bc', 'ac', 'bd', 'cd'],
      shortcut: 'Cross-multiply: product of extremes (ad) = product of means (bc).',
      tags: ['ratios', 'proportions'],
    }),
    forge({
      id: 't6:mean-proportional',
      part: 2,
      topicId: 'T6',
      refId: 't6-ratio',
      segments: ['\\text{Mean proportional of } a \\text{ and } b: \\quad x = ', ''],
      slots: ['\\sqrt{ab}'],
      tiles: ['\\sqrt{ab}', '\\frac{a+b}{2}', '\\sqrt{a+b}', 'ab'],
      shortcut: 'Mean proportional: x² = ab, so x = √(ab).',
      tags: ['ratios', 'proportions'],
    }),
    forge({
      id: 't6:merging',
      part: 2,
      topicId: 'T6',
      refId: 't6-ratio',
      segments: ['A:B=a:b, \\quad B:C=c:d \\Rightarrow A:B:C = ', ''],
      slots: ['ac:bc:bd'],
      tiles: ['ac:bc:bd', 'ac:bd:cd', 'ab:bc:cd', 'ac:bc:cd'],
      shortcut: 'Make B match: multiply A:B by c and B:C by b → (ac):(bc):(bd).',
      tags: ['ratios'],
    }),
    forge({
      id: 't6:direct',
      part: 2,
      topicId: 'T6',
      refId: 't6-ratio',
      segments: ['A \\propto B \\Rightarrow \\frac{A_1}{B_1} = ', ''],
      slots: ['\\frac{A_2}{B_2}'],
      tiles: ['\\frac{A_2}{B_2}', '\\frac{B_2}{A_2}', 'A_2B_2', '\\frac{A_1}{B_1}'],
      shortcut: 'Direct variation: quantities move in the same direction, so their ratios match.',
      tags: ['ratios', 'variation'],
    }),
    forge({
      id: 't6:inverse',
      part: 2,
      topicId: 'T6',
      refId: 't6-ratio',
      segments: ['A \\propto \\frac{1}{B} \\Rightarrow ', ''],
      slots: ['A_1B_1 = A_2B_2'],
      tiles: ['A_1B_1 = A_2B_2', '\\frac{A_1}{B_1} = \\frac{A_2}{B_2}', 'A_1+B_1 = A_2+B_2', 'A_1A_2 = B_1B_2'],
      shortcut: 'Inverse variation: the products stay constant.',
      tags: ['ratios', 'variation'],
    }),
  );

  cards.push(
    pad({ id: 't6:app-1', part: 2, topicId: 'T6', refId: 't6-ratio', prompt: '\\text{Split } 600 \\text{ in } 2:3. \\text{ Smaller share?}', answer: 240, shortcut: '2/(2+3) × 600 = 2/5 × 600 = 240.', tags: ['ratios'] }),
    pad({ id: 't6:app-2', part: 2, topicId: 'T6', refId: 't6-ratio', prompt: '\\text{Mean proportional of } 4 \\text{ and } 9 = ?', answer: 6, shortcut: '√(4 × 9) = √36 = 6.', tags: ['proportions'] }),
    choice({ id: 't6:app-3', part: 2, topicId: 'T6', refId: 't6-ratio', prompt: 'A:B = 2:3 \\text{ and } B:C = 4:5. \\text{ Find } A:B:C.', choices: ['8:12:15', '2:3:5', '8:12:20', '6:7:5'], answerIndex: 0, shortcut: 'A:B = (2×4):(3×4) = 8:12 and B:C = 12:(3×5) = 12:15.', tags: ['ratios'] }),
    pad({ id: 't6:app-4', part: 2, topicId: 'T6', refId: 't6-ratio', prompt: 'x:3 :: 4:6 \\Rightarrow x = ?', answer: 2, shortcut: 'Cross-multiply: 6x = 12 → x = 2.', tags: ['proportions'] }),
    pad({ id: 't6:app-5', part: 2, topicId: 'T6', refId: 't6-ratio', prompt: '5 \\text{ workers make } 20 \\text{ toys. } 8 \\text{ workers make ?}', answer: 32, shortcut: 'Direct: 20/5 = 4 toys per worker → 8 × 4 = 32.', tags: ['variation'] }),
  );

  return cards;
}

function buildFinancialCards(): Card[] {
  const cards: Card[] = [];
  cards.push(
    forge({
      id: 't7:profit-pct',
      part: 2,
      topicId: 'T7',
      refId: 't7-profit',
      segments: ['\\text{Profit}\\% = ', ''],
      slots: ['\\frac{\\text{Profit}}{CP} \\times 100'],
      tiles: ['\\frac{\\text{Profit}}{CP} \\times 100', '\\frac{\\text{Profit}}{SP} \\times 100', '\\frac{SP}{CP} \\times 100', '\\frac{\\text{Profit}}{CP} \\times 10'],
      shortcut: 'Profit % is always calculated on the cost price (CP).',
      tags: ['financial', 'profit-loss'],
    }),
    forge({
      id: 't7:loss-pct',
      part: 2,
      topicId: 'T7',
      refId: 't7-profit',
      segments: ['\\text{Loss}\\% = ', ''],
      slots: ['\\frac{\\text{Loss}}{CP} \\times 100'],
      tiles: ['\\frac{\\text{Loss}}{CP} \\times 100', '\\frac{\\text{Loss}}{SP} \\times 100', '\\frac{CP}{SP} \\times 100', '\\frac{\\text{Loss}}{CP} \\times 10'],
      shortcut: 'Loss % is always calculated on the cost price (CP).',
      tags: ['financial', 'profit-loss'],
    }),
    forge({
      id: 't7:profit-multiplier',
      part: 2,
      topicId: 'T7',
      refId: 't7-profit',
      segments: ['\\text{Profit of } P\\%: \\quad SP = CP \\times ', ''],
      slots: ['\\frac{100+P}{100}'],
      tiles: ['\\frac{100+P}{100}', '\\frac{100-P}{100}', '\\frac{P}{100}', '\\frac{100}{100+P}'],
      shortcut: 'Profit adds to 100%: SP = CP × (100 + P)/100.',
      tags: ['financial', 'profit-loss'],
    }),
    forge({
      id: 't7:discount-multiplier',
      part: 2,
      topicId: 'T7',
      refId: 't7-profit',
      segments: ['\\text{Discount of } D\\%: \\quad SP = MP \\times ', ''],
      slots: ['\\frac{100-D}{100}'],
      tiles: ['\\frac{100-D}{100}', '\\frac{100+D}{100}', '\\frac{D}{100}', '\\frac{100}{100-D}'],
      shortcut: 'Discount is calculated on the marked price (MP): SP = MP × (100 − D)/100.',
      tags: ['financial', 'profit-loss', 'discount'],
    }),
    forge({
      id: 't7:si',
      part: 2,
      topicId: 'T7',
      refId: 't7-si-ci',
      segments: ['SI = ', ''],
      slots: ['\\frac{PRT}{100}'],
      tiles: ['\\frac{PRT}{100}', 'P\\left(1+\\frac{R}{100}\\right)^T', '\\frac{PR}{100T}', '\\frac{P+R+T}{100}'],
      shortcut: 'Simple interest: P × R × T ÷ 100 (T in years).',
      tags: ['financial', 'simple-interest'],
    }),
    forge({
      id: 't7:si-amount',
      part: 2,
      topicId: 'T7',
      refId: 't7-si-ci',
      segments: ['\\text{SI amount } A = ', ''],
      slots: ['P\\left(1+\\frac{RT}{100}\\right)'],
      tiles: ['P\\left(1+\\frac{RT}{100}\\right)', 'P\\left(1+\\frac{R}{100}\\right)^T', 'P\\left(1-\\frac{RT}{100}\\right)', 'P+\\frac{RT}{100}'],
      shortcut: 'Simple interest adds the same interest every year: A = P(1 + RT/100).',
      tags: ['financial', 'simple-interest'],
    }),
    forge({
      id: 't7:ci-amount',
      part: 2,
      topicId: 'T7',
      refId: 't7-si-ci',
      segments: ['\\text{CI amount } A = ', ''],
      slots: ['P\\left(1+\\frac{R}{100}\\right)^T'],
      tiles: ['P\\left(1+\\frac{R}{100}\\right)^T', 'P\\left(1+\\frac{RT}{100}\\right)', 'P\\left(1+\\frac{R}{200}\\right)^{2T}', 'P\\left(1-\\frac{R}{100}\\right)^T'],
      shortcut: 'Compound interest grows on the new total each year: A = P(1 + R/100)^T.',
      tags: ['financial', 'compound-interest'],
    }),
    forge({
      id: 't7:ci-half-yearly',
      part: 2,
      topicId: 'T7',
      refId: 't7-si-ci',
      segments: ['\\text{Half-yearly CI: } A = ', ''],
      slots: ['P\\left(1+\\frac{R}{200}\\right)^{2T}'],
      tiles: ['P\\left(1+\\frac{R}{200}\\right)^{2T}', 'P\\left(1+\\frac{R}{100}\\right)^{T/2}', 'P\\left(1+\\frac{R}{400}\\right)^{4T}', 'P\\left(1+\\frac{R}{200}\\right)^{T}'],
      shortcut: 'Half-yearly: halve the rate (R/2) and double the time (2T).',
      tags: ['financial', 'compound-interest'],
    }),
    forge({
      id: 't7:ci-quarterly',
      part: 2,
      topicId: 'T7',
      refId: 't7-si-ci',
      segments: ['\\text{Quarterly CI: } A = ', ''],
      slots: ['P\\left(1+\\frac{R}{400}\\right)^{4T}'],
      tiles: ['P\\left(1+\\frac{R}{400}\\right)^{4T}', 'P\\left(1+\\frac{R}{100}\\right)^{4T}', 'P\\left(1+\\frac{R}{200}\\right)^{2T}', 'P\\left(1+\\frac{R}{4}\\right)^{T}'],
      shortcut: 'Quarterly: quarter the rate (R/4) and quadruple the time (4T).',
      tags: ['financial', 'compound-interest'],
    }),
    forge({
      id: 't7:ci-si-gap',
      part: 2,
      topicId: 'T7',
      refId: 't7-si-ci',
      segments: ['\\text{2-year gap: } CI - SI = ', ''],
      slots: ['P\\left(\\frac{R}{100}\\right)^2'],
      tiles: ['P\\left(\\frac{R}{100}\\right)^2', 'P\\frac{R}{100}', 'P\\left(\\frac{R}{200}\\right)^2', '2P\\frac{R}{100}'],
      shortcut: 'For 2 years only: CI − SI = P(R/100)².',
      tags: ['financial', 'compound-interest', 'simple-interest'],
    }),
    forge({
      id: 't7:depreciation',
      part: 2,
      topicId: 'T7',
      refId: 't7-si-ci',
      segments: ['\\text{Depreciation: } A = ', ''],
      slots: ['P\\left(1-\\frac{R}{100}\\right)^T'],
      tiles: ['P\\left(1-\\frac{R}{100}\\right)^T', 'P\\left(1+\\frac{R}{100}\\right)^T', 'P\\left(1-\\frac{RT}{100}\\right)', 'P\\left(1-\\frac{R}{200}\\right)^{2T}'],
      shortcut: 'Depreciation subtracts: use (1 − R/100)^T.',
      tags: ['financial', 'depreciation'],
    }),
    forge({
      id: 't7:rule-72',
      part: 2,
      topicId: 'T7',
      refId: 't7-si-ci',
      segments: ['\\text{Rule of 72: years to double} \\approx ', ''],
      slots: ['\\frac{72}{R}'],
      tiles: ['\\frac{72}{R}', '\\frac{R}{72}', '72R', '\\frac{100}{R}'],
      shortcut: 'Rule of 72: divide 72 by the annual growth rate.',
      tags: ['financial', 'rule-of-72'],
    }),
  );

  cards.push(
    pad({ id: 't7:app-1', part: 2, topicId: 'T7', refId: 't7-profit', prompt: 'CP = 500, \\quad SP = 600. \\quad \\text{Profit}\\% = ?', answer: 20, unit: '%', shortcut: 'Profit = 100, so 100/500 × 100 = 20%.', tags: ['profit-loss'] }),
    pad({ id: 't7:app-2', part: 2, topicId: 'T7', refId: 't7-profit', prompt: 'MP = 800, \\quad \\text{discount} = 25\\%. \\quad SP = ?', answer: 600, shortcut: 'SP = 800 × (100 − 25)/100 = 800 × 0.75 = 600.', tags: ['profit-loss', 'discount'] }),
    pad({ id: 't7:app-3', part: 2, topicId: 'T7', refId: 't7-si-ci', prompt: 'SI \\text{ on } 1000 \\text{ at } 5\\% \\text{ for 2 years} = ?', answer: 100, shortcut: 'PRT/100 = 1000 × 5 × 2 / 100 = 100.', tags: ['simple-interest'] }),
    pad({ id: 't7:app-4', part: 2, topicId: 'T7', refId: 't7-si-ci', prompt: 'CI \\text{ on } 1000 \\text{ at } 10\\% \\text{ for 2 years} = ?', answer: 210, shortcut: 'A = 1000 × 1.1² = 1210, so CI = 1210 − 1000 = 210.', tags: ['compound-interest'] }),
    pad({ id: 't7:app-5', part: 2, topicId: 'T7', refId: 't7-si-ci', prompt: '\\text{Rule of 72: at } 8\\% \\text{ per year, years to double} \\approx ?', answer: 9, shortcut: '72 ÷ 8 = 9 years.', tags: ['rule-of-72'] }),
    pad({ id: 't7:app-6', part: 2, topicId: 'T7', refId: 't7-si-ci', prompt: 'CI - SI \\text{ on } 10000 \\text{ at } 10\\% \\text{ for 2 years} = ?', answer: 100, shortcut: 'P(R/100)² = 10000 × (0.1)² = 100.', tags: ['compound-interest', 'simple-interest'] }),
    pad({ id: 't7:app-7', part: 2, topicId: 'T7', refId: 't7-si-ci', prompt: '\\text{A } 1000 \\text{ item depreciates } 10\\% \\text{ per year. Value after 1 year?}', answer: 900, shortcut: '1000 × (1 − 10/100) = 900.', tags: ['depreciation'] }),
  );

  return cards;
}

function buildSetCards(): Card[] {
  const cards: Card[] = [];
  cards.push(
    forge({
      id: 't8:subsets',
      part: 2,
      topicId: 'T8',
      refId: 't8-sets',
      segments: ['\\text{Total subsets of } n \\text{ elements} = ', ''],
      slots: ['2^n'],
      tiles: ['2^n', '2n', 'n^2', '2^n-1'],
      shortcut: 'Each element is either in or out (2 choices), so total subsets = 2^n.',
      tags: ['sets'],
    }),
    forge({
      id: 't8:proper-subsets',
      part: 2,
      topicId: 'T8',
      refId: 't8-sets',
      segments: ['\\text{Proper subsets} = ', ''],
      slots: ['2^n-1'],
      tiles: ['2^n-1', '2^n', '2^{n-1}', '2n-1'],
      shortcut: 'All subsets except the full set itself: 2^n − 1.',
      tags: ['sets'],
    }),
    forge({
      id: 't8:union-2',
      part: 2,
      topicId: 'T8',
      refId: 't8-sets',
      segments: ['n(A \\cup B) = ', ''],
      slots: ['n(A)+n(B)-n(A\\cap B)'],
      tiles: ['n(A)+n(B)-n(A\\cap B)', 'n(A)+n(B)+n(A\\cap B)', 'n(A)-n(B)+n(A\\cap B)', 'n(A)+n(B)'],
      shortcut: 'Add both circles, then subtract the overlap once.',
      tags: ['sets', 'venn-formula'],
    }),
    forge({
      id: 't8:union-3',
      part: 2,
      topicId: 'T8',
      refId: 't8-sets',
      segments: ['n(A\\cup B\\cup C) = n(A)+n(B)+n(C) - ', ' + n(A\\cap B\\cap C)'],
      slots: ['n(A\\cap B)+n(B\\cap C)+n(C\\cap A)'],
      tiles: ['n(A\\cap B)+n(B\\cap C)+n(C\\cap A)', 'n(A\\cap B)+n(B\\cap C)', 'n(A\\cup B)+n(B\\cup C)+n(C\\cup A)', 'n(A\\cap B\\cap C)'],
      shortcut: 'For 3 sets: subtract each pairwise overlap, then add back the centre once.',
      tags: ['sets', 'venn-formula'],
    }),
  );

  const vennCards: Array<{ key: string; highlight: 'union' | 'intersection' | 'onlyA' | 'onlyB'; answerIndex: number; answerLatex: string; shortcut: string }> = [
    { key: 'union', highlight: 'union', answerIndex: 0, answerLatex: 'A \\cup B', shortcut: 'Union (A ∪ B): everything in either circle — OR.' },
    { key: 'intersection', highlight: 'intersection', answerIndex: 1, answerLatex: 'A \\cap B', shortcut: 'Intersection (A ∩ B): only the overlapping middle — AND.' },
    { key: 'onlyA', highlight: 'onlyA', answerIndex: 2, answerLatex: 'A - B', shortcut: 'A − B (only A): circle A without the overlap.' },
    { key: 'onlyB', highlight: 'onlyB', answerIndex: 3, answerLatex: 'B - A', shortcut: 'B − A (only B): circle B without the overlap.' },
  ];
  for (const v of vennCards) {
    cards.push(
      slicer({
        id: `t8:venn-${v.key}`,
        part: 2,
        topicId: 'T8',
        refId: 't8-sets',
        promptText: 'Which region is shaded?',
        diagram: { kind: 'venn2', highlight: v.highlight },
        buckets: ['A ∪ B', 'A ∩ B', 'A − B', 'B − A'],
        answerIndex: v.answerIndex,
        answerLatex: v.answerLatex,
        shortcut: v.shortcut,
        tags: ['sets', 'venn-diagram', `venn-${v.key}`],
      }),
    );
  }

  const symbols: Array<{ key: string; prompt: string; answerIndex: number; answerLatex: string; shortcut: string }> = [
    { key: 'union', prompt: 'A ∪ B means…', answerIndex: 0, answerLatex: '\\text{OR (at least one)}', shortcut: 'Union (∪) = OR = at least one of the sets.' },
    { key: 'intersection', prompt: 'A ∩ B means…', answerIndex: 1, answerLatex: '\\text{AND (both)}', shortcut: 'Intersection (∩) = AND = only the overlap.' },
    { key: 'difference', prompt: 'A − B means…', answerIndex: 2, answerLatex: '\\text{Only A}', shortcut: 'Difference A − B = only A = n(A) − n(A ∩ B).' },
    { key: 'complement', prompt: 'A′ (or Aᶜ) means…', answerIndex: 3, answerLatex: '\\text{Not A}', shortcut: 'Complement A′ = not A = n(U) − n(A).' },
  ];
  for (const s of symbols) {
    cards.push(
      slicer({
        id: `t8:symbol-${s.key}`,
        part: 2,
        topicId: 'T8',
        refId: 't8-sets',
        promptText: s.prompt,
        buckets: ['OR — at least one', 'AND — both', 'Only A', 'Not A'],
        answerIndex: s.answerIndex,
        answerLatex: s.answerLatex,
        shortcut: s.shortcut,
        tags: ['sets', `set-symbol-${s.key}`],
      }),
    );
  }

  cards.push(
    pad({ id: 't8:app-1', part: 2, topicId: 'T8', refId: 't8-sets', prompt: '\\text{A set has 4 elements. Total subsets} = ?', answer: 16, shortcut: '2⁴ = 16.', tags: ['sets'] }),
    pad({ id: 't8:app-2', part: 2, topicId: 'T8', refId: 't8-sets', prompt: '\\text{A set has 4 elements. Proper subsets} = ?', answer: 15, shortcut: '2⁴ − 1 = 16 − 1 = 15.', tags: ['sets'] }),
    pad({ id: 't8:app-3', part: 2, topicId: 'T8', refId: 't8-sets', prompt: 'n(A)=12,\\ n(B)=9,\\ n(A\\cap B)=4 \\Rightarrow n(A\\cup B)=?', answer: 17, shortcut: '12 + 9 − 4 = 17.', tags: ['sets', 'venn-formula'] }),
    pad({ id: 't8:app-4', part: 2, topicId: 'T8', refId: 't8-sets', prompt: 'n(U)=40,\\ n(A)=15 \\Rightarrow n(A\')=?', answer: 25, shortcut: 'Complement: 40 − 15 = 25.', tags: ['sets'] }),
  );

  return cards;
}

export const part2Cards: Card[] = [
  ...buildAlgebraCards(),
  ...buildRatioCards(),
  ...buildFinancialCards(),
  ...buildSetCards(),
];
