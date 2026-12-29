import type { TopicId } from './types';
import { FRACTION_TABLE } from './part1';

export interface ReferenceEntry {
  title: string;
  latex?: string;
  /** Plain-text lines (e.g. multiplication table rows). */
  lines?: string[];
  note: string;
}

export interface ReferenceSection {
  id: string;
  topicId: TopicId;
  title: string;
  entries: ReferenceEntry[];
}

function tableEntry(a: number): ReferenceEntry {
  const lines: string[] = [];
  for (let b = 1; b <= 10; b += 1) lines.push(`${a}×${b}=${a * b}`);
  return {
    title: `${a} times table`,
    lines,
    note: `Multiplication table of ${a} from ${a}×1 to ${a}×10.`,
  };
}

export const REFERENCE_SECTIONS: ReferenceSection[] = [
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
      { title: 'Natural numbers', latex: '\\mathbb{N} = \\{1, 2, 3, 4, \\dots\\}', note: 'Counting numbers starting at 1.' },
      { title: 'Whole numbers', latex: '\\mathbb{W} = \\{0, 1, 2, 3, 4, \\dots\\}', note: 'Natural numbers plus zero.' },
      { title: 'Integers', latex: '\\mathbb{Z} = \\{\\dots, -3, -2, -1, 0, 1, 2, 3, \\dots\\}', note: 'Positive and negative whole numbers with zero.' },
      { title: 'Rational numbers', latex: '\\mathbb{Q} = \\frac{p}{q} \\quad (q \\ne 0)', note: 'Decimals terminate (0.25) or repeat (0.333…).' },
      { title: 'Irrational numbers', latex: '\\sqrt{2},\\ \\sqrt{3},\\ \\pi \\approx 3.14159\\dots', note: 'Non-terminating and non-repeating decimals.' },
      { title: 'Real numbers', latex: '\\mathbb{R} = \\mathbb{Q} \\cup \\text{Irrational}', note: 'Every number on the number line.' },
      { title: 'Prime & composite', note: 'Prime: > 1 with exactly two factors. 1 is neither prime nor composite. 2 is the only even prime. Composite: > 1 with 3 or more factors.' },
      { title: 'Co-prime & twin primes', note: 'Co-prime: HCF = 1, e.g. (8, 15), (9, 10). Twin primes differ by 2: (3, 5), (5, 7), (11, 13), (17, 19).' },
      { title: 'HCF × LCM Golden Rule', latex: '\\text{HCF}(A,B) \\times \\text{LCM}(A,B) = A \\times B', note: 'For any two numbers A and B.' },
    ],
  },
  {
    id: 't1-prime-list',
    topicId: 'T1',
    title: 'All 25 Primes from 1 to 100',
    entries: [
      {
        title: 'Primes up to 100',
        lines: ['2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59, 61, 67, 71, 73, 79, 83, 89, 97'],
        note: 'Watch the composite traps: 51 = 3×17, 57 = 3×19, 87 = 3×29, 91 = 7×13.',
      },
    ],
  },
  {
    id: 't1-div',
    topicId: 'T1',
    title: 'Divisibility Rules (2 to 11)',
    entries: [
      { title: 'Divisible by 2', note: 'Last digit is even: 0, 2, 4, 6, 8.' },
      { title: 'Divisible by 3', note: 'Sum of digits is divisible by 3 (543 → 12).' },
      { title: 'Divisible by 4', note: 'Last two digits form a number divisible by 4, or end in 00 (1524 → 24).' },
      { title: 'Divisible by 5', note: 'Last digit is 0 or 5.' },
      { title: 'Divisible by 6', note: 'Passes both the Rule of 2 and the Rule of 3.' },
      { title: 'Divisible by 7', note: 'Double the last digit and subtract it from the rest: 0 or a multiple of 7 (343 → 34 − 6 = 28).' },
      { title: 'Divisible by 8', note: 'Last three digits form a number divisible by 8, or end in 000.' },
      { title: 'Divisible by 9', note: 'Sum of digits is divisible by 9 (729 → 18).' },
      { title: 'Divisible by 10', note: 'Last digit is 0.' },
      { title: 'Divisible by 11', note: '(Sum of odd-position digits) − (sum of even-position digits) is 0 or a multiple of 11 (1331 → 0).' },
    ],
  },
  {
    id: 't2-squares-1-20',
    topicId: 'T2',
    title: 'Squares 1–20',
    entries: [
      {
        title: 'Squares 1² to 20²',
        lines: Array.from({ length: 20 }, (_, i) => `${i + 1}²=${(i + 1) ** 2}`),
        note: 'Recall speed facts.',
      },
    ],
  },
  {
    id: 't2-squares-21-30',
    topicId: 'T2',
    title: 'Squares 21–30',
    entries: [
      {
        title: 'Squares 21² to 30²',
        lines: Array.from({ length: 10 }, (_, i) => `${i + 21}²=${(i + 21) ** 2}`),
        note: 'For 21–24 use (20 + d)²; for 26–29 use (30 − d)².',
      },
    ],
  },
  {
    id: 't2-cubes',
    topicId: 'T2',
    title: 'Cubes 1–15',
    entries: [
      {
        title: 'Cubes 1³ to 15³',
        lines: Array.from({ length: 15 }, (_, i) => `${i + 1}³=${(i + 1) ** 3}`),
        note: 'n³ = n² × n.',
      },
    ],
  },
  {
    id: 't2-roots',
    topicId: 'T2',
    title: 'Roots & Surds',
    entries: [
      { title: 'Decimal roots', latex: '\\sqrt{2}\\approx1.414,\\ \\sqrt{3}\\approx1.732,\\ \\sqrt{5}\\approx2.236', note: '√6 ≈ 2.449, √7 ≈ 2.646, √8 = 2√2 ≈ 2.828, √10 ≈ 3.162.' },
      { title: 'Root squaring', latex: '\\sqrt{a}\\times\\sqrt{a}=a', note: 'A root multiplied by itself cancels the root.' },
      { title: 'Multiplying & dividing roots', latex: '\\sqrt{ab}=\\sqrt{a}\\sqrt{b},\\qquad \\sqrt{\\frac{a}{b}}=\\frac{\\sqrt{a}}{\\sqrt{b}}', note: '√18 = √(9×2) = 3√2; √(16/9) = 4/3.' },
      { title: 'Adding & subtracting roots', latex: 'x\\sqrt{a}+y\\sqrt{a}=(x+y)\\sqrt{a}', note: 'Only when the number inside the root is identical.' },
      { title: 'Trap', latex: '\\sqrt{a+b} \\ne \\sqrt{a}+\\sqrt{b}', note: '√(9+16) = 5, while √9 + √16 = 7. Also √8 = 2√2 but ∛8 = 2.' },
    ],
  },
  {
    id: 't3-exp',
    topicId: 'T3',
    title: 'Laws of Exponents (9 Rules)',
    entries: [
      { title: '1. Multiply (same base)', latex: 'a^m \\times a^n = a^{m+n}', note: '2³ × 2⁴ = 2⁷.' },
      { title: '2. Divide (same base)', latex: 'a^m \\div a^n = a^{m-n}', note: '5⁶ ÷ 5² = 5⁴.' },
      { title: '3. Power of a power', latex: '(a^m)^n = a^{m \\times n}', note: '(3²)⁴ = 3⁸.' },
      { title: '4. Different base, same power (×)', latex: 'a^m \\times b^m = (ab)^m', note: '2³ × 5³ = 10³.' },
      { title: '5. Different base, same power (÷)', latex: 'a^m \\div b^m = \\left(\\frac{a}{b}\\right)^m', note: '6² ÷ 3² = 2² = 4.' },
      { title: '6. Zero power', latex: 'a^0 = 1 \\quad (a \\ne 0)', note: '999⁰ = 1.' },
      { title: '7. Negative power', latex: 'a^{-m} = \\frac{1}{a^m}', note: '2⁻³ = 1/8.' },
      { title: '8. Negative power on a fraction', latex: '\\left(\\frac{a}{b}\\right)^{-m} = \\left(\\frac{b}{a}\\right)^m', note: '(2/3)⁻² = (3/2)² = 9/4.' },
      { title: '9. Fractional power', latex: 'a^{m/n} = \\left(\\sqrt[n]{a}\\right)^m', note: '8^(2/3) = (∛8)² = 2² = 4.' },
    ],
  },
  {
    id: 't4-frac',
    topicId: 'T4',
    title: 'Master Fraction–Decimal–% Table (1/2 to 1/25)',
    entries: [
      {
        title: 'Fraction to percentage',
        lines: FRACTION_TABLE.map(([p, q, pct]) => `${p}/${q} = ${pct}%`),
        note: 'Includes all related multiples listed in the verified curriculum.',
      },
    ],
  },
  {
    id: 't4-ops',
    topicId: 'T4',
    title: 'Fraction & Percentage Operations',
    entries: [
      { title: 'Butterfly Rule (add / subtract)', latex: '\\frac{a}{b} \\pm \\frac{c}{d} = \\frac{ad \\pm bc}{bd}', note: 'Cross-multiply on top; multiply denominators below.' },
      { title: 'Multiply fractions', latex: '\\frac{a}{b} \\times \\frac{c}{d} = \\frac{ac}{bd}', note: 'Multiply straight across.' },
      { title: 'Divide fractions (Keep–Flip–Multiply)', latex: '\\frac{a}{b} \\div \\frac{c}{d} = \\frac{a}{b} \\times \\frac{d}{c}', note: 'Keep the first, flip the second, multiply.' },
      { title: 'Mixed number to improper fraction', latex: 'A\\frac{b}{c} = \\frac{Ac+b}{c}', note: '3 2/5 = 17/5.' },
      { title: 'Finding the percentage', latex: '\\frac{X}{Y} \\times 100', note: '15 is what % of 60? → 15/60 × 100 = 25%.' },
      { title: 'Mirror Trick', latex: 'A\\% \\text{ of } B = B\\% \\text{ of } A', note: '24% of 50 = 50% of 24 = 12.' },
      { title: 'Percentage change', latex: '\\frac{\\text{Difference}}{\\text{Original}} \\times 100', note: 'Always divide by the original value.' },
      { title: 'Successive percentage change', latex: 'A + B + \\frac{AB}{100}', note: 'Use negative signs for decreases. 50% up then 50% down → −25%.' },
    ],
  },
  {
    id: 't5-identities',
    topicId: 'T5',
    title: 'Algebraic Identities (9 Core)',
    entries: [
      { title: '1. Square of a sum', latex: '(a+b)^2 = a^2+2ab+b^2', note: '103² = 10609.' },
      { title: '2. Square of a difference', latex: '(a-b)^2 = a^2-2ab+b^2', note: '98² = 9604.' },
      { title: '3. Difference of squares', latex: 'a^2-b^2 = (a-b)(a+b)', note: '54² − 46² = 8 × 100 = 800.' },
      { title: '4. Common first term', latex: '(x+a)(x+b) = x^2+(a+b)x+ab', note: '(x+3)(x+5) = x² + 8x + 15.' },
      { title: '5. Cube of a sum', latex: '(a+b)^3 = a^3+b^3+3ab(a+b)', note: 'All signs positive.' },
      { title: '6. Cube of a difference', latex: '(a-b)^3 = a^3-b^3-3ab(a-b)', note: 'All signs negative.' },
      { title: '7. Sum of cubes', latex: 'a^3+b^3 = (a+b)(a^2-ab+b^2)', note: 'MINUS on ab in the second bracket.' },
      { title: '8. Difference of cubes', latex: 'a^3-b^3 = (a-b)(a^2+ab+b^2)', note: 'PLUS on ab in the second bracket.' },
      { title: '9. Three-term square', latex: '(a+b+c)^2 = a^2+b^2+c^2+2(ab+bc+ca)', note: 'Square each term, then double each pair product.' },
    ],
  },
  {
    id: 't5-shortcuts',
    topicId: 'T5',
    title: 'Quadratic Shortcuts & Reciprocals',
    entries: [
      { title: 'Adding square formulas', latex: '(a+b)^2+(a-b)^2 = 2(a^2+b^2)', note: '2ab cancels.' },
      { title: 'Subtracting square formulas', latex: '(a+b)^2-(a-b)^2 = 4ab', note: 'a² and b² cancel.' },
      { title: 'Reciprocal with plus', latex: 'x+\\frac{1}{x}=k \\Rightarrow x^2+\\frac{1}{x^2}=k^2-2', note: 'Subtract 2.' },
      { title: 'Reciprocal with minus', latex: 'x-\\frac{1}{x}=k \\Rightarrow x^2+\\frac{1}{x^2}=k^2+2', note: 'Add 2.' },
      { title: 'Roots of a quadratic', latex: '\\alpha+\\beta=-\\frac{b}{a},\\qquad \\alpha\\beta=\\frac{c}{a}', note: 'For ax² + bx + c = 0.' },
      { title: 'Quadratic formula', latex: 'x=\\frac{-b \\pm \\sqrt{b^2-4ac}}{2a}', note: 'For ax² + bx + c = 0.' },
    ],
  },
  {
    id: 't6-ratio',
    topicId: 'T6',
    title: 'Ratios, Proportions & Variation',
    entries: [
      { title: 'Splitting a total in a : b', latex: '\\frac{a}{a+b}T \\quad \\text{and} \\quad \\frac{b}{a+b}T', note: 'Each share is its parts over the total parts.' },
      { title: 'Proportion', latex: 'a:b :: c:d \\Rightarrow ad = bc', note: 'Product of extremes = product of means.' },
      { title: 'Mean proportional', latex: 'x = \\sqrt{ab}', note: 'Between a and b.' },
      { title: 'Merging ratios', latex: 'A:B:C = (ac):(bc):(bd)', note: 'When A:B = a:b and B:C = c:d; make B match.' },
      { title: 'Direct variation', latex: 'A \\propto B \\Rightarrow \\frac{A_1}{B_1}=\\frac{A_2}{B_2}', note: 'Quantities move in the same direction.' },
      { title: 'Inverse variation', latex: 'A \\propto \\frac{1}{B} \\Rightarrow A_1B_1=A_2B_2', note: 'Quantities move in opposite directions; products stay constant.' },
    ],
  },
  {
    id: 't7-profit',
    topicId: 'T7',
    title: 'Profit, Loss & Discount',
    entries: [
      { title: 'Profit & Profit %', latex: '\\text{Profit}=SP-CP,\\qquad \\text{Profit}\\%=\\frac{\\text{Profit}}{CP}\\times 100', note: 'Profit % is always on cost price (CP).' },
      { title: 'Loss & Loss %', latex: '\\text{Loss}=CP-SP,\\qquad \\text{Loss}\\%=\\frac{\\text{Loss}}{CP}\\times 100', note: 'Loss % is always on cost price (CP).' },
      { title: 'Profit / loss multipliers', latex: 'SP = CP\\frac{100+P}{100} \\quad \\text{or} \\quad CP\\frac{100-L}{100}', note: 'Add profit %, subtract loss %.' },
      { title: 'Discount', latex: '\\text{Discount}=MP-SP,\\qquad SP=MP\\frac{100-D}{100}', note: 'Discount is always on the marked price (MP).' },
    ],
  },
  {
    id: 't7-si-ci',
    topicId: 'T7',
    title: 'Simple & Compound Interest',
    entries: [
      { title: 'Simple Interest', latex: 'SI=\\frac{PRT}{100},\\qquad A=P\\left(1+\\frac{RT}{100}\\right)', note: 'Interest is calculated only on the original principal.' },
      { title: 'Compound Interest (annual)', latex: 'A=P\\left(1+\\frac{R}{100}\\right)^T,\\qquad CI=A-P', note: 'Interest is added to the total each year.' },
      { title: 'Half-yearly compounding', latex: 'A=P\\left(1+\\frac{R}{200}\\right)^{2T}', note: 'Rate halved, time doubled.' },
      { title: 'Quarterly compounding', latex: 'A=P\\left(1+\\frac{R}{400}\\right)^{4T}', note: 'Rate quartered, time quadrupled.' },
      { title: '2-year CI − SI shortcut', latex: 'CI-SI=P\\left(\\frac{R}{100}\\right)^2', note: 'For 2 years only.' },
      { title: 'Depreciation', latex: 'A=P\\left(1-\\frac{R}{100}\\right)^T', note: 'Value falls by R% each year.' },
      { title: 'Rule of 72', latex: '\\text{Years to double} \\approx \\frac{72}{R}', note: 'At 8% per year: 72/8 = 9 years.' },
    ],
  },
  {
    id: 't8-sets',
    topicId: 'T8',
    title: 'Set Theory & Venn Diagrams',
    entries: [
      { title: 'Subsets', latex: '2^n \\text{ total}, \\qquad 2^n-1 \\text{ proper}', note: 'A set with n elements.' },
      { title: 'Union & intersection', latex: 'A \\cup B \\ (\\text{OR}), \\qquad A \\cap B \\ (\\text{AND})', note: 'Union = everything in either; intersection = overlap only.' },
      { title: 'Difference & complement', latex: 'A-B \\ (\\text{only } A), \\qquad A\' \\ (\\text{not } A)', note: 'n(A − B) = n(A) − n(A ∩ B); n(A′) = n(U) − n(A).' },
      { title: 'Two sets', latex: 'n(A \\cup B) = n(A)+n(B)-n(A \\cap B)', note: 'Subtract the overlap once.' },
      { title: 'Three sets', latex: 'n(A\\cup B\\cup C) = n(A)+n(B)+n(C) - n(A\\cap B) - n(B\\cap C) - n(C\\cap A) + n(A\\cap B\\cap C)', note: 'Subtract pairwise overlaps, add back the centre.' },
    ],
  },
  {
    id: 't9-units',
    topicId: 'T9',
    title: 'Measurement Conversions',
    entries: [
      { title: 'Length', lines: ['1 cm = 10 mm', '1 m = 100 cm', '1 km = 1000 m', '1 inch ≈ 2.54 cm', '1 foot = 12 in ≈ 30.48 cm'], note: 'Metric prefixes and imperial benchmarks.' },
      { title: 'Mass', lines: ['1 g = 1000 mg', '1 kg = 1000 g', '1 quintal = 100 kg', '1 metric tonne = 1000 kg'], note: 'Mass conversions.' },
      { title: 'Capacity & time', lines: ['1 L = 1000 mL', '1 hr = 60 min = 3600 s'], note: 'Liquid and time conversions.' },
      { title: '2D area', lines: ['1 cm² = 100 mm²', '1 m² = 10,000 cm²', '1 hectare = 10,000 m²'], note: 'Square the length factor.' },
      { title: '3D volume & liquid bridge', lines: ['1 m³ = 10⁶ cm³', '1 cm³ = 1 mL', '1000 cm³ = 1 L', '1 m³ = 1000 L'], note: 'Cube the length factor.' },
    ],
  },
  {
    id: 't9-speed',
    topicId: 'T9',
    title: 'Speed Conversions',
    entries: [
      { title: 'km/hr → m/s', latex: '\\times \\frac{5}{18}', note: '54 km/hr × 5/18 = 15 m/s.' },
      { title: 'm/s → km/hr', latex: '\\times \\frac{18}{5}', note: '10 m/s × 18/5 = 36 km/hr.' },
    ],
  },
  {
    id: 't10-angles',
    topicId: 'T10',
    title: 'Lines, Angles & Transversals',
    entries: [
      { title: 'Angle types', note: 'Acute 0°–90°, Right 90°, Obtuse 90°–180°, Straight 180°, Reflex 180°–360°, Full 360°.' },
      { title: 'Angle pairs', note: 'Complementary angles add to 90°; supplementary angles add to 180°.' },
      { title: 'Transversal shapes', note: 'X-shape: vertically opposite = equal. Z-shape: alternate interior = equal. F-shape: corresponding = equal. C-shape: co-interior = add to 180°.' },
    ],
  },
  {
    id: 't10-polygons',
    topicId: 'T10',
    title: 'Polygon Formulas',
    entries: [
      { title: 'Interior angle sum', latex: '(n-2)\\times 180^\\circ', note: 'An n-sided polygon splits into n − 2 triangles.' },
      { title: 'Exterior angle sum', latex: '360^\\circ', note: 'For any convex polygon.' },
      { title: 'Regular interior angle', latex: '\\frac{(n-2)\\times 180^\\circ}{n}', note: 'Interior sum divided equally.' },
      { title: 'Number of diagonals', latex: '\\frac{n(n-3)}{2}', note: '5 sides → 5 diagonals; 8 sides → 20.' },
    ],
  },
  {
    id: 't10-2d',
    topicId: 'T10',
    title: '2D Shapes: Perimeter & Area',
    entries: [
      { title: 'Square', latex: 'P=4a,\\quad A=a^2=\\frac{1}{2}d^2,\\quad d=a\\sqrt{2}', note: 'Diagonal from Pythagoras.' },
      { title: 'Rectangle', latex: 'P=2(l+b),\\quad A=lb,\\quad d=\\sqrt{l^2+b^2}', note: 'Opposite sides equal.' },
      { title: 'Triangle', latex: 'A=\\frac{1}{2}bh,\\qquad A=\\sqrt{s(s-a)(s-b)(s-c)}', note: 'Heron: s = (a+b+c)/2.' },
      { title: 'Equilateral triangle', latex: 'P=3a,\\quad h=\\frac{\\sqrt{3}}{2}a,\\quad A=\\frac{\\sqrt{3}}{4}a^2', note: 'All three sides equal.' },
      { title: 'Right triangle & triplets', latex: 'b^2+h^2=\\text{Hyp}^2', note: 'Triplets: (3,4,5), (5,12,13), (8,15,17), (7,24,25).' },
      { title: 'Parallelogram', latex: 'A=\\text{Base}\\times\\text{Height}', note: 'No ½ factor.' },
      { title: 'Rhombus', latex: 'P=4a,\\quad A=\\frac{1}{2}d_1d_2', note: 'Diagonals bisect at 90°.' },
      { title: 'Trapezium', latex: 'A=\\frac{1}{2}(a+b)h', note: 'Average of parallel sides × height.' },
      { title: 'Circle', latex: 'C=2\\pi r,\\quad A=\\pi r^2', note: 'Diameter D = 2r.' },
      { title: 'Sector', latex: '\\text{Arc}=\\frac{\\theta}{360}\\cdot 2\\pi r,\\quad A=\\frac{\\theta}{360}\\cdot \\pi r^2', note: 'Fraction θ/360 of the whole circle.' },
    ],
  },
  {
    id: 't10-3d',
    topicId: 'T10',
    title: '3D Solids: Volume & Surface Area',
    entries: [
      { title: 'Cube', latex: 'V=a^3,\\quad LSA=4a^2,\\quad TSA=6a^2,\\quad d=a\\sqrt{3}', note: 'Edge a.' },
      { title: 'Cuboid', latex: 'V=lbh,\\quad LSA=2h(l+b),\\quad TSA=2(lb+bh+hl)', note: 'Dimensions l, b, h.' },
      { title: 'Cylinder', latex: 'V=\\pi r^2h,\\quad CSA=2\\pi rh,\\quad TSA=2\\pi r(r+h)', note: 'Radius r, height h.' },
      { title: 'Cone', latex: 'l=\\sqrt{r^2+h^2},\\quad V=\\frac{1}{3}\\pi r^2h,\\quad CSA=\\pi rl,\\quad TSA=\\pi r(l+r)', note: 'One-third of a cylinder.' },
      { title: 'Sphere', latex: 'V=\\frac{4}{3}\\pi r^3,\\quad SA=4\\pi r^2', note: 'Radius r.' },
      { title: 'Hemisphere', latex: 'V=\\frac{2}{3}\\pi r^3,\\quad CSA=2\\pi r^2,\\quad TSA=3\\pi r^2', note: 'Curved area plus flat circular top.' },
      { title: "Euler's formula", latex: 'F+V-E=2', note: 'Faces + Vertices − Edges = 2 for any flat-faced solid.' },
    ],
  },
  {
    id: 't11-coord',
    topicId: 'T11',
    title: 'Coordinate Geometry',
    entries: [
      { title: 'Quadrants', note: 'I (+, +), II (−, +), III (−, −), IV (+, −). Origin = (0, 0). Point on x-axis = (x, 0); on y-axis = (0, y).' },
      { title: 'Distance formula', latex: 'd=\\sqrt{(x_2-x_1)^2+(y_2-y_1)^2}', note: 'Distance from origin: √(x² + y²).' },
      { title: 'Midpoint formula', latex: 'M=\\left(\\frac{x_1+x_2}{2},\\ \\frac{y_1+y_2}{2}\\right)', note: 'Average each coordinate.' },
      { title: 'Slope', latex: 'm=\\frac{y_2-y_1}{x_2-x_1}', note: 'Horizontal slope = 0; vertical slope = undefined.' },
      { title: 'Parallel & perpendicular', latex: 'm_1=m_2,\\qquad m_1m_2=-1', note: 'Perpendicular slopes are negative reciprocals.' },
    ],
  },
  {
    id: 't12-stats',
    topicId: 'T12',
    title: 'Basic Statistics',
    entries: [
      { title: 'Mean', latex: '\\text{Mean}=\\frac{\\sum x}{n}', note: 'Total sum = mean × n.' },
      { title: 'Weighted mean', latex: '\\bar{x}=\\frac{\\sum(f\\times x)}{\\sum f}', note: 'For grouped data.' },
      { title: 'Median', note: 'Sort first. Odd n: position (n + 1)/2. Even n: average the two middle values.' },
      { title: 'Mode & range', note: 'Mode = most frequent value. Range = Max − Min.' },
      { title: 'Empirical formula', latex: '\\text{Mode}=3(\\text{Median})-2(\\text{Mean})', note: 'Connects the three averages.' },
    ],
  },
  {
    id: 't13-prob',
    topicId: 'T13',
    title: 'Basic Probability',
    entries: [
      { title: 'Probability formula', latex: 'P(E)=\\frac{\\text{Favorable}}{\\text{Total}}', note: '0 ≤ P(E) ≤ 1.' },
      { title: 'Complement', latex: 'P(\\text{Not } E)=1-P(E)', note: 'P(E) = 0.3 → P(not E) = 0.7.' },
      { title: 'Coins', note: '2ⁿ outcomes: 1 coin → 2, 2 coins → 4, 3 coins → 8.' },
      { title: 'Dice', note: '6ⁿ outcomes: 1 die → 6, 2 dice → 36. Min sum 2, max sum 12, most common sum 7 (6 ways).' },
      { title: 'OR and AND', note: 'OR = ADD for mutually exclusive events. AND = MULTIPLY for independent events.' },
    ],
  },
  {
    id: 't13-deck',
    topicId: 'T13',
    title: 'Standard 52-Card Deck',
    entries: [
      { title: 'Deck facts', note: '26 red, 26 black. 4 suits (hearts, diamonds, spades, clubs) × 13 cards. 12 face cards (J, Q, K × 4). 4 aces — NOT face cards. Number cards 2–10: 36.' },
      { title: 'P(heart) & P(red)', latex: 'P(\\text{heart})=\\frac{13}{52}=\\frac{1}{4},\\qquad P(\\text{red})=\\frac{26}{52}=\\frac{1}{2}', note: 'P(king) = 4/52 = 1/13.' },
    ],
  },
];
