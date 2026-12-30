import { REFERENCE_BY_ID, REFERENCE_SECTIONS } from './reference';
import type { ReferenceEntry, ReferenceSection } from './reference-types';
import { TOPIC_BY_ID } from './topics';
import type { Card } from './types';

/** One line inside the hint sheet: plain text or a KaTeX formula. */
export interface HintLine {
  text?: string;
  latex?: string;
}

/** Full step-by-step hint generated for one drill card. */
export interface CardHint {
  /** Rule / concept name. */
  concept: string;
  /** Formula or rule rendered under the concept name. */
  ruleLatex?: string;
  /** Numbered generic solving method (how to approach this question type). */
  method: string[];
  /** Numbered walkthrough applied to THIS question with its real numbers. */
  solution: HintLine[];
  /** Exact final answer, highlighted at the bottom of the hint sheet. */
  finalAnswer: HintLine;
  /** Quick memory hook. */
  shortcut: string;
}

const DIV_RULES: Record<number, { rule: string; method: string }> = {
  2: { rule: '\\text{last digit is even: } 0,2,4,6,8', method: 'Look only at the last digit and check whether it is even.' },
  3: { rule: '\\text{sum of digits divisible by } 3', method: 'Add every digit, then divide the sum by 3.' },
  4: { rule: '\\text{last two digits divisible by } 4', method: 'Ignore all but the last two digits and check whether they divide by 4.' },
  5: { rule: '\\text{last digit is } 0 \\text{ or } 5', method: 'Read only the last digit: 0 or 5 passes, anything else fails.' },
  6: { rule: '\\text{passes Rule of 2 and Rule of 3}', method: 'Check the last digit is even, then check the digit sum is a multiple of 3.' },
  7: { rule: '\\text{rest} - 2(\\text{last digit})', method: 'Remove the last digit, double it, subtract from the rest, and check for a multiple of 7.' },
  8: { rule: '\\text{last three digits divisible by } 8', method: 'Take the last three digits and divide them by 8.' },
  9: { rule: '\\text{sum of digits divisible by } 9', method: 'Add every digit, then divide the sum by 9.' },
  10: { rule: '\\text{last digit is } 0', method: 'Read only the last digit: it must be 0.' },
  11: { rule: '(\\text{odd-position sum}) - (\\text{even-position sum})', method: 'Add the 1st, 3rd, 5th digits; subtract the 2nd, 4th, 6th digits; check for 0 or a multiple of 11.' },
};

const NT_RECORDS: Record<string, { concept: string; ruleLatex: string; why: string }> = {
  't1:nt-zero-natural': { concept: 'Natural numbers', ruleLatex: '\\mathbb{N}=\\{1,2,3,\\dots\\}', why: 'Natural numbers are the counting numbers; they start at 1. Zero belongs to whole numbers, not natural numbers.' },
  't1:nt-integer-rational': { concept: 'Integers are rational', ruleLatex: 'n = \\frac{n}{1}', why: 'Any integer can be written with denominator 1, so every integer is a rational number.' },
  't1:nt-pi-rational': { concept: 'Irrational numbers', ruleLatex: '\\pi = 3.14159\\dots', why: 'Pi never terminates and never repeats, so it cannot be written as a fraction: it is irrational.' },
  't1:nt-sqrt2-irrational': { concept: 'Irrational numbers', ruleLatex: '\\sqrt{2}=1.414\\dots', why: 'The decimal of √2 never stops and never repeats, so √2 is irrational.' },
  't1:nt-rational-decimal': { concept: 'Rational decimals', ruleLatex: '\\frac{p}{q}', why: 'Dividing integers always produces a decimal that either stops or repeats a pattern.' },
  't1:nt-one-prime': { concept: 'Prime numbers', ruleLatex: '1 \\text{ has one factor}', why: 'A prime needs exactly two factors. The number 1 has only one factor, so it is neither prime nor composite.' },
  't1:nt-two-even-prime': { concept: 'Even primes', ruleLatex: '2 \\text{ is prime}', why: 'Every even number above 2 divides by 2, so it is composite. Only 2 is both even and prime.' },
  't1:nt-primes-odd': { concept: 'Odd primes', ruleLatex: '2 \\text{ is even and prime}', why: '2 is prime and even, so the word “all” makes the claim false.' },
  't1:nt-coprime-prime': { concept: 'Co-prime numbers', ruleLatex: '\\text{HCF}(a,b)=1', why: 'Co-prime only means the HCF is 1. Composite numbers such as 8 and 15 can still be co-prime.' },
  't1:nt-8-15-coprime': { concept: 'Co-prime numbers', ruleLatex: '\\text{HCF}(8,15)=1', why: 'Factors of 8 are 1, 2, 4, 8 and factors of 15 are 1, 3, 5, 15. The only shared factor is 1.' },
  't1:nt-twin-gap': { concept: 'Twin primes', ruleLatex: 'b - a = 2', why: 'Twin primes are prime numbers that differ by exactly 2, such as 3 and 5.' },
  't1:nt-11-13-twin': { concept: 'Twin primes', ruleLatex: '13 - 11 = 2', why: '11 and 13 are both prime and differ by 2, so they form a twin-prime pair.' },
  't1:nt-hcf-lcm-sum': { concept: 'HCF × LCM Golden Rule', ruleLatex: '\\text{HCF}(A,B)\\times\\text{LCM}(A,B)=A\\times B', why: 'The Golden Rule multiplies A and B, not their sum. HCF × LCM equals the product A × B.' },
  't1:nt-composite-factors': { concept: 'Composite numbers', ruleLatex: '\\text{more than two factors}', why: 'A composite number has at least one factor besides 1 and itself, giving three or more factors in total.' },
  't1:nt-irrational-terminate': { concept: 'Irrational decimals', ruleLatex: '\\text{never stops, never repeats}', why: 'Irrational decimals never terminate and never repeat. A terminating decimal is always rational.' },
  't1:nt-real-combined': { concept: 'Real numbers', ruleLatex: '\\mathbb{R}=\\mathbb{Q}\\cup\\text{Irrational}', why: 'The real numbers are exactly the rational numbers together with the irrational numbers.' },
};

function finalAnswer(card: Card): HintLine {
  if (card.game === 'slicer' && !card.bucketsLatex && card.buckets[card.answerIndex]) {
    return { text: card.buckets[card.answerIndex] };
  }
  return { latex: card.answerLatex };
}

function plainAnswer(card: Card): string {
  const line = finalAnswer(card);
  return line.text ?? card.answerLatex;
}

function refSection(refId: string): ReferenceSection | undefined {
  return REFERENCE_BY_ID.get(refId) ?? REFERENCE_BY_ID.get(refId.replace(/-\d+$/, ''));
}

function compact(latex: string): string {
  return latex.replace(/\s+/g, '');
}

function findEntryForCard(card: Card): ReferenceEntry | undefined {
  const section = refSection(card.refId);
  if (!section) return undefined;
  if (section.entries.length === 1) return section.entries[0];
  const answer = compact(card.answerLatex);
  const byAnswer = section.entries.find((entry) => {
    if (entry.latex && compact(entry.latex) === answer) return true;
    return (entry.formulas ?? []).some((f) => compact(f) === answer);
  });
  if (byAnswer) return byAnswer;
  const numeric = /-(\d+)$/.exec(card.refId);
  if (numeric) {
    const idx = Number(numeric[1]) - 1;
    const sectionIsNumbered = /^t3-exp$/.test(section.id) && card.refId.startsWith('t3-exp-');
    const identityIsNumbered = /^t5-identities$/.test(section.id) && /^t5:identity-\d+$/.test(card.id);
    if ((sectionIsNumbered || identityIsNumbered) && idx >= 0 && idx < section.entries.length) return section.entries[idx];
  }
  const slots = card.game === 'forge' ? card.slots : [];
  const bySlot = section.entries.find((entry) => {
    const hay = [entry.latex ?? '', ...(entry.formulas ?? [])].map(compact).join('|');
    return slots.length > 0 && slots.every((slot) => hay.includes(compact(slot)));
  });
  return bySlot;
}

function refRuleLatex(card: Card): string | undefined {
  const section = refSection(card.refId);
  const entry = findEntryForCard(card);
  if (entry?.latex) return entry.latex;
  if (entry?.formulas?.length) return entry.formulas[0];
  const first = section?.entries.find((e) => e.latex || (e.formulas && e.formulas.length > 0));
  return first?.latex ?? first?.formulas?.[0];
}

// ---------------------------------------------------------------------------
// Family handlers
// ---------------------------------------------------------------------------
function tablesHint(card: Card): CardHint | null {
  const m = /^mul:(\d+)x(\d+)$/.exec(card.id);
  if (!m) return null;
  const a = Number(m[1]);
  const b = Number(m[2]);
  const product = a * b;
  const reverse = card.game === 'blitz' && card.promptLatex.includes('\\div');
  if (reverse) {
    return {
      concept: 'Division as the inverse of multiplication',
      ruleLatex: `${a} \\times ? = ${product} \\;\\Rightarrow\\; ? = ${product} \\div ${a}` ,
      method: [
        `Read the dividend ${product} and the known factor ${a}.`,
        `Ask: ${a} × which number gives ${product}?`,
        'Say the matching table fact and multiply back to check.',
      ],
      solution: [
        { text: `The question asks ${product} ÷ ${a}.` },
        { text: `Think of the related multiplication: ${a} × ? = ${product}.` },
        { latex: `${a} \\times ${b} = ${product}` },
        { text: `Since ${a} × ${b} = ${product}, the missing factor is ${b}.` },
      ],
      finalAnswer: { latex: `${b}` },
      shortcut: card.shortcut,
    };
  }
  const method: string[] = [
    `Read the two factors: ${a} and ${b}.`,
    a >= 11 ? `Split ${a} into 10 + ${a - 10} so the multiplication is easier.` : `Use a nearby anchor fact in the ${a} times table.`,
    'Multiply each part, then add the partial products.',
  ];
  const solution: HintLine[] = [];
  if (a >= 11) {
    solution.push({ text: `Split ${a} into 10 + ${a - 10}.` });
    solution.push({ latex: `10 \\times ${b} = ${10 * b}` });
    solution.push({ latex: `${a - 10} \\times ${b} = ${(a - 10) * b}` });
    solution.push({ latex: `${10 * b} + ${(a - 10) * b} = ${product}` });
  } else if (b === 9) {
    solution.push({ text: `Use 9 = 10 − 1: ${a} × 9 = ${a} × 10 − ${a}.` });
    solution.push({ latex: `${a} \\times 10 = ${a * 10}` });
    solution.push({ latex: `${a * 10} - ${a} = ${product}` });
  } else if (b === 5) {
    solution.push({ text: `Use 5 = 10 ÷ 2: ${a} × 5 = (${a} × 10) ÷ 2.` });
    solution.push({ latex: `${a} \\times 10 = ${a * 10}` });
    solution.push({ latex: `${a * 10} \\div 2 = ${product}` });
  } else if (b === 1) {
    solution.push({ text: `1 group of ${a} is just ${a}.` });
    solution.push({ latex: `${a} \\times 1 = ${product}` });
  } else {
    solution.push({ text: `Start from the fact before it: ${a} × ${b - 1} = ${a * (b - 1)}.` });
    solution.push({ text: `Add one more group of ${a}.` });
    solution.push({ latex: `${a * (b - 1)} + ${a} = ${product}` });
  }
  let ruleLatex = `${a} \\times ${b} = ${a} \\times ${b - 1} + ${a}`;
  if (a >= 11) ruleLatex = `${a} \\times ${b} = (10 + ${a - 10}) \\times ${b}`;
  else if (b === 9) ruleLatex = `${a} \\times 9 = ${a} \\times 10 - ${a}`;
  else if (b === 5) ruleLatex = `${a} \\times 5 = (${a} \\times 10) \\div 2`;
  else if (b === 1) ruleLatex = `${a} \\times 1 = ${a}`;
  return {
    concept: `Multiplication table of ${a}`,
    ruleLatex,
    method,
    solution,
    finalAnswer: { latex: `${product}` },
    shortcut: card.shortcut,
  };
}

function primeHint(card: Card): CardHint | null {
  const m = /^prime:(\d+)$/.exec(card.id);
  if (!m) return null;
  const n = Number(m[1]);
  if (n === 1) {
    return {
      concept: 'Prime or composite? (the number 1)',
      ruleLatex: '1 \\text{ has only one factor: } 1',
      method: ['A prime has exactly two factors: 1 and itself.', 'A composite has more than two factors.', 'Count the factors of the number and compare.'],
      solution: [{ text: 'Factors of 1: only the number 1.' }, { text: 'One factor is not two factors and not more than two.' }, { text: 'So 1 is neither prime nor composite.' }],
      finalAnswer: { text: 'NEITHER' },
      shortcut: card.shortcut,
    };
  }
  let factor = 0;
  for (let d = 2; d * d <= n; d += 1) {
    if (n % d === 0) {
      factor = d;
      break;
    }
  }
  const root = Math.floor(Math.sqrt(n));
  const tests: number[] = [];
  for (let d = 2; d <= root; d += 1) {
    let prime = true;
    for (let k = 2; k * k <= d; k += 1) if (d % k === 0) prime = false;
    if (prime) tests.push(d);
  }
  if (factor === 0) {
    return {
      concept: 'Prime test (trial division)',
      ruleLatex: `\\text{Test primes } p \\le \\sqrt{${n}}`,
      method: ['Check that the number is greater than 1.', `List the primes up to √${n}.`, 'If none of them divide the number exactly, it is prime.'],
      solution: [
        { text: `√${n} ≈ ${Math.sqrt(n).toFixed(1)}, so test the primes up to ${root}: ${tests.length ? tests.join(', ') : 'none'}.` },
        ...tests.slice(0, 4).map((d) => ({ latex: `${n} \\div ${d} \\text{ leaves remainder } ${n % d}` })),
        { text: `No prime up to √${n} divides ${n} exactly.` },
        { text: `${n} has only the factors 1 and ${n}, so it is prime.` },
      ],
      finalAnswer: { text: 'PRIME' },
      shortcut: card.shortcut,
    };
  }
  return {
    concept: 'Prime test (trial division)',
    ruleLatex: `${n} = ${factor} \\times ${n / factor}`,
    method: ['Try dividing the number by primes 2, 3, 5, 7 …', 'Stop as soon as one divides exactly.', 'A factor besides 1 and itself makes the number composite.'],
    solution: [
      { latex: `${n} \\div ${factor} = ${n / factor}` },
      { latex: `${n} = ${factor} \\times ${n / factor}` },
      { text: `So ${n} has a factor besides 1 and itself (${factor}).` },
      { text: `Therefore ${n} is composite.` },
    ],
    finalAnswer: { text: 'COMPOSITE' },
    shortcut: card.shortcut,
  };
}

function squareHint(card: Card): CardHint | null {
  const m = /^sq:(\d+)$/.exec(card.id);
  if (!m) return null;
  const textPrompt = card.game === 'blitz' ? /(?:^|\s)(\d+)\^2 = \?/.exec(card.promptLatex) : null;
  const n = textPrompt ? Number(textPrompt[1]) : Number(m[1]);
  const sq = n * n;
  let method: string[];
  const solution: HintLine[] = [];
  if (n <= 10) {
    method = ['Recall the multiplication table fact.', 'Multiply the number by itself.', 'Check the last digit against the square pattern (1, 4, 9, 6, 5 …).'];
    solution.push({ text: `${n}² means ${n} × ${n}.` }, { latex: `${n} \\times ${n} = ${sq}` });
  } else if (n % 10 === 5) {
    const tens = Math.floor(n / 10);
    method = ['Write the number as tens and 5.', 'Multiply tens × (tens + 1).', 'Append 25 to that product.'];
    solution.push({ text: `Tens digit ${tens} × next digit ${tens + 1} = ${tens * (tens + 1)}.` }, { text: `Append 25 → ${sq}.` });
  } else if (n >= 11 && n <= 19) {
    const d = n - 10;
    method = [`Write ${n} as 10 + ${d}.`, 'Expand (10 + d)² = 100 + 20d + d².', 'Add the three parts.'];
    solution.push({ latex: `(10+${d})^2 = 100 + ${20 * d} + ${d * d}` }, { latex: `100 + ${20 * d} + ${d * d} = ${sq}` });
  } else if (n >= 21 && n <= 25) {
    const d = n - 20;
    method = [`Write ${n} as 20 + ${d}.`, 'Expand (20 + d)² = 400 + 40d + d².', 'Add the three parts.'];
    solution.push({ latex: `(20+${d})^2 = 400 + ${40 * d} + ${d * d}` }, { latex: `400 + ${40 * d} + ${d * d} = ${sq}` });
  } else if (n >= 26 && n <= 29) {
    const d = 30 - n;
    method = [`Write ${n} as 30 − ${d}.`, 'Expand (30 − d)² = 900 − 60d + d².', 'Work out the three parts and combine.'];
    solution.push({ latex: `(30-${d})^2 = 900 - ${60 * d} + ${d * d}` }, { latex: `900 - ${60 * d} + ${d * d} = ${sq}` });
  } else {
    method = ['Write 30 as 3 × 10.', 'Square 3 and square 10 separately.', 'Multiply the two squares.'];
    solution.push({ latex: `30^2 = 3^2 \\times 10^2` }, { latex: `9 \\times 100 = ${sq}` });
  }
  return { concept: `Square of ${n}`, ruleLatex: `${n}^2 = ${n} \\times ${n}`, method, solution, finalAnswer: { latex: `${sq}` }, shortcut: card.shortcut };
}

function cubeHint(card: Card): CardHint | null {
  const m = /^cube:(\d+)$/.exec(card.id);
  if (!m) return null;
  const prompt = card.game === 'blitz' ? /(\d+)\^3 = \?/.exec(card.promptLatex) : null;
  const n = prompt ? Number(prompt[1]) : Number(m[1]);
  return {
    concept: `Cube of ${n}`,
    ruleLatex: `${n}^3 = ${n}^2 \\times ${n}`,
    method: ['Square the number first.', 'Multiply that square by the number once more.', 'Check the answer with the cube of a nearby number.'],
    solution: [
      { latex: `${n}^2 = ${n * n}` },
      { latex: `${n * n} \\times ${n} = ${n * n * n}` },
    ],
    finalAnswer: { latex: `${n * n * n}` },
    shortcut: card.shortcut,
  };
}

const ROOT_BENCH: Record<number, string> = { 2: '1.414', 3: '1.732', 5: '2.236', 6: '2.449', 7: '2.646', 8: '2.828', 10: '3.162' };

function rootHint(card: Card): CardHint | null {
  const m = /^root:(\d+)$/.exec(card.id);
  if (!m) return null;
  const n = Number(m[1]);
  const value = ROOT_BENCH[n] ?? card.answerLatex;
  const lo = Math.floor(Math.sqrt(n));
  const hi = lo * lo === n ? lo : lo + 1;
  const solution: HintLine[] = [];
  if (n === 8) {
    solution.push({ latex: `\\sqrt{8} = \\sqrt{4 \\times 2} = 2\\sqrt{2}` }, { latex: `2 \\times 1.414 = 2.828` });
  } else {
    solution.push({ text: `${n} lies between ${lo * lo} and ${hi * hi}, so √${n} lies between ${lo} and ${hi}.` });
    solution.push({ latex: `${value}^2 \\approx ${(Number(value) ** 2).toFixed(3)}` });
    solution.push({ text: `So √${n} ≈ ${value}.` });
  }
  return {
    concept: `Square root of ${n}`,
    ruleLatex: `\\sqrt{${n}} \\approx ?`,
    method: ['Find the perfect squares on either side of the number.', 'Estimate where the root sits between them.', 'Pick the matching benchmark and square it to check.'],
    solution,
    finalAnswer: { latex: card.answerLatex },
    shortcut: card.shortcut,
  };
}

function fractionHint(card: Card): CardHint | null {
  const m = /^frac:(\d+)\/(\d+)$/.exec(card.id);
  if (!m) return null;
  const p = Number(m[1]);
  const q = Number(m[2]);
  const pct = /([\d.]+)\\%/.exec(card.answerLatex)?.[1] ?? String(Math.round((p / q) * 10000) / 100);
  const decimal = p / q;
  return {
    concept: 'Fraction to percentage',
    ruleLatex: `\\frac{${p}}{${q}} \\times 100`,
    method: ['Divide the numerator by the denominator to get a decimal.', 'Multiply the decimal by 100 to make a percentage.', 'Round to 2 decimal places when the decimal repeats.'],
    solution: [
      { latex: `${p} \\div ${q} = ${decimal.toFixed(4)}` },
      { latex: `${decimal.toFixed(4)} \\times 100 = ${pct}\\%` },
      ...(p > 1 ? [{ text: `Shortcut: ${p}/${q} = ${p} × (1/${q}) = ${p} × ${(100 / q).toFixed(2)}% = ${pct}%.` }] : [{ text: `Memory anchor: 1/${q} = ${pct}%.` }]),
    ],
    finalAnswer: { latex: card.answerLatex },
    shortcut: card.shortcut,
  };
}

function divRuleHint(card: Card): CardHint | null {
  const m = /^t1:div-rule-(\d+)$/.exec(card.id);
  if (!m) return null;
  const d = Number(m[1]);
  const rule = DIV_RULES[d];
  if (!rule) return null;
  return {
    concept: `Divisibility rule for ${d}`,
    ruleLatex: rule.rule,
    method: [`Focus on the divisor ${d}.`, rule.method, 'Choose the option that states that test exactly.'],
    solution: [
      { text: `Divisor under test: ${d}.` },
      { latex: rule.rule },
      { text: card.shortcut.replace(/^Rule of \d+:\s*/, 'Worked check: ') },
      { text: 'Match that test to the highlighted option.' },
    ],
    finalAnswer: { latex: card.answerLatex },
    shortcut: card.shortcut,
  };
}

function digitSum(n: number): number {
  return String(n)
    .split('')
    .reduce((acc, ch) => acc + Number(ch), 0);
}

function divApplyHint(card: Card): CardHint | null {
  if (!card.id.startsWith('t1:div-apply-')) return null;
  const m = /^Is ([\d,]+) divisible by (\d+)\?$/.exec(card.game === 'slicer' ? card.promptText ?? '' : '');
  if (!m) return null;
  const n = Number(m[1].replace(/,/g, ''));
  const d = Number(m[2]);
  const rule = DIV_RULES[d];
  if (!rule) return null;
  const digits = String(n).split('').map(Number);
  const yes = card.game === 'slicer' && card.buckets[card.answerIndex] === 'YES';
  let check: string[] = [];
  if (d === 2) check = [`Last digit is ${digits[digits.length - 1]}: ${digits[digits.length - 1] % 2 === 0 ? 'even → YES' : 'odd → NO'}.`];
  else if (d === 5) check = [`Last digit is ${digits[digits.length - 1]}: ${digits[digits.length - 1] === 0 || digits[digits.length - 1] === 5 ? '0 or 5 → YES' : 'not 0 or 5 → NO'}.`];
  else if (d === 10) check = [`Last digit is ${digits[digits.length - 1]}: ${digits[digits.length - 1] === 0 ? '0 → YES' : 'not 0 → NO'}.`];
  else if (d === 3 || d === 9) {
    const sum = digitSum(n);
    check = [`Digit sum: ${digits.join(' + ')} = ${sum}.`, `${sum} ÷ ${d} leaves remainder ${sum % d} → ${sum % d === 0 ? 'YES' : 'NO'}.`];
  } else if (d === 4) {
    const last2 = n % 100;
    check = [`Last two digits: ${String(last2).padStart(2, '0')}.`, `${last2} ÷ 4 leaves remainder ${last2 % 4} → ${last2 % 4 === 0 ? 'YES' : 'NO'}.`];
  } else if (d === 8) {
    const last3 = n % 1000;
    check = [`Last three digits: ${String(last3).padStart(3, '0')}.`, `${last3} ÷ 8 leaves remainder ${last3 % 8} → ${last3 % 8 === 0 ? 'YES' : 'NO'}.`];
  } else if (d === 6) {
    const last = digits[digits.length - 1];
    const sum = digitSum(n);
    check = [`Rule of 2: last digit ${last} is ${last % 2 === 0 ? 'even → passes' : 'odd → fails'}.`, `Rule of 3: digit sum = ${sum}, remainder ${sum % 3} → ${sum % 3 === 0 ? 'passes' : 'fails'}.`, `Both must pass → ${yes ? 'YES' : 'NO'}.`];
  } else if (d === 7) {
    const last = digits[digits.length - 1];
    const rest = Math.floor(n / 10);
    const result = rest - 2 * last;
    check = [`Split ${n} into rest ${rest} and last digit ${last}.`, `${rest} − 2×${last} = ${result}.`, `${result} ÷ 7 leaves remainder ${((result % 7) + 7) % 7} → ${result % 7 === 0 ? 'YES' : 'NO'}.`];
  } else if (d === 11) {
    const odd = digits.filter((_, i) => i % 2 === 0).reduce((a, b) => a + b, 0);
    const even = digits.filter((_, i) => i % 2 === 1).reduce((a, b) => a + b, 0);
    const diff = odd - even;
    check = [`Odd-position sum: ${odd}; even-position sum: ${even}.`, `Difference: ${odd} − ${even} = ${diff}.`, `${Math.abs(diff)} ÷ 11 leaves remainder ${Math.abs(diff) % 11} → ${diff % 11 === 0 ? 'YES' : 'NO'}.`];
  }
  return {
    concept: `Divisibility by ${d}`,
    ruleLatex: rule.rule,
    method: [`Read the number ${n} and the divisor ${d}.`, rule.method, 'State YES if the test passes, otherwise NO.'],
    solution: [
      { text: `Question: Is ${m[1]} divisible by ${d}?` },
      ...check.map((text) => ({ text })),
      { text: `So ${n} is ${yes ? '' : 'not '}divisible by ${d}.` },
    ],
    finalAnswer: { text: plainAnswer(card) },
    shortcut: card.shortcut,
  };
}

function numberTypeHint(card: Card): CardHint | null {
  const record = NT_RECORDS[card.id];
  if (!record) return null;
  const statement = card.game === 'slicer' ? card.promptText ?? '' : '';
  return {
    concept: record.concept,
    ruleLatex: record.ruleLatex,
    method: ['Read the statement carefully and note the exact words.', 'Recall the definition or rule for the concept named above.', 'Test the statement against that definition and choose TRUE or FALSE.'],
    solution: [
      { text: `Statement: “${statement}”` },
      { text: record.why },
      { text: `Check: ${card.shortcut}` },
      { text: `So the statement is ${plainAnswer(card)}.` },
    ],
    finalAnswer: { text: plainAnswer(card) },
    shortcut: card.shortcut,
  };
}

function unitsHint(card: Card): CardHint | null {
  if (!card.id.startsWith('t9:') || card.refId !== 't9-units' || card.game === 'forge') return null;
  const prompt = card.game === 'blitz' ? card.promptLatex : '';
  const answerText =
    card.game === 'blitz' ? (card.mode === 'pad' ? card.answerText : card.choices[card.answerIndex]) : '';
  const plain = card.game === 'slicer' ? plainAnswer(card) : answerText;

  if (card.id.startsWith('t9:speed-')) {
    const n = Number((/^\s*(\d+)/.exec(prompt)?.[1] ?? '0').toString());
    const toMs = prompt.includes('km/hr');
    const factor = toMs ? '\\frac{5}{18}' : '\\frac{18}{5}';
    const value = toMs ? (n * 5) / 18 : (n *18) / 5;
    const rule = toMs ? '\\text{km/hr} \\times \\frac{5}{18} = \\text{m/s}' : '\\text{m/s} \\times \\frac{18}{5} = \\text{km/hr}';
    return {
      concept: toMs ? 'Speed: km/hr → m/s' : 'Speed: m/s → km/hr',
      ruleLatex: rule,
      method: [
        'Decide which unit you are changing from and which unit you want.',
        toMs ? 'Multiply by 5/18 because 1 km/hr = 1000/3600 m/s = 5/18 m/s.' : 'Multiply by 18/5 because 1 m/s = 3600/1000 km/hr = 18/5 km/hr.',
        `Multiply ${n} by the factor and simplify the fraction.`,
      ],
      solution: [
        { latex: prompt },
        { text: `Conversion factor: ${toMs ? '× 5/18' : '× 18/5'}.` },
        { latex: `${card.answerLatex} \\text{ comes from } ${n} \\times ${factor}` },
        { text: `So ${n} ${toMs ? 'km/hr' : 'm/s'} = ${value} ${toMs ? 'm/s' : 'km/hr'}.` },
      ],
      finalAnswer: { latex: card.answerLatex },
      shortcut: card.shortcut,
    };
  }

  const latexAnswer = answerText.replace(/,/g, '{,}');
  const ruleLatex = prompt.replace('?', latexAnswer);
  return {
    concept: 'Measurement conversion',
    ruleLatex,
    method: [
      'Identify the starting unit and the target unit in the question.',
      'Recall the exact conversion fact that links those two units.',
      'Apply the factor and keep the unit with the number.',
    ],
    solution: [
      { latex: prompt },
      { text: `Conversion fact: ${card.shortcut}` },
      { latex: ruleLatex },
      { text: `So the missing value is ${plain}.` },
    ],
    finalAnswer: finalAnswer(card),
    shortcut: card.shortcut,
  };
}

const ANGLE_RULES: Record<string, { name: string; rule: string; test: (deg: number) => string }> = {
  ACUTE: { name: 'Acute angle', rule: '0^\\circ < \\theta < 90^\\circ', test: (d) => `0° < ${d}° < 90°, so the angle is acute.` },
  RIGHT: { name: 'Right angle', rule: '\\theta = 90^\\circ', test: (d) => `${d}° is exactly 90°, so the angle is right.` },
  OBTUSE: { name: 'Obtuse angle', rule: '90^\\circ < \\theta < 180^\\circ', test: (d) => `90° < ${d}° < 180°, so the angle is obtuse.` },
  STRAIGHT: { name: 'Straight angle', rule: '\\theta = 180^\\circ', test: (d) => `${d}° is exactly 180°, so the angle is straight.` },
  REFLEX: { name: 'Reflex angle', rule: '180^\\circ < \\theta < 360^\\circ', test: (d) => `180° < ${d}° < 360°, so the angle is reflex.` },
  FULL: { name: 'Full angle', rule: '\\theta = 360^\\circ', test: (d) => `${d}° is exactly 360°, so the angle is a full turn.` },
};

const TRANSVERSAL_RULES: Record<string, { name: string; rule: string; relation: string }> = {
  X: { name: 'Vertically opposite angles (X-shape)', rule: '\\angle a = \\angle b', relation: 'equal' },
  Z: { name: 'Alternate interior angles (Z-shape)', rule: '\\angle a = \\angle b', relation: 'equal' },
  F: { name: 'Corresponding angles (F-shape)', rule: '\\angle a = \\angle b', relation: 'equal' },
  C: { name: 'Co-interior angles (C-shape)', rule: '\\angle a + \\angle b = 180^\\circ', relation: 'supplementary' },
};

function geometryHint(card: Card): CardHint | null {
  if (card.topicId !== 'T10' || card.refId !== 't10-angles') return null;

  const angle = /^t10:angle-(\d+)$/.exec(card.id);
  if (angle && card.game === 'slicer') {
    const deg = Number(angle[1]);
    const label = card.buckets[card.answerIndex];
    const info = ANGLE_RULES[label];
    if (!info) return null;
    return {
      concept: info.name,
      ruleLatex: info.rule,
      method: [
        `Read the angle size shown in the diagram: ${deg}°.`,
        'Compare it with the boundary angles 90°, 180° and 360°.',
        'Choose the matching angle type from the baskets.',
      ],
      solution: [
        { text: `The diagram shows an angle of ${deg}°.` },
        { text: info.test(deg) },
        { latex: info.rule },
        { text: `So the correct basket is ${label}.` },
      ],
      finalAnswer: { text: label },
      shortcut: card.shortcut,
    };
  }

  const pair = /^t10:(complement|supplement)-(\d+)$/.exec(card.id);
  if (pair && card.game === 'blitz' && card.mode === 'pad') {
    const deg = Number(pair[2]);
    const isComp = pair[1] === 'complement';
    const total = isComp ? 90 : 180;
    const result = total - deg;
    return {
      concept: isComp ? 'Complementary angles' : 'Supplementary angles',
      ruleLatex: isComp ? '\\theta + (90^\\circ - \\theta) = 90^\\circ' : '\\theta + (180^\\circ - \\theta) = 180^\\circ',
      method: [
        isComp ? 'Remember: complementary angles add up to 90°.' : 'Remember: supplementary angles add up to 180°.',
        `Start from ${total}° and subtract the given angle ${deg}°.`,
        'Check that the two angles add back to the total.',
      ],
      solution: [
        { text: `The question gives an angle of ${deg}° and asks for its ${isComp ? 'complement' : 'supplement'}.` },
        { latex: `${total}^\\circ - ${deg}^\\circ = ${result}^\\circ` },
        { text: `Check: ${deg}° + ${result}° = ${total}°.` },
        { text: `So the answer is ${result}°.` },
      ],
      finalAnswer: finalAnswer(card),
      shortcut: card.shortcut,
    };
  }

  const trans = /^t10:transversal-([XZFC])$/.exec(card.id);
  if (trans && card.game === 'slicer') {
    const shape = trans[1];
    const info = TRANSVERSAL_RULES[shape];
    const label = card.buckets[card.answerIndex];
    return {
      concept: info.name,
      ruleLatex: info.rule,
      method: [
        'Trace the two marked angles in the diagram.',
        `They form a ${shape}-shape, so use the ${info.name.toLowerCase()} rule.`,
        `Decide whether the angles are ${info.relation}: choose ${label}.`,
      ],
      solution: [
        { text: 'A transversal cuts across two parallel lines and marks two angles.' },
        { text: `The marked pair makes a ${shape}-shape: ${info.name.toLowerCase()}.` },
        { latex: info.rule },
        { text: `So the two marked angles are ${info.relation} → ${label}.` },
      ],
      finalAnswer: { text: label },
      shortcut: card.shortcut,
    };
  }

  return null;
}

function genericHint(card: Card): CardHint {
  const section = refSection(card.refId);
  const entry = findEntryForCard(card);
  const topic = TOPIC_BY_ID[card.topicId];
  const concept = entry?.title ?? section?.title ?? topic?.title ?? 'Math rule';
  const ruleLatex =
    card.ruleLatex ??
    (card.game === 'forge' ? card.answerLatex : undefined) ??
    entry?.latex ??
    entry?.formulas?.[0] ??
    refRuleLatex(card);
  const shortcut = card.shortcut;
  const solution: HintLine[] = [];

  if (card.game === 'blitz') {
    solution.push({ latex: card.promptLatex });
    solution.push({ text: `Rule: ${shortcut}` });
    if (card.mode === 'choice') {
      solution.push({ latex: card.answerLatex });
      solution.push({ text: 'That matches the highlighted option at the bottom of this hint.' });
    } else {
      solution.push({ text: `Work out the value and stamp ${card.answerText}${card.unit ? ` ${card.unit}` : ''}.` });
    }
    return {
      concept,
      ...(ruleLatex ? { ruleLatex } : {}),
      method: ['Read the question and name the rule it tests.', 'Substitute the given numbers into that rule.', 'Simplify step by step and check the final value.'],
      solution,
      finalAnswer: finalAnswer(card),
      shortcut,
    };
  }

  if (card.game === 'forge') {
    solution.push({ text: `Goal: complete the rule “${entry?.title ?? concept}”.` });
    solution.push({ text: `Worked walk-through: ${shortcut}` });
    solution.push({ latex: card.answerLatex });
    solution.push({ text: 'Snap the tile(s) that make the completed rule read exactly like the highlighted formula.' });
    return {
      concept,
      ...(ruleLatex ? { ruleLatex } : {}),
      method: ['Read the incomplete formula and the symbols on each side of the gap.', 'Recall the matching identity or law named above.', 'Choose the tile(s) that make both sides equal, then read the whole rule to check.'],
      solution,
      finalAnswer: finalAnswer(card),
      shortcut,
    };
  }

  const question = card.promptText ?? entry?.title ?? concept;
  solution.push({ text: `Question: ${question}` });
  if (card.promptLatex) solution.push({ latex: card.promptLatex });
  solution.push({ text: `Rule in action: ${shortcut}` });
  solution.push({
    text: finalAnswer(card).text
      ? `So the correct basket is ${finalAnswer(card).text}.`
      : 'So the correct basket is the highlighted answer at the bottom of this hint.',
  });
  return {
    concept,
    ...(ruleLatex ? { ruleLatex } : {}),
    method: ['Read the prompt and spot what kind of object or number you have.', 'Recall the matching rule or definition named above.', 'Apply the rule to this exact case and choose the matching basket.'],
    solution,
    finalAnswer: finalAnswer(card),
    shortcut,
  };
}

/** Build a full, tailored step-by-step hint for any drill card. */
export function hintFor(card: Card): CardHint {
  return (
    tablesHint(card) ??
    primeHint(card) ??
    squareHint(card) ??
    cubeHint(card) ??
    rootHint(card) ??
    fractionHint(card) ??
    divRuleHint(card) ??
    divApplyHint(card) ??
    numberTypeHint(card) ??
    unitsHint(card) ??
    geometryHint(card) ??
    genericHint(card)
  );
}

/** True when a hint has every required section filled in. */
export function isCompleteHint(hint: CardHint): boolean {
  const lineOk = (line: HintLine | undefined): boolean => Boolean(line && ((line.text && line.text.trim().length > 0) || (line.latex && line.latex.trim().length > 0)));
  return (
    hint.concept.trim().length > 0 &&
    hint.method.length >= 2 &&
    hint.method.every((step) => step.trim().length > 0) &&
    hint.solution.length >= 2 &&
    hint.solution.every(lineOk) &&
    lineOk(hint.finalAnswer) &&
    hint.shortcut.trim().length > 0
  );
}

/** All reference sections (used by tests to cross-check hints against the book). */
export const HINT_REFERENCE_SECTIONS = REFERENCE_SECTIONS;
