import type { ReferenceEntry, ReferenceSection } from './reference-types';

function tableEntry(a: number): ReferenceEntry {
  const cells = Array.from({ length: 10 }, (_, i) => `${a}×${i + 1}=${a * (i + 1)}`);
  let shortcut: string;
  if (a === 1) shortcut = '1 times any number is that number.';
  else if (a === 2) shortcut = 'Double the other number.';
  else if (a === 5) shortcut = 'Half of the 10 times table: multiply by 10, then divide by 2.';
  else if (a === 9) shortcut = '10 times the number minus the number.';
  else if (a === 10) shortcut = 'Append a zero to the other number.';
  else if (a === 11) shortcut = '10 times the number plus 1 times the number.';
  else if (a > 10) shortcut = `Split ${a} into 10 + ${a - 10}: add 10×b and ${a - 10}×b.`;
  else shortcut = `Add ${a} at each step; anchor on ${a} × 5 = ${a * 5}.`;
  return {
    title: `${a} times table`,
    cells,
    note: `Multiplication table of ${a} from ${a}×1 to ${a}×10.`,
    explanation: `The ${a} times table lists every multiple of ${a} from ${a}×1 to ${a}×10. Each step adds ${a}, so you can skip-count forward to a bigger fact or backward to a smaller one. Use it for multiplication, division and fraction work.`,
    example: [
      `${a} × 4 = ${a * 4}: skip-count ${a}, ${a * 2}, ${a * 3}, ${a * 4}.`,
      `${a} × 6 = ${a * 6}: start at ${a} × 5 = ${a * 5}, then add ${a}.`,
      `${a} × 9 = ${a * 9}: start at ${a} × 10 = ${a * 10}, then subtract ${a}.`,
    ],
    shortcut,
  };
}

export const bookData1: ReferenceSection[] = [
  {
    id: 'tables',
    topicId: 'P0',
    title: 'Multiplication Tables 1–20',
    entries: Array.from({ length: 20 }, (_, i) => tableEntry(i + 1)),
  },
  {
    id: 't1-number-types',
    topicId: 'T1',
    title: 'Number Types & HCF/LCM',
    entries: [
      {
        title: 'Natural numbers',
        latex: '\\mathbb{N} = \\{1, 2, 3, 4, \\dots\\}',
        note: 'Counting numbers starting at 1.',
        explanation: 'Natural numbers are the counting numbers you use to count objects. They start at 1 and have no zero, no fractions and no negatives.',
        example: ['Count apples: 1, 2, 3, 4, 5.', '3 is natural because you can count 3 objects.', '0 is not natural: there is nothing to count.'],
        shortcut: 'Natural = counting numbers (1, 2, 3 …).',
      },
      {
        title: 'Whole numbers',
        latex: '\\mathbb{W} = \\{0, 1, 2, 3, 4, \\dots\\}',
        note: 'Natural numbers plus zero.',
        explanation: 'Whole numbers are the natural numbers with zero added. Zero shows an empty amount, such as no books left on the desk.',
        example: ['Start with the naturals: 1, 2, 3, 4.', 'Add 0 to the set: 0, 1, 2, 3, 4.', 'So 0 is a whole number, but 0 is not natural.'],
        shortcut: 'Whole = natural + 0.',
      },
      {
        title: 'Integers',
        latex: '\\mathbb{Z} = \\{\\dots, -3, -2, -1, 0, 1, 2, 3, \\dots\\}',
        note: 'Positive and negative whole numbers with zero.',
        explanation: 'Integers include positive whole numbers, zero and negative whole numbers. They are useful for temperature, bank balances and above/below sea level.',
        example: ['Temperature falls 3 degrees: −3 is an integer.', 'A bank balance of ₹0 uses the integer 0.', 'Halfway between 0 and 1 (0.5) is not an integer.'],
        shortcut: 'Integers = whole numbers with + and − signs.',
      },
      {
        title: 'Rational numbers',
        latex: '\\mathbb{Q} = \\frac{p}{q} \\quad (q \\ne 0)',
        note: 'Decimals terminate (0.25) or repeat (0.333…).',
        explanation: 'A rational number can be written as one integer divided by another non-zero integer. Its decimal form either stops or repeats a pattern.',
        example: ['Write 0.25 as 25/100 = 1/4, so it is rational.', 'Write 0.333… as 1/3, so it is rational.', 'Every integer n is rational because n = n/1.'],
        shortcut: 'Rational = ratio of two integers; decimals stop or repeat.',
      },
      {
        title: 'Irrational numbers',
        latex: '\\sqrt{2},\\ \\sqrt{3},\\ \\pi \\approx 3.14159\\dots',
        note: 'Non-terminating and non-repeating decimals.',
        explanation: 'Irrational numbers cannot be written as a simple fraction. Their decimals never stop and never fall into a repeating pattern.',
        example: ['√2 = 1.41421356… keeps going with no repeat.', 'π = 3.14159265… also never stops or repeats.', 'So neither √2 nor π is rational.'],
        shortcut: 'Irrational = never stops, never repeats.',
      },
      {
        title: 'Real numbers',
        latex: '\\mathbb{R} = \\mathbb{Q} \\cup \\text{Irrational}',
        note: 'Every number on the number line.',
        explanation: 'Real numbers are all rational and irrational numbers together. Every point on the number line is a real number, from negative to positive.',
        example: ['Rational numbers include 1/2, 0, 7 and 0.75.', 'Irrational numbers include √2 and π.', 'Together they fill the whole number line: that is ℝ.'],
        shortcut: 'Real = rational + irrational; the whole number line.',
      },
      {
        title: 'Prime & composite',
        formulas: ['\\text{prime: exactly 2 factors}', '\\text{composite: 3 or more factors}'],
        note: 'Prime: > 1 with exactly two factors. 1 is neither prime nor composite. 2 is the only even prime. Composite: > 1 with 3 or more factors.',
        explanation: 'A prime number is greater than 1 and divides only by 1 and itself. A composite number has a factor besides 1 and itself. The number 1 is a special case: it has only one factor, so it is neither.',
        example: ['13 divides only by 1 and 13 → prime.', '12 divides by 1, 2, 3, 4, 6, 12 → composite.', '1 has only the factor 1 → neither prime nor composite.'],
        shortcut: 'Two factors only = prime. More than two = composite. 1 = neither.',
      },
      {
        title: 'Co-prime & twin primes',
        formulas: ['\\text{HCF}(a,b)=1', '\\text{twin primes: } |p-q|=2'],
        note: 'Co-prime: HCF = 1, e.g. (8, 15), (9, 10). Twin primes differ by 2: (3, 5), (5, 7), (11, 13), (17, 19).',
        explanation: 'Two numbers are co-prime when they share no factor except 1; they do not have to be prime themselves. Twin primes are prime numbers that sit exactly 2 apart.',
        example: ['Factors of 8: 1, 2, 4, 8; factors of 15: 1, 3, 5, 15 → HCF = 1, so co-prime.', '9 and 10 share no factor except 1 → co-prime.', '11 and 13 are both prime and 13 − 11 = 2 → twin primes.'],
        shortcut: 'Co-prime = HCF 1. Twin primes = gap 2.',
      },
      {
        title: 'HCF × LCM Golden Rule',
        latex: '\\text{HCF}(A,B) \\times \\text{LCM}(A,B) = A \\times B',
        note: 'For any two numbers A and B.',
        explanation: 'For any pair of numbers, the highest common factor times the lowest common multiple equals the product of the two numbers. Use it to find LCM quickly when you already know HCF.',
        example: ['Take A = 12 and B = 18.', 'HCF(12, 18) = 6 and LCM(12, 18) = 36.', 'Check: 6 × 36 = 216 and 12 × 18 = 216. Rule holds.'],
        shortcut: 'HCF × LCM = product of the two numbers.',
      },
    ],
  },
  {
    id: 't1-prime-list',
    topicId: 'T1',
    title: 'All 25 Primes from 1 to 100',
    entries: [
      {
        title: 'Primes 2–19',
        cells: ['2', '3', '5', '7', '11', '13', '17', '19'],
        pills: true,
        note: 'The eight smallest primes: 2, 3, 5, 7, 11, 13, 17, 19.',
        explanation: 'These are the primes you meet first. 2 is the only even prime; every other prime is odd. They are the building blocks you test when checking larger numbers.',
        example: ['Test 17: primes up to √17 ≈ 4 are 2 and 3.', '17 is odd and 1 + 7 = 8 is not a multiple of 3.', 'No prime up to 4 divides 17, so 17 is prime.'],
        shortcut: 'Memorise 2, 3, 5, 7, 11, 13, 17, 19 as your first prime row.',
      },
      {
        title: 'Primes 23–47',
        cells: ['23', '29', '31', '37', '41', '43', '47'],
        pills: true,
        note: 'Primes from 23 to 47: 23, 29, 31, 37, 41, 43, 47.',
        explanation: 'In the 20s to 40s, watch for numbers that look prime but are not. Checking divisibility by 3, 7 and 11 removes the traps quickly.',
        example: ['Test 39: digit sum 3 + 9 = 12, divisible by 3 → 39 = 3 × 13, composite.', 'Test 41: √41 ≈ 6.4; not divisible by 2, 3 or 5 → 41 is prime.', 'So 41 is in the list and 39 is not.'],
        shortcut: '39 = 3 × 13; 49 = 7 × 7. Do not list them as prime.',
      },
      {
        title: 'Primes 53–71',
        cells: ['53', '59', '61', '67', '71'],
        pills: true,
        note: 'Primes from 53 to 71: 53, 59, 61, 67, 71.',
        explanation: 'To test a number in the 50s to 70s, check primes up to its square root (7 or 8). Any factor under the root must be 2, 3, 5 or 7.',
        example: ['Test 57: digit sum 5 + 7 = 12, divisible by 3 → 57 = 3 × 19, composite.', 'Test 59: not even, digit sum 14, does not end in 0 or 5, 59 ÷ 7 leaves 3 → prime.', 'So 59 is prime and 57 is a trap.'],
        shortcut: '57 = 3 × 19 is the classic trap here.',
      },
      {
        title: 'Primes 73–97',
        cells: ['73', '79', '83', '89', '97'],
        pills: true,
        note: 'Primes from 73 to 97 plus the traps 87 and 91.',
        explanation: 'Numbers near 100 need checks against 2, 3, 5 and 7. Two famous composite traps live here: 87 and 91 look prime but factor neatly.',
        example: ['Test 87: digit sum 15, divisible by 3 → 87 = 3 × 29, composite.', 'Test 91: 9 − 2×1 = 7, divisible by 7 → 91 = 7 × 13, composite.', 'Test 97: √97 ≈ 9.8; not divisible by 2, 3, 5 or 7 → prime.'],
        shortcut: '87 = 3 × 29 and 91 = 7 × 13. 97 is the largest prime under 100.',
      },
    ],
  },
  {
    id: 't1-div',
    topicId: 'T1',
    title: 'Divisibility Rules (2 to 11)',
    entries: [
      {
        title: 'Divisible by 2',
        latex: '\\text{last digit} \\in \\{0, 2, 4, 6, 8\\}',
        note: 'Last digit is even: 0, 2, 4, 6, 8.',
        explanation: 'A number is divisible by 2 when its units digit is even. You only need to look at the last digit, not the whole number.',
        example: ['Check 3,478: last digit is 8, which is even.', '8 ÷ 2 = 4 exactly.', 'So 3,478 is divisible by 2.'],
        shortcut: 'Even last digit = divisible by 2.',
      },
      {
        title: 'Divisible by 3',
        latex: '\\text{digit sum} \\equiv 0 \\pmod{3}',
        note: 'Sum of digits is divisible by 3 (543 → 12).',
        explanation: 'Add every digit of the number. If that sum is a multiple of 3, the whole number is too. This works because 10 leaves remainder 1 when divided by 3.',
        example: ['Check 543: 5 + 4 + 3 = 12.', '12 ÷ 3 = 4 exactly.', 'So 543 is divisible by 3.'],
        shortcut: 'Add the digits; if the sum is in the 3 table, it divides.',
      },
      {
        title: 'Divisible by 4',
        latex: '\\text{last two digits divisible by } 4',
        note: 'Last two digits form a number divisible by 4, or end in 00 (1524 → 24).',
        explanation: 'Because 100 is divisible by 4, only the last two digits matter. If those two digits form a multiple of 4 (or 00), the number is divisible by 4.',
        example: ['Check 1,524: look at the last two digits, 24.', '24 ÷ 4 = 6 exactly.', 'So 1,524 is divisible by 4.'],
        shortcut: 'Look at the last two digits only.',
      },
      {
        title: 'Divisible by 5',
        latex: '\\text{last digit} \\in \\{0, 5\\}',
        note: 'Last digit is 0 or 5.',
        explanation: 'Multiples of 5 always end in 0 or 5. Checking is instant: read only the last digit.',
        example: ['Check 3,145: the last digit is 5.', '5 is 0 or 5, so it passes.', 'So 3,145 is divisible by 5.'],
        shortcut: 'Ends in 0 or 5 = divisible by 5.',
      },
      {
        title: 'Divisible by 6',
        latex: '2 \\text{ and } 3 \\text{ both divide it}',
        note: 'Passes both the Rule of 2 and the Rule of 3.',
        explanation: 'Since 6 = 2 × 3, a number is divisible by 6 only if it is divisible by both 2 and 3. Check the last digit first, then the digit sum.',
        example: ['Check 2,046: last digit 6 is even, so Rule of 2 passes.', 'Digit sum 2 + 0 + 4 + 6 = 12, divisible by 3, so Rule of 3 passes.', 'Both pass, so 2,046 is divisible by 6.'],
        shortcut: 'Even AND digit sum divisible by 3.',
      },
      {
        title: 'Divisible by 7',
        latex: '\\text{rest} - 2(\\text{last digit}) \\equiv 0 \\pmod{7}',
        note: 'Double the last digit and subtract it from the rest: 0 or a multiple of 7 (343 → 34 − 6 = 28).',
        explanation: 'Remove the last digit, double it, and subtract from the remaining number. If the result is 0 or a multiple of 7, the original number is divisible by 7.',
        example: ['Check 343: rest = 34, last digit = 3.', '34 − 2×3 = 34 − 6 = 28.', '28 is a multiple of 7, so 343 is divisible by 7.'],
        shortcut: 'Double the last digit, subtract from the rest.',
      },
      {
        title: 'Divisible by 8',
        latex: '\\text{last three digits divisible by } 8',
        note: 'Last three digits form a number divisible by 8, or end in 000.',
        explanation: 'Because 1,000 is divisible by 8, only the last three digits decide. Divide those three digits by 8 to check.',
        example: ['Check 4,568: last three digits are 568.', '568 ÷ 8 = 71 exactly.', 'So 4,568 is divisible by 8.'],
        shortcut: 'Last three digits must divide by 8.',
      },
      {
        title: 'Divisible by 9',
        latex: '\\text{digit sum} \\equiv 0 \\pmod{9}',
        note: 'Sum of digits is divisible by 9 (729 → 18).',
        explanation: 'Like the rule for 3, add all the digits. For 9 the digit sum must be a multiple of 9. If it is, the number is divisible by 9.',
        example: ['Check 729: 7 + 2 + 9 = 18.', '18 = 9 × 2, a multiple of 9.', 'So 729 is divisible by 9.'],
        shortcut: 'Digit sum in the 9 table = divisible by 9.',
      },
      {
        title: 'Divisible by 10',
        latex: '\\text{last digit} = 0',
        note: 'Last digit is 0.',
        explanation: 'A number is divisible by 10 exactly when it ends in 0. The last digit is the only test you need.',
        example: ['Check 1,230: the last digit is 0.', 'So 1,230 ÷ 10 = 123 exactly.', 'Hence 1,230 is divisible by 10.'],
        shortcut: 'Ends in 0 = divisible by 10.',
      },
      {
        title: 'Divisible by 11',
        latex: '(\\text{odd-position sum}) - (\\text{even-position sum}) \\equiv 0 \\pmod{11}',
        note: '(Sum of odd-position digits) − (sum of even-position digits) is 0 or a multiple of 11 (1331 → 0).',
        explanation: 'Add the digits in odd positions from the left and subtract the digits in even positions. If the answer is 0 or a multiple of 11, the number divides by 11.',
        example: ['Check 1,331: odd positions 1 + 3 = 4, even positions 3 + 1 = 4.', 'Difference: 4 − 4 = 0.', '0 is a multiple of 11, so 1,331 is divisible by 11.'],
        shortcut: 'Alternating digit sum is 0 or a multiple of 11.',
      },
    ],
  },
];
