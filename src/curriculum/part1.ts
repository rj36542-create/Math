import { choice, forge, pad, slicer } from './helpers';
import type { Card } from './types';

/**
 * PART 1 — Number Systems, Roots, Exponents & Conversions (Topics 1-4).
 * Every fact, rule and formula from the verified curriculum is encoded here.
 */

const PRIMES_1_TO_100 = [
  2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59, 61, 67, 71, 73, 79, 83, 89, 97,
];

const COMPOSITE_TRAPS = [51, 57, 87, 91];

function smallestFactor(n: number): number {
  for (let d = 2; d * d <= n; d += 1) {
    if (n % d === 0) return d;
  }
  return n;
}

function primeShortcut(n: number): string {
  const root = Math.floor(Math.sqrt(n));
  const tests: number[] = [];
  for (let d = 2; d <= root; d += 1) {
    if (smallestFactor(d) === d) tests.push(d);
  }
  return `Test primes up to √${n} ≈ ${root.toFixed(1)} (${tests.join(', ')}): none divide ${n}.`;
}

function buildNumberSystemCards(): Card[] {
  const cards: Card[] = [];

  // All 25 primes from 1 to 100 + the classic composite traps + composite samples.
  for (const n of PRIMES_1_TO_100) {
    cards.push(
      slicer({
        id: `prime:${n}`,
        part: 1,
        topicId: 'T1',
        refId: 't1-prime-list',
        promptText: `Classify ${n}.`,
        buckets: ['PRIME', 'COMPOSITE'],
        answerIndex: 0,
        shortcut: primeShortcut(n),
        tags: ['prime-list', 'number-types', 'primes-1-100'],
      }),
    );
  }
  const composites = [
    4, 6, 8, 9, 10, 14, 15, 16, 18, 20, 21, 22, 24, 25, 26, 27, 28, 30, 49, 77, 93, ...COMPOSITE_TRAPS,
  ];
  for (const n of composites) {
    const f = smallestFactor(n);
    cards.push(
      slicer({
        id: `prime:${n}`,
        part: 1,
        topicId: 'T1',
        refId: 't1-prime-list',
        promptText: `Classify ${n}.`,
        buckets: ['PRIME', 'COMPOSITE'],
        answerIndex: 1,
        shortcut: `${n} = ${f} × ${n / f}, so it has more than two factors.`,
        tags: [
          'number-types',
          'primes-1-100',
          ...(COMPOSITE_TRAPS.includes(n) ? ['prime-trap'] : []),
        ],
      }),
    );
  }
  cards.push(
    slicer({
      id: 'prime:1',
      part: 1,
      topicId: 'T1',
      refId: 't1-prime-list',
      promptText: 'Classify 1.',
      buckets: ['PRIME', 'COMPOSITE', 'NEITHER'],
      answerIndex: 2,
      shortcut: '1 has only one factor (itself), so it is neither prime nor composite.',
      tags: ['number-types', 'prime-trap'],
    }),
  );

  // Number system vocabulary: true / false traps.
  const tf = [
    ['nt-zero-natural', '0 is a natural number.', false, '0 is whole but not natural: natural numbers start at 1.', ['number-types']],
    ['nt-integer-rational', 'Every integer is a rational number.', true, 'Any integer n can be written as n/1, so it is rational.', ['number-types']],
    ['nt-pi-rational', 'π (pi) is a rational number.', false, 'π = 3.14159… never terminates or repeats, so it is irrational.', ['number-types']],
    ['nt-sqrt2-irrational', '√2 is irrational.', true, '√2 = 1.414… is non-terminating and non-repeating.', ['number-types']],
    ['nt-rational-decimal', 'A rational decimal either terminates or repeats.', true, 'That is the defining decimal pattern of rational numbers.', ['number-types']],
    ['nt-one-prime', '1 is a prime number.', false, '1 has only one factor, so it is neither prime nor composite.', ['number-types']],
    ['nt-two-even-prime', '2 is the only even prime number.', true, 'Every other even number is divisible by 2.', ['number-types']],
    ['nt-primes-odd', 'All prime numbers are odd.', false, '2 is prime and even.', ['number-types']],
    ['nt-coprime-prime', 'Co-prime numbers must both be prime.', false, '8 and 15 share no factor other than 1, yet both are composite.', ['number-types', 'coprime']],
    ['nt-8-15-coprime', '8 and 15 are co-prime.', true, 'HCF(8, 15) = 1, so they are co-prime.', ['number-types', 'coprime']],
    ['nt-twin-gap', 'Twin primes have a gap of 2.', true, 'Twin primes differ by exactly 2: (3, 5), (5, 7), (11, 13), (17, 19).', ['number-types', 'twin-primes']],
    ['nt-11-13-twin', '(11, 13) is a twin-prime pair.', true, '13 − 11 = 2 and both numbers are prime.', ['number-types', 'twin-primes']],
    ['nt-hcf-lcm-sum', 'HCF × LCM = A + B for two numbers A and B.', false, 'HCF × LCM = A × B (Golden Rule).', ['number-types', 'hcf-lcm']],
    ['nt-composite-factors', 'Composite numbers have 3 or more factors.', true, 'A composite number has a factor besides 1 and itself.', ['number-types']],
    ['nt-irrational-terminate', 'Irrational numbers have terminating decimals.', false, 'Irrational decimals never terminate and never repeat.', ['number-types']],
    ['nt-real-combined', 'Real numbers are rational and irrational numbers combined.', true, 'ℝ = ℚ plus all irrational numbers.', ['number-types']],
  ] as const;

  for (const [id, statement, truth, shortcut, tags] of tf) {
    cards.push(
      slicer({
        id: `t1:${id}`,
        part: 1,
        topicId: 'T1',
        refId: 't1-number-types',
        promptText: statement,
        buckets: ['TRUE', 'FALSE'],
        answerIndex: truth ? 0 : 1,
        shortcut,
        tags: [...tags],
      }),
    );
  }

  cards.push(
    pad({
      id: 't1:hcf-lcm-1',
      part: 1,
      topicId: 'T1',
      refId: 't1-number-types',
      prompt: '\\text{HCF}(12, 18) \\times \\text{LCM}(12, 18) = ?',
      answer: 216,
      shortcut: 'Golden Rule: HCF × LCM = A × B = 12 × 18 = 216.',
      tags: ['hcf-lcm'],
    }),
  );
  cards.push(
    pad({
      id: 't1:hcf-lcm-2',
      part: 1,
      topicId: 'T1',
      refId: 't1-number-types',
      prompt: '\\text{HCF}(8, 12) \\times \\text{LCM}(8, 12) = ?',
      answer: 96,
      shortcut: 'Golden Rule: HCF × LCM = A × B = 8 × 12 = 96.',
      tags: ['hcf-lcm'],
    }),
  );

  // Divisibility rules 2 to 11 (one rule card for every divisor).
  const ruleCards: Array<{
    d: number;
    choices: string[];
    answerIndex: number;
    shortcut: string;
  }> = [
    {
      d: 2,
      choices: ['\\text{last digit is even}', '\\text{sum of digits divisible by 3}', '\\text{last two digits divisible by 4}', '\\text{last digit is 0 or 5}'],
      answerIndex: 0,
      shortcut: 'Rule of 2: the last digit is even (0, 2, 4, 6, 8).',
    },
    {
      d: 3,
      choices: ['\\text{last digit is even}', '\\text{sum of digits divisible by 3}', '\\text{last two digits divisible by 3}', '\\text{sum of digits divisible by 9}'],
      answerIndex: 1,
      shortcut: 'Rule of 3: the sum of digits is divisible by 3 (543 → 5+4+3 = 12).',
    },
    {
      d: 4,
      choices: ['\\text{last digit is even}', '\\text{last three digits divisible by 4}', '\\text{last two digits divisible by 4 or 00}', '\\text{sum of digits divisible by 4}'],
      answerIndex: 2,
      shortcut: 'Rule of 4: the last two digits form a number divisible by 4 or 00 (1524 → 24).',
    },
    {
      d: 5,
      choices: ['\\text{last two digits divisible by 5}', '\\text{sum of digits multiple of 5}', '\\text{last digit is even}', '\\text{last digit is 0 or 5}'],
      answerIndex: 3,
      shortcut: 'Rule of 5: the last digit is 0 or 5.',
    },
    {
      d: 6,
      choices: ['\\text{passes Rule of 2 and Rule of 3}', '\\text{passes Rule of 2 and Rule of 5}', '\\text{passes Rule of 3 and Rule of 9}', '\\text{ends in digit 6}'],
      answerIndex: 0,
      shortcut: 'Rule of 6: passes both the Rule of 2 and the Rule of 3.',
    },
    {
      d: 7,
      choices: ['\\text{sum of digits divisible by 7}', '\\text{double the last digit and subtract it from the rest}', '\\text{last two digits divisible by 7}', '\\text{halve the last digit and add it}'],
      answerIndex: 1,
      shortcut: 'Rule of 7: double the last digit and subtract from the rest; 343 → 34 − 6 = 28.',
    },
    {
      d: 8,
      choices: ['\\text{last two digits divisible by 8}', '\\text{sum of digits divisible by 8}', '\\text{last three digits divisible by 8 or 000}', '\\text{last digit is even}'],
      answerIndex: 2,
      shortcut: 'Rule of 8: the last three digits form a number divisible by 8 or 000.',
    },
    {
      d: 9,
      choices: ['\\text{last digit is 9}', '\\text{sum of digits divisible by 3}', '\\text{last two digits divisible by 9}', '\\text{sum of digits divisible by 9}'],
      answerIndex: 3,
      shortcut: 'Rule of 9: the sum of digits is divisible by 9 (729 → 7+2+9 = 18).',
    },
    {
      d: 10,
      choices: ['\\text{last digit is 0}', '\\text{last digit is 0 or 5}', '\\text{last two digits are 00}', '\\text{sum of digits is 10}'],
      answerIndex: 0,
      shortcut: 'Rule of 10: the last digit is 0.',
    },
    {
      d: 11,
      choices: ['\\text{sum of all digits divisible by 11}', '\\text{last two digits divisible by 11}', '\\text{(odd-position sum) minus (even-position sum) is 0 or a multiple of 11}', '\\text{double the last digit and subtract it from the rest}'],
      answerIndex: 2,
      shortcut: 'Rule of 11: (odd-position sum) − (even-position sum) is 0 or a multiple of 11; 1331 → (1+3) − (3+1) = 0.',
    },
  ];

  for (const rc of ruleCards) {
    cards.push(
      choice({
        id: `t1:div-rule-${rc.d}`,
        part: 1,
        topicId: 'T1',
        refId: `t1-div-${rc.d}`,
        prompt: `\\text{Which test shows a number is divisible by } ${rc.d}\\text{?}`,
        choices: rc.choices,
        answerIndex: rc.answerIndex,
        shortcut: rc.shortcut,
        tags: ['divisibility', `div-rule-${rc.d}`],
      }),
    );
  }

  // Divisibility applications: at least one YES/NO card for every rule 2..11.
  const apply: Array<[number, number, boolean, string]> = [
    [2, 3478, true, 'Last digit 8 is even, so 3,478 is divisible by 2.'],
    [3, 543, true, 'Digit sum 5 + 4 + 3 = 12, divisible by 3 → YES.'],
    [3, 1234, false, 'Digit sum 1 + 2 + 3 + 4 = 10, not divisible by 3 → NO.'],
    [4, 1524, true, 'Last two digits 24 = 4 × 6 → YES.'],
    [4, 1234, false, 'Last two digits 34 are not divisible by 4 → NO.'],
    [5, 3145, true, 'Last digit is 5 → YES.'],
    [6, 2046, true, 'Even (rule of 2) and digit sum 2+0+4+6 = 12 (rule of 3) → YES.'],
    [7, 343, true, '343 → 34 − 2×3 = 28, a multiple of 7 → YES (343 = 7³).'],
    [7, 91, true, '91 → 9 − 2×1 = 7 → YES (91 = 7 × 13).'],
    [8, 4568, true, 'Last three digits 568 = 8 × 71 → YES.'],
    [9, 729, true, 'Digit sum 7 + 2 + 9 = 18, divisible by 9 → YES.'],
    [9, 54321, false, 'Digit sum 5+4+3+2+1 = 15, not divisible by 9 → NO.'],
    [10, 1230, true, 'Last digit is 0 → YES.'],
    [11, 1331, true, '(1+3) − (3+1) = 0 → YES (1331 = 11³).'],
    [11, 2728, true, '(2+2) − (7+8) = −11, a multiple of 11 → YES (2728 = 11 × 248).'],
  ];
  apply.forEach(([d, n, isDiv, shortcut], i) => {
    cards.push(
      slicer({
        id: `t1:div-apply-${i + 1}`,
        part: 1,
        topicId: 'T1',
        refId: `t1-div-${d}`,
        promptText: `Is ${n.toLocaleString('en-US')} divisible by ${d}?`,
        buckets: ['YES', 'NO'],
        answerIndex: isDiv ? 0 : 1,
        shortcut,
        tags: ['divisibility', `div-apply-${d}`, `div-rule-${d}`],
      }),
    );
  });

  return cards;
}

export function squareShortcut(n: number): string {
  const sq = n * n;
  if (n === 1) return '1² = 1.';
  if (n % 10 === 5) {
    const tens = Math.floor(n / 10);
    return `${n} ends in 5: ${tens}×${tens + 1} = ${tens * (tens + 1)}, append 25 → ${sq}.`;
  }
  if (n % 10 === 0) return `${n / 10}² = ${(n / 10) ** 2}, then add two zeros → ${sq}.`;
  if (n >= 11 && n <= 19) {
    return `${n}² = ${n}×10 + ${n}×${n - 10} = ${n * 10} + ${n * (n - 10)} = ${sq}.`;
  }
  if (n > 25) {
    const d = 30 - n;
    return `(${n} = 30 − ${d})² = 900 − ${60 * d} + ${d * d} = ${sq}.`;
  }
  return `Recall ${n} × ${n} = ${sq}.`;
}

function buildSquaresCubesRootsCards(): Card[] {
  const cards: Card[] = [];

  for (let n = 1; n <= 30; n += 1) {
    const tier = n <= 10 ? 'squares-1-10' : n <= 20 ? 'squares-11-20' : 'squares-21-30';
    cards.push(
      pad({
        id: `sq:${n}`,
        part: 1,
        topicId: 'T2',
        refId: tier === 'squares-21-30' ? 't2-squares-21-30' : 't2-squares-1-20',
        prompt: `${n}^2 = ?`,
        answer: n * n,
        shortcut: squareShortcut(n),
        tags: ['squares', tier],
      }),
    );
  }

  for (let n = 1; n <= 15; n += 1) {
    cards.push(
      pad({
        id: `cube:${n}`,
        part: 1,
        topicId: 'T2',
        refId: 't2-cubes',
        prompt: `${n}^3 = ?`,
        answer: n * n * n,
        shortcut: `${n}³ = ${n}² × ${n} = ${n * n} × ${n} = ${n * n * n}.`,
        tags: ['cubes'],
      }),
    );
  }

  const roots: Array<{ n: number; answer: string; choices: string[]; idx: number; shortcut: string }> = [
    { n: 2, answer: '1.414', choices: ['1.414', '1.732', '2.236', '1.512'], idx: 0, shortcut: '√2 ≈ 1.414 — the most common decimal root.' },
    { n: 3, answer: '1.732', choices: ['1.414', '1.732', '2.646', '1.372'], idx: 1, shortcut: '√3 ≈ 1.732.' },
    { n: 5, answer: '2.236', choices: ['2.449', '2.646', '2.236', '2.828'], idx: 2, shortcut: '√5 ≈ 2.236.' },
    { n: 6, answer: '2.449', choices: ['2.449', '2.236', '2.646', '3.162'], idx: 0, shortcut: '√6 ≈ 2.449 (just above √5).' },
    { n: 7, answer: '2.646', choices: ['2.449', '2.828', '3.162', '2.646'], idx: 3, shortcut: '√7 ≈ 2.646.' },
    { n: 8, answer: '2.828', choices: ['2.236', '2.828', '3.162', '2.646'], idx: 1, shortcut: '√8 = √(4×2) = 2√2 ≈ 2 × 1.414 = 2.828.' },
    { n: 10, answer: '3.162', choices: ['3.000', '2.828', '3.162', '3.416'], idx: 2, shortcut: '√10 ≈ 3.162 (just above 3).' },
  ];
  for (const r of roots) {
    cards.push(
      choice({
        id: `root:${r.n}`,
        part: 1,
        topicId: 'T2',
        refId: 't2-roots',
        prompt: `\\sqrt{${r.n}} \\approx ?`,
        choices: r.choices,
        answerIndex: r.idx,
        shortcut: r.shortcut,
        tags: ['roots', 'decimal-roots'],
      }),
    );
  }

  cards.push(
    forge({
      id: 't2:surd-1',
      part: 1,
      topicId: 'T2',
      refId: 't2-roots',
      segments: ['\\sqrt{a} \\times \\sqrt{a} = ', ''],
      slots: ['a'],
      tiles: ['a', 'a^2', '2\\sqrt{a}', '\\sqrt{2a}'],
      shortcut: 'A root multiplied by itself cancels the root: √a × √a = a.',
      tags: ['roots', 'surd-rules'],
    }),
    forge({
      id: 't2:surd-2',
      part: 1,
      topicId: 'T2',
      refId: 't2-roots',
      segments: ['\\sqrt{ab} = ', ''],
      slots: ['\\sqrt{a}\\sqrt{b}'],
      tiles: ['\\sqrt{a}\\sqrt{b}', '\\sqrt{a}+\\sqrt{b}', 'a\\sqrt{b}', '\\frac{\\sqrt{a}}{\\sqrt{b}}'],
      shortcut: 'Multiply inside: √18 = √(9×2) = 3√2.',
      tags: ['roots', 'surd-rules'],
    }),
    forge({
      id: 't2:surd-3',
      part: 1,
      topicId: 'T2',
      refId: 't2-roots',
      segments: ['\\sqrt{\\frac{a}{b}} = ', ''],
      slots: ['\\frac{\\sqrt{a}}{\\sqrt{b}}'],
      tiles: ['\\frac{\\sqrt{a}}{\\sqrt{b}}', '\\frac{a}{b}', '\\sqrt{a}-\\sqrt{b}', '\\frac{\\sqrt{b}}{\\sqrt{a}}'],
      shortcut: 'Divide inside: √(16/9) = 4/3.',
      tags: ['roots', 'surd-rules'],
    }),
    forge({
      id: 't2:surd-4',
      part: 1,
      topicId: 'T2',
      refId: 't2-roots',
      segments: ['x\\sqrt{a} + y\\sqrt{a} = ', ''],
      slots: ['(x+y)\\sqrt{a}'],
      tiles: ['(x+y)\\sqrt{a}', 'xy\\sqrt{a}', '(x+y)a', '\\sqrt{(x+y)a}'],
      shortcut: 'Add or subtract only when the number inside the root is identical.',
      tags: ['roots', 'surd-rules'],
    }),
  );

  cards.push(
    choice({
      id: 't2:surd-app-1',
      part: 1,
      topicId: 'T2',
      refId: 't2-roots',
      prompt: '\\sqrt{18} = ?',
      choices: ['3\\sqrt{2}', '2\\sqrt{3}', '9\\sqrt{2}', '6\\sqrt{3}'],
      answerIndex: 0,
      shortcut: '√18 = √(9 × 2) = 3√2.',
      tags: ['roots', 'surd-rules'],
    }),
    choice({
      id: 't2:surd-app-2',
      part: 1,
      topicId: 'T2',
      refId: 't2-roots',
      prompt: '\\sqrt{\\frac{16}{9}} = ?',
      choices: ['\\frac{4}{3}', '\\frac{3}{4}', '\\frac{16}{3}', '\\frac{8}{3}'],
      answerIndex: 0,
      shortcut: '√16 / √9 = 4/3.',
      tags: ['roots', 'surd-rules'],
    }),
    choice({
      id: 't2:surd-app-3',
      part: 1,
      topicId: 'T2',
      refId: 't2-roots',
      prompt: '\\sqrt[3]{8} = ?',
      choices: ['2', '4', '\\frac{8}{3}', '2\\sqrt{2}'],
      answerIndex: 0,
      shortcut: '2 × 2 × 2 = 8, so ∛8 = 2. Do not confuse it with √8 = 2√2.',
      tags: ['roots', 'cube-roots'],
    }),
    choice({
      id: 't2:surd-app-4',
      part: 1,
      topicId: 'T2',
      refId: 't2-roots',
      prompt: '\\sqrt{8} = ?',
      choices: ['2\\sqrt{2}', '4', '2\\sqrt{3}', '4\\sqrt{2}'],
      answerIndex: 0,
      shortcut: '√8 = √(4 × 2) = 2√2 (squaring gives 8), while ∛8 = 2 (cubing gives 8).',
      tags: ['roots', 'surd-rules'],
    }),
  );

  const surdTf: Array<[string, string, boolean, string]> = [
    ['trap-all', '√(a + b) = √a + √b for all positive a and b.', false, 'Trap! √(9+16) = √25 = 5, but √9 + √16 = 3 + 4 = 7.'],
    ['trap-9-16', '√(9 + 16) = √9 + √16', false, '√25 = 5, while 3 + 4 = 7. Never split a sum inside a root.'],
    ['product', '√(9 × 4) = √9 × √4', true, '√36 = 6 and 3 × 2 = 6. Products can split.'],
    ['sqrt8', '√8 = 2√2', true, '√8 = √(4 × 2) = 2√2 ≈ 2.828.'],
    ['sqrt8-4', '√8 = 4', false, '4² = 16, not 8. √8 = 2√2 ≈ 2.828.'],
    ['quotient', '√(16/9) = 4/3', true, '√16 / √9 = 4/3.'],
    ['cube8', '∛8 = 2', true, '2 × 2 × 2 = 8, so ∛8 = 2.'],
  ];
  for (const [key, statement, truth, shortcut] of surdTf) {
    cards.push(
      slicer({
        id: `t2:surd-tf-${key}`,
        part: 1,
        topicId: 'T2',
        refId: 't2-roots',
        promptText: statement,
        buckets: ['TRUE', 'FALSE'],
        answerIndex: truth ? 0 : 1,
        shortcut,
        tags: ['roots', 'surd-rules'],
      }),
    );
  }

  return cards;
}

function buildExponentCards(): Card[] {
  const cards: Card[] = [];

  const laws: Array<{ n: number; segments: string[]; slots: string[]; tiles: string[]; shortcut: string }> = [
    { n: 1, segments: ['a^m \\times a^n = ', ''], slots: ['a^{m+n}'], tiles: ['a^{m+n}', 'a^{mn}', 'a^{m-n}', '(ab)^{m+n}'], shortcut: 'Multiply, same base: add the powers.' },
    { n: 2, segments: ['a^m \\div a^n = ', ''], slots: ['a^{m-n}'], tiles: ['a^{m-n}', 'a^{m/n}', 'a^{mn}', 'a^{n-m}'], shortcut: 'Divide, same base: subtract the powers.' },
    { n: 3, segments: ['(a^m)^n = ', ''], slots: ['a^{m \\times n}'], tiles: ['a^{m \\times n}', 'a^{m+n}', 'a^{m^n}', 'a^{m/n}'], shortcut: 'Power of a power: multiply the powers.' },
    { n: 4, segments: ['a^m \\times b^m = ', ''], slots: ['(ab)^m'], tiles: ['(ab)^m', '(a+b)^m', 'a^{m}b^{n}', '(ab)^{2m}'], shortcut: 'Same power, multiply bases: multiply inside one bracket.' },
    { n: 5, segments: ['a^m \\div b^m = ', ''], slots: ['\\left(\\frac{a}{b}\\right)^m'], tiles: ['\\left(\\frac{a}{b}\\right)^m', '\\left(\\frac{b}{a}\\right)^m', '(a-b)^m', '(ab)^m'], shortcut: 'Same power, divide bases: divide inside one bracket.' },
    { n: 6, segments: ['a^0 = ', ' \\quad (a \\ne 0)'], slots: ['1'], tiles: ['1', '0', 'a', 'a^1'], shortcut: 'Anything non-zero to the power 0 equals 1.' },
    { n: 7, segments: ['a^{-m} = ', ''], slots: ['\\frac{1}{a^m}'], tiles: ['\\frac{1}{a^m}', '-a^m', 'a^m', '\\frac{m}{a}'], shortcut: 'Negative power: flip to the denominator and drop the minus.' },
    { n: 8, segments: ['\\left(\\frac{a}{b}\\right)^{-m} = ', ''], slots: ['\\left(\\frac{b}{a}\\right)^m'], tiles: ['\\left(\\frac{b}{a}\\right)^m', '\\left(\\frac{a}{b}\\right)^m', '-\\left(\\frac{b}{a}\\right)^m', '\\left(\\frac{a}{b}\\right)^{1/m}'], shortcut: 'Negative power on a fraction: flip the fraction, drop the minus.' },
    { n: 9, segments: ['a^{m/n} = ', ''], slots: ['\\left(\\sqrt[n]{a}\\right)^m'], tiles: ['\\left(\\sqrt[n]{a}\\right)^m', '\\frac{a^m}{n}', '\\left(\\sqrt[m]{a}\\right)^n', 'a^{m-n}'], shortcut: 'Fractional power: root first (denominator), then power (numerator).' },
  ];
  for (const law of laws) {
    cards.push(
      forge({
        id: `t3:exp-law-${law.n}`,
        part: 1,
        topicId: 'T3',
        refId: `t3-exp-${law.n}`,
        segments: law.segments,
        slots: law.slots,
        tiles: law.tiles,
        shortcut: law.shortcut,
        tags: ['exponents', `exp-law-${law.n}`],
      }),
    );
  }

  cards.push(
    pad({ id: 't3:exp-app-1', part: 1, topicId: 'T3', refId: 't3-exp-1', prompt: '2^3 \\times 2^4 = 2^{?}', answer: 7, shortcut: 'Same base: add the powers, 3 + 4 = 7.', tags: ['exponents', 'exp-law-1'] }),
    pad({ id: 't3:exp-app-2', part: 1, topicId: 'T3', refId: 't3-exp-2', prompt: '5^6 \\div 5^2 = 5^{?}', answer: 4, shortcut: 'Same base: subtract the powers, 6 − 2 = 4.', tags: ['exponents', 'exp-law-2'] }),
    pad({ id: 't3:exp-app-3', part: 1, topicId: 'T3', refId: 't3-exp-3', prompt: '(3^2)^4 = 3^{?}', answer: 8, shortcut: 'Power of a power: multiply the powers, 2 × 4 = 8.', tags: ['exponents', 'exp-law-3'] }),
    pad({ id: 't3:exp-app-4', part: 1, topicId: 'T3', refId: 't3-exp-4', prompt: '2^3 \\times 5^3 = 10^{?}', answer: 3, shortcut: 'Same power: a^m × b^m = (ab)^m → 2³ × 5³ = 10³.', tags: ['exponents', 'exp-law-4'] }),
    choice({ id: 't3:exp-app-5', part: 1, topicId: 'T3', refId: 't3-exp-5', prompt: '6^2 \\div 3^2 = ?', choices: ['4', '2', '9', '36'], answerIndex: 0, shortcut: 'Same power: (6/3)² = 2² = 4.', tags: ['exponents', 'exp-law-5'] }),
    pad({ id: 't3:exp-app-6', part: 1, topicId: 'T3', refId: 't3-exp-6', prompt: '999^0 = ?', answer: 1, shortcut: 'Any non-zero number to the power 0 is 1.', tags: ['exponents', 'exp-law-6'] }),
    choice({ id: 't3:exp-app-7', part: 1, topicId: 'T3', refId: 't3-exp-7', prompt: '2^{-3} = ?', choices: ['\\frac{1}{8}', '-8', '8', '\\frac{1}{6}'], answerIndex: 0, shortcut: 'a^(−m) = 1/a^m, so 2^(−3) = 1/8.', tags: ['exponents', 'exp-law-7'] }),
    choice({ id: 't3:exp-app-8', part: 1, topicId: 'T3', refId: 't3-exp-8', prompt: '\\left(\\frac{2}{3}\\right)^{-2} = ?', choices: ['\\frac{9}{4}', '\\frac{4}{9}', '-\\frac{4}{9}', '\\frac{3}{2}'], answerIndex: 0, shortcut: 'Flip the fraction and drop the minus: (3/2)² = 9/4.', tags: ['exponents', 'exp-law-8'] }),
    pad({ id: 't3:exp-app-9', part: 1, topicId: 'T3', refId: 't3-exp-9', prompt: '8^{2/3} = ?', answer: 4, shortcut: '8^(2/3) = (∛8)² = 2² = 4.', tags: ['exponents', 'exp-law-9'] }),
  );

  return cards;
}

/** 1/2 through 1/25 plus the related multiples listed in the verified curriculum. */
export const FRACTION_TABLE: Array<[number, number, string]> = [
  [1, 2, '50'], [3, 2, '150'],
  [1, 3, '33.33'], [2, 3, '66.67'],
  [1, 4, '25'], [3, 4, '75'],
  [1, 5, '20'], [2, 5, '40'], [3, 5, '60'], [4, 5, '80'],
  [1, 6, '16.67'], [5, 6, '83.33'],
  [1, 7, '14.28'], [2, 7, '28.57'], [3, 7, '42.85'],
  [1, 8, '12.5'], [3, 8, '37.5'], [5, 8, '62.5'], [7, 8, '87.5'],
  [1, 9, '11.11'], [2, 9, '22.22'], [4, 9, '44.44'],
  [1, 10, '10'], [3, 10, '30'], [7, 10, '70'],
  [1, 11, '9.09'], [2, 11, '18.18'], [3, 11, '27.27'],
  [1, 12, '8.33'], [5, 12, '41.67'],
  [1, 13, '7.69'], [1, 14, '7.14'], [1, 15, '6.67'], [2, 15, '13.33'],
  [1, 16, '6.25'], [3, 16, '18.75'], [1, 17, '5.88'], [1, 18, '5.56'], [1, 19, '5.26'],
  [1, 20, '5'], [3, 20, '15'], [7, 20, '35'],
  [1, 21, '4.76'], [1, 22, '4.55'], [1, 23, '4.35'], [1, 24, '4.17'],
  [1, 25, '4'], [2, 25, '8'], [3, 25, '12'],
];

function round1(v: number): number {
  return Math.round(v * 10) / 10;
}

function fmtPct(v: number): string {
  return Number.isInteger(v) ? String(v) : v.toFixed(1);
}

/** Plausible, fair percentage distractors (1 decimal max, never equal to the answer). */
export function fractionDistractors(v: number): string[] {
  const cands =
    v > 100
      ? [v / 2, v - 25, v - 50, 200, 100]
      : [v * 2, v / 2, v + 12.5, v * 1.5, 100 - v, v - 12.5];
  const out: number[] = [];
  for (const c of cands) {
    const r = round1(c);
    if (r > 0 && Math.round(r * 10) !== Math.round(v * 10) && !out.includes(r)) {
      out.push(r);
    }
    if (out.length === 3) break;
  }
  return out.map(fmtPct);
}

const FRACTION_NOTES: Record<number, string> = {
  2: '1/2 is a half → 50%.',
  3: '1/3 = 33.33% (one-third).',
  4: '1/4 is a quarter → 25%.',
  5: '1/5 is a fifth → 20%.',
  6: '1/6 is half of 1/3 → 16.67%.',
  7: '1/7 = 0.1428… → 14.28%.',
  8: '1/8 is half of 1/4 → 12.5%.',
  9: '1/9 = 0.111… → 11.11% (multiply by 11.11%).',
  10: '1/10 is one-tenth → 10%.',
  11: '1/11 = 0.0909… → 9.09% (multiply by 9.09%).',
  12: '1/12 is half of 1/6 → 8.33%.',
  13: '1/13 ≈ 0.0769 → 7.69%.',
  14: '1/14 is half of 1/7 → 7.14%.',
  15: '1/15 = 1/3 × 1/5 → 6.67%.',
  16: '1/16 is half of 1/8 → 6.25%.',
  17: '1/17 ≈ 0.0588 → 5.88%.',
  18: '1/18 is half of 1/9 → 5.56%.',
  19: '1/19 ≈ 0.0526 → 5.26%.',
  20: '1/20 is half of 1/10 → 5%.',
  21: '1/21 = 1/3 × 1/7 → 4.76%.',
  22: '1/22 is half of 1/11 → 4.55%.',
  23: '1/23 ≈ 0.0435 → 4.35%.',
  24: '1/24 = 1/8 × 1/3 → 4.17%.',
  25: '1/25 = 4 × 1/100 → 4%.',
};

function buildFractionCards(): Card[] {
  const cards: Card[] = [];

  FRACTION_TABLE.forEach(([p, q, pct]) => {
    const v = Number(pct);
    const distractors = fractionDistractors(v);
    const answerIndex = (p * 3 + q) % 4;
    const choices: string[] = [];
    let di = 0;
    for (let i = 0; i < 4; i += 1) {
      if (i === answerIndex) {
        choices.push(`${pct}\\%`);
      } else {
        choices.push(`${distractors[di]}\\%`);
        di += 1;
      }
    }
    const note =
      p === 1
        ? (FRACTION_NOTES[q] ?? `Recall 1/${q} = ${pct}%.`)
        : `${p}/${q} = ${p} × (1/${q}) → ${pct}%.`;
    cards.push(
      choice({
        id: `frac:${p}/${q}`,
        part: 1,
        topicId: 'T4',
        refId: `t4-frac-${q}`,
        prompt: `\\frac{${p}}{${q}} = ?`,
        choices,
        answerIndex,
        shortcut: note,
        tags: ['fraction-table', `fraction-denom-${q}`],
      }),
    );
  });

  cards.push(
    forge({
      id: 't4:op-butterfly',
      part: 1,
      topicId: 'T4',
      refId: 't4-ops',
      segments: ['\\frac{a}{b} \\pm \\frac{c}{d} = ', ''],
      slots: ['\\frac{ad \\pm bc}{bd}'],
      tiles: ['\\frac{ad \\pm bc}{bd}', '\\frac{ac \\pm bd}{bd}', '\\frac{a \\pm c}{b \\pm d}', '\\frac{ad \\mp bc}{bd}'],
      shortcut: 'Butterfly Rule: cross-multiply on top, multiply the denominators below.',
      tags: ['fraction-ops'],
    }),
    forge({
      id: 't4:op-multiply',
      part: 1,
      topicId: 'T4',
      refId: 't4-ops',
      segments: ['\\frac{a}{b} \\times \\frac{c}{d} = ', ''],
      slots: ['\\frac{ac}{bd}'],
      tiles: ['\\frac{ac}{bd}', '\\frac{ad}{bc}', '\\frac{a+c}{b+d}', '\\frac{ac}{b+d}'],
      shortcut: 'Multiply straight across: numerators together, denominators together.',
      tags: ['fraction-ops'],
    }),
    forge({
      id: 't4:op-divide',
      part: 1,
      topicId: 'T4',
      refId: 't4-ops',
      segments: ['\\frac{a}{b} \\div \\frac{c}{d} = ', ''],
      slots: ['\\frac{a}{b} \\times \\frac{d}{c}'],
      tiles: ['\\frac{a}{b} \\times \\frac{d}{c}', '\\frac{b}{a} \\times \\frac{c}{d}', '\\frac{a}{b} \\times \\frac{c}{d}', '\\frac{d}{c} \\times \\frac{b}{a}'],
      shortcut: 'Keep, Flip, Multiply: keep the first fraction, flip the second, multiply.',
      tags: ['fraction-ops'],
    }),
    forge({
      id: 't4:op-mixed',
      part: 1,
      topicId: 'T4',
      refId: 't4-ops',
      segments: ['A\\frac{b}{c} = ', ''],
      slots: ['\\frac{Ac+b}{c}'],
      tiles: ['\\frac{Ac+b}{c}', '\\frac{Ab+c}{c}', '\\frac{A+b+c}{c}', '\\frac{Ac}{b+c}'],
      shortcut: 'Mixed to improper: (whole × denominator) + numerator, over the same denominator. 3 2/5 → 17/5.',
      tags: ['fraction-ops'],
    }),
    forge({
      id: 't4:op-percent-of',
      part: 1,
      topicId: 'T4',
      refId: 't4-ops',
      segments: ['X \\text{ is what } \\% \\text{ of } Y? \\quad ', ''],
      slots: ['\\frac{X}{Y} \\times 100'],
      tiles: ['\\frac{X}{Y} \\times 100', '\\frac{Y}{X} \\times 100', '\\frac{X-Y}{Y} \\times 100', '\\frac{X}{100} \\times Y'],
      shortcut: 'Finding the percentage: (part ÷ whole) × 100.',
      tags: ['fraction-ops', 'percentage-ops'],
    }),
    forge({
      id: 't4:op-mirror',
      part: 1,
      topicId: 'T4',
      refId: 't4-ops',
      segments: ['A\\% \\text{ of } B = ', ''],
      slots: ['B\\% \\text{ of } A'],
      tiles: ['B\\% \\text{ of } A', 'A\\% + B\\%', '\\frac{A}{B}\\%', '100 - B\\% \\text{ of } A'],
      shortcut: 'Mirror Trick: swap the percentage and the number — the answer stays the same. 24% of 50 = 50% of 24 = 12.',
      tags: ['fraction-ops', 'percentage-ops'],
    }),
    forge({
      id: 't4:op-pct-change',
      part: 1,
      topicId: 'T4',
      refId: 't4-ops',
      segments: ['\\text{Percentage Change} = ', ''],
      slots: ['\\frac{\\text{Difference}}{\\text{Original}} \\times 100'],
      tiles: ['\\frac{\\text{Difference}}{\\text{Original}} \\times 100', '\\frac{\\text{Difference}}{\\text{New}} \\times 100', '\\frac{\\text{Original}}{\\text{Difference}} \\times 100', '\\text{Difference} \\times 100'],
      shortcut: 'Percentage change always divides by the ORIGINAL value.',
      tags: ['fraction-ops', 'percentage-ops'],
    }),
    forge({
      id: 't4:op-successive',
      part: 1,
      topicId: 'T4',
      refId: 't4-ops',
      segments: ['A\\% \\text{ then } B\\%: \\quad \\text{Net} = ', ''],
      slots: ['A + B + \\frac{AB}{100}'],
      tiles: ['A + B + \\frac{AB}{100}', 'A + B', 'A + B - \\frac{AB}{100}', '\\frac{A+B}{100}'],
      shortcut: 'Successive change: A + B + AB/100. Use negative values for a decrease.',
      tags: ['fraction-ops', 'percentage-ops'],
    }),
  );

  cards.push(
    pad({ id: 't4:app-1', part: 1, topicId: 'T4', refId: 't4-ops', prompt: '24\\% \\text{ of } 50 = ?', answer: 12, shortcut: 'Mirror Trick: 24% of 50 = 50% of 24 = 12.', tags: ['percentage-ops'] }),
    pad({ id: 't4:app-2', part: 1, topicId: 'T4', refId: 't4-ops', prompt: '15\\% \\text{ of } 80 = ?', answer: 12, shortcut: '10% of 80 = 8 and 5% = 4, so 8 + 4 = 12.', tags: ['percentage-ops'] }),
    pad({ id: 't4:app-3', part: 1, topicId: 'T4', refId: 't4-ops', prompt: '15 \\text{ is what } \\% \\text{ of } 60?', answer: 25, unit: '%', shortcut: '(15/60) × 100 = 25%.', tags: ['percentage-ops'] }),
    choice({ id: 't4:app-4', part: 1, topicId: 'T4', refId: 't4-ops', prompt: '\\text{A price rises } 50\\% \\text{ then falls } 50\\%. \\text{ Net change?}', choices: ['25\\% \\text{ decrease}', '0\\% \\text{ (no change)}', '25\\% \\text{ increase}', '50\\% \\text{ decrease}'], answerIndex: 0, shortcut: 'A + B + AB/100 = 50 − 50 − 2500/100 = −25%.', tags: ['percentage-ops'] }),
    choice({ id: 't4:app-5', part: 1, topicId: 'T4', refId: 't4-ops', prompt: '\\text{Successive increases of } 10\\% \\text{ and } 20\\% = ?', choices: ['32\\% \\text{ increase}', '30\\% \\text{ increase}', '28\\% \\text{ increase}', '22\\% \\text{ increase}'], answerIndex: 0, shortcut: '10 + 20 + (10×20)/100 = 32%.', tags: ['percentage-ops'] }),
    choice({ id: 't4:app-6', part: 1, topicId: 'T4', refId: 't4-ops', prompt: '3\\frac{2}{5} = ?', choices: ['\\frac{17}{5}', '\\frac{15}{5}', '\\frac{32}{5}', '\\frac{10}{5}'], answerIndex: 0, shortcut: '(3 × 5) + 2 = 17, over 5 → 17/5.', tags: ['fraction-ops'] }),
    choice({ id: 't4:app-7', part: 1, topicId: 'T4', refId: 't4-ops', prompt: '\\frac{2}{3} \\div \\frac{4}{5} = ?', choices: ['\\frac{5}{6}', '\\frac{8}{15}', '\\frac{6}{5}', '\\frac{10}{3}'], answerIndex: 0, shortcut: 'Keep, flip, multiply: (2/3) × (5/4) = 10/12 = 5/6.', tags: ['fraction-ops'] }),
    choice({ id: 't4:app-8', part: 1, topicId: 'T4', refId: 't4-ops', prompt: '\\frac{1}{2} + \\frac{1}{3} = ?', choices: ['\\frac{5}{6}', '\\frac{2}{5}', '\\frac{1}{6}', '\\frac{2}{6}'], answerIndex: 0, shortcut: 'Butterfly: (1×3 + 1×2)/(2×3) = 5/6.', tags: ['fraction-ops'] }),
  );

  return cards;
}

export const part1Cards: Card[] = [
  ...buildNumberSystemCards(),
  ...buildSquaresCubesRootsCards(),
  ...buildExponentCards(),
  ...buildFractionCards(),
];
