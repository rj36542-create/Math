# 04 — COMPLETE MATHEMATICS CURRICULUM SPEC (PART 0 + PARTS 1, 2 & 3)

> **Coverage Mandate:** 100% of the facts, tables, formulas, and rules below MUST be encoded into the app's playable decks and verified by unit tests.

---

## PART 0: MULTIPLICATION TABLES (1 TO 20)
- **Full Coverage:** Every multiplication fact from `1 × 1 = 1` through `20 × 10 = 200` (200 facts total).
- **Sub-Decks:**
  - `Tables 1–10` (Warmup / Speed Foundation)
  - `Tables 11–15` (Core Mental Math)
  - `Tables 16–20` (High-Value Speed Mastery — e.g., `17×7=119`, `18×8=144`, `19×6=114`, `19×9=171`).
- **Reverse Division Prompts:** Occasionally flip `a × b = ?` into `119 ÷ 17 = ?` to cement bidirectional recall.

---

## PART 1: NUMBER SYSTEMS, ROOTS, EXPONENTS & CONVERSIONS

### Topic 1: Number System Vocabulary & Divisibility
- **Number Types:**
  - Natural ($\mathbb{N}$): $1, 2, 3, 4\dots$
  - Whole ($\mathbb{W}$): $0, 1, 2, 3, 4\dots$
  - Integers ($\mathbb{Z}$): $\dots,-3,-2,-1,0,1,2,3\dots$
  - Rational ($\mathbb{Q}$): $p/q$ ($q \ne 0$); terminating ($0.25$) or repeating ($0.333\dots$) decimals.
  - Irrational: Non-terminating, non-repeating decimals ($\sqrt{2}, \sqrt{3}, \pi \approx 3.14159\dots$).
  - Real ($\mathbb{R}$): Rational + Irrational combined.
  - Prime: $>1$, divisible only by $1$ and itself. **$1$ is neither Prime nor Composite; $2$ is the only even prime.**
  - **All 25 Primes (1 to 100):** `2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59, 61, 67, 71, 73, 79, 83, 89, 97` *(include classic composite traps in quizzes: `51, 57, 87, 91`)*.
  - Composite: $>1$ with 3+ factors (`4, 6, 8, 9, 10, 12...`).
  - Co-Prime: $\text{HCF} = 1$, e.g., `(8, 15)`, `(9, 10)`.
  - Twin Primes: Primes with gap of 2, e.g., `(3, 5)`, `(5, 7)`, `(11, 13)`, `(17, 19)`.
  - **HCF & LCM Golden Rule:** $\text{HCF} \times \text{LCM} = A \times B$.
- **Divisibility Rules (2 to 11):**
  - **2:** Last digit even (`0, 2, 4, 6, 8`).
  - **3:** Sum of digits divisible by 3 (`543 -> 12`).
  - **4:** Last 2 digits divisible by 4 or `00` (`1524`).
  - **5:** Last digit `0` or `5`.
  - **6:** Passes both Rule of 2 and Rule of 3.
  - **7:** Double last digit, subtract from remaining number; result is `0` or divisible by 7 (`343 -> 34 - 6 = 28`).
  - **8:** Last 3 digits divisible by 8 or `000`.
  - **9:** Sum of digits divisible by 9 (`729 -> 18`).
  - **10:** Last digit `0`.
  - **11:** `(Sum of odd-position digits) - (Sum of even-position digits)` is `0` or multiple of 11 (`1331 -> (1+3)-(3+1)=0`).

### Topic 2: Squares, Cubes, and Roots
- **Squares (1 to 30):**
  - `1²=1, 2²=4, 3²=9, 4²=16, 5²=25, 6²=36, 7²=49, 8²=64, 9²=81, 10²=100`
  - `11²=121, 12²=144, 13²=169, 14²=196, 15²=225, 16²=256, 17²=289, 18²=324, 19²=361, 20²=400`
  - `21²=441, 22²=484, 23²=529, 24²=576, 25²=625, 26²=676, 27²=729, 28²=784, 29²=841, 30²=900`
- **Cubes (1 to 15):**
  - `1³=1, 2³=8, 3³=27, 4³=64, 5³=125`
  - `6³=216, 7³=343, 8³=512, 9³=729, 10³=1000`
  - `11³=1331, 12³=1728, 13³=2197, 14³=2744, 15³=3375`
- **Roots & Surds:**
  - Decimal Roots: $\sqrt{2}\approx 1.414$, $\sqrt{3}\approx 1.732$, $\sqrt{5}\approx 2.236$, $\sqrt{6}\approx 2.449$, $\sqrt{7}\approx 2.646$, $\sqrt{8}=2\sqrt{2}\approx 2.828$, $\sqrt{10}\approx 3.162$.
  - Rules: $\sqrt{a}\times\sqrt{a}=a$; $\sqrt{ab}=\sqrt{a}\sqrt{b}$; $\sqrt{a/b}=\sqrt{a}/\sqrt{b}$; $x\sqrt{a}+y\sqrt{a}=(x+y)\sqrt{a}$.
  - **Trap:** $\sqrt{a+b} \ne \sqrt{a}+\sqrt{b}$.

### Topic 3: Laws of Exponents & Powers
1. $a^m \times a^n = a^{m+n}$
2. $a^m / a^n = a^{m-n}$
3. $(a^m)^n = a^{m\times n}$
4. $a^m \times b^m = (ab)^m$
5. $a^m / b^m = (a/b)^m$
6. $a^0 = 1$ ($a \ne 0$)
7. $a^{-m} = 1/a^m$
8. $(a/b)^{-m} = (b/a)^m$
9. $a^{m/n} = (\sqrt[n]{a})^m$ (e.g., $8^{2/3} = (\sqrt[3]{8})^2 = 4$).

### Topic 4: Fractions, Decimals & Percentages
- **Master Conversion Table (`1/2` to `1/25`):**
  - `1/2 = 0.5 = 50%` (`3/2=150%`) | `1/3 = 0.333... = 33.33%` (`2/3=66.67%`) | `1/4 = 0.25 = 25%` (`3/4=75%`)
  - `1/5 = 0.20 = 20%` (`2/5=40%, 3/5=60%, 4/5=80%`) | `1/6 = 0.166... = 16.67%` (`5/6=83.33%`)
  - `1/7 = 0.1428 = 14.28%` (`2/7=28.57%, 3/7=42.85%`) | `1/8 = 0.125 = 12.5%` (`3/8=37.5%, 5/8=62.5%, 7/8=87.5%`)
  - `1/9 = 0.111... = 11.11%` | `1/10 = 0.10 = 10%` | `1/11 = 0.0909... = 9.09%`
  - `1/12 = 0.0833... = 8.33%` (`5/12=41.67%`) | `1/15 = 0.0666... = 6.67%` | `1/16 = 0.0625 = 6.25%` (`3/16=18.75%`)
  - `1/20 = 0.05 = 5%` (`3/20=15%, 7/20=35%`) | `1/25 = 0.04 = 4%` (`2/25=8%, 3/25=12%`)
- **Operations & Shortcuts:**
  - Butterfly Rule: $\frac{a}{b} \pm \frac{c}{d} = \frac{ad \pm bc}{bd}$
  - Division (Keep-Flip-Multiply): $\frac{a}{b} \div \frac{c}{d} = \frac{a}{b} \times \frac{d}{c}$
  - Mirror Trick: $A\% \text{ of } B = B\% \text{ of } A$
  - Percentage Change: $\frac{\text{Difference}}{\text{Original}} \times 100$
  - Successive % Change: $A + B + \frac{AB}{100}$.

---

## PART 2: ALGEBRA, RATIOS, FINANCIAL MATH & SET THEORY

### Topic 5: Algebraic Identities & Equations
1. $(a+b)^2 = a^2 + 2ab + b^2$
2. $(a-b)^2 = a^2 - 2ab + b^2$
3. $a^2 - b^2 = (a-b)(a+b)$
4. $(x+a)(x+b) = x^2 + (a+b)x + ab$
5. $(a+b)^3 = a^3 + b^3 + 3ab(a+b)$
6. $(a-b)^3 = a^3 - b^3 - 3ab(a-b)$
7. $a^3 + b^3 = (a+b)(a^2 - ab + b^2)$
8. $a^3 - b^3 = (a-b)(a^2 + ab + b^2)$
9. $(a+b+c)^2 = a^2 + b^2 + c^2 + 2(ab+bc+ca)$
- **Shortcuts & Quadratics:**
  - $(a+b)^2 + (a-b)^2 = 2(a^2+b^2)$ | $(a+b)^2 - (a-b)^2 = 4ab$
  - Reciprocals: $x + 1/x = k \implies x^2 + 1/x^2 = k^2 - 2$; $x - 1/x = k \implies x^2 + 1/x^2 = k^2 + 2$
  - Quadratic $ax^2+bx+c=0$: $\alpha+\beta = -b/a$, $\alpha\beta = c/a$, $x = \frac{-b \pm \sqrt{b^2-4ac}}{2a}$.

### Topic 6: Ratios, Proportions & Variation
- Split $T$ in $a:b$: $\frac{a}{a+b}T$ and $\frac{b}{a+b}T$.
- Proportion $a:b :: c:d \implies ad = bc$.
- Mean Proportional: $x = \sqrt{ab}$.
- Merging Ratios ($A:B=a:b$, $B:C=c:d$): $A:B:C = (ac):(bc):(bd)$.
- Direct Variation: $A_1/B_1 = A_2/B_2$ | Inverse Variation: $A_1 B_1 = A_2 B_2$.

### Topic 7: Financial Math
- Profit $= SP - CP$, Profit$\% = \frac{\text{Profit}}{CP}\times 100$ | Loss $= CP - SP$, Loss$\% = \frac{\text{Loss}}{CP}\times 100$.
- Multipliers: $SP = CP\frac{100+P}{100}$ or $CP\frac{100-L}{100}$ | Discount $= MP - SP$, $SP = MP\frac{100-D}{100}$.
- Simple Interest: $SI = \frac{PRT}{100}$, $A = P(1 + \frac{RT}{100})$.
- Compound Interest: $A = P(1 + \frac{R}{100})^T$, $CI = A - P$.
  - Half-Yearly: $A = P(1 + \frac{R}{200})^{2T}$ | Quarterly: $A = P(1 + \frac{R}{400})^{4T}$.
  - 2-Year Difference: $CI - SI = P(\frac{R}{100})^2$ | Depreciation: $P(1 - \frac{R}{100})^T$ | Rule of 72: $\text{Years} \approx 72/R$.

### Topic 8: Set Theory & Venn Diagrams
- Subsets of $n$ elements: $2^n$ total, $2^n - 1$ proper.
- Operations: Union ($A \cup B$, OR), Intersection ($A \cap B$, AND), Difference ($A - B$, Only A), Complement ($A'$, Not A).
- 2 Sets: $n(A \cup B) = n(A) + n(B) - n(A \cap B)$.
- 3 Sets: $n(A \cup B \cup C) = n(A)+n(B)+n(C)-n(A\cap B)-n(B\cap C)-n(C\cap A)+n(A\cap B\cap C)$.

---

## PART 3: MEASUREMENTS, GEOMETRY, COORDINATES, STATISTICS & PROBABILITY

### Topic 9: Measurements & Scaling
- Length: `1 cm = 10 mm`, `1 m = 100 cm`, `1 km = 1000 m`, `1 inch ≈ 2.54 cm`, `1 foot = 12 in ≈ 30.48 cm`.
- Mass: `1 g = 1000 mg`, `1 kg = 1000 g`, `1 Quintal = 100 kg`, `1 Metric Tonne = 1000 kg`.
- Capacity & Time: `1 L = 1000 mL`, `1 hr = 60 min = 3600 s`.
- 2D Area: `1 cm² = 100 mm²`, `1 m² = 10,000 cm²`, `1 Hectare = 10,000 m²`.
- 3D Volume: `1 m³ = 10⁶ cm³`, `1 cm³ = 1 mL`, `1000 cm³ = 1 L`, `1 m³ = 1000 L`.
- Speed: $\text{km/hr} \to \text{m/s}: \times \frac{5}{18}$ | $\text{m/s} \to \text{km/hr}: \times \frac{18}{5}$.

### Topic 10: Lines, Angles & 2D/3D Geometry
- Angles: Acute ($0^\circ–90^\circ$), Right ($90^\circ$), Obtuse ($90^\circ–180^\circ$), Straight ($180^\circ$), Reflex ($180^\circ–360^\circ$), Full ($360^\circ$).
- Pairs: Complementary ($90^\circ$), Supplementary ($180^\circ$).
- Transversals: X-Shape (Vertically Opposite = Equal), Z-Shape (Alternate Interior = Equal), F-Shape (Corresponding = Equal), C-Shape (Co-Interior = $180^\circ$).
- Polygons ($n$ sides): Interior Sum $= (n-2)\times 180^\circ$; Exterior Sum $= 360^\circ$; Regular Interior $= \frac{(n-2)\times 180^\circ}{n}$; Diagonals $= \frac{n(n-3)}{2}$.
- **2D Shapes:**
  - Square ($a$): $P=4a$, $A=a^2=\frac{1}{2}d^2$, $d=a\sqrt{2}$.
  - Rectangle ($l,b$): $P=2(l+b)$, $A=lb$, $d=\sqrt{l^2+b^2}$.
  - Triangle: $A=\frac{1}{2}bh$; Heron's $\sqrt{s(s-a)(s-b)(s-c)}$, $s=\frac{a+b+c}{2}$.
  - Equilateral Triangle ($a$): $P=3a$, $A=\frac{\sqrt{3}}{4}a^2$, $h=\frac{\sqrt{3}}{2}a$.
  - Right Triangle: $b^2+h^2=\text{Hyp}^2$; Triplets: `(3,4,5)`, `(5,12,13)`, `(8,15,17)`, `(7,24,25)`.
  - Parallelogram: $A = \text{Base} \times \text{Height}$ | Rhombus: $P=4a$, $A=\frac{1}{2}d_1 d_2$ | Trapezium: $A=\frac{1}{2}(a+b)h$.
  - Circle ($r$): $C=2\pi r$, $A=\pi r^2$ | Sector ($\theta$): $\text{Arc}=\frac{\theta}{360}2\pi r$, $A=\frac{\theta}{360}\pi r^2$.
- **3D Solids:**
  - Cube ($a$): $V=a^3$, $LSA=4a^2$, $TSA=6a^2$, $d=a\sqrt{3}$.
  - Cuboid ($l,b,h$): $V=lbh$, $LSA=2h(l+b)$, $TSA=2(lb+bh+hl)$.
  - Cylinder ($r,h$): $V=\pi r^2 h$, $CSA=2\pi r h$, $TSA=2\pi r(r+h)$.
  - Cone ($r,h,l=\sqrt{r^2+h^2}$): $V=\frac{1}{3}\pi r^2 h$, $CSA=\pi r l$, $TSA=\pi r(l+r)$.
  - Sphere ($r$): $V=\frac{4}{3}\pi r^3$, $SA=4\pi r^2$ | Hemisphere ($r$): $V=\frac{2}{3}\pi r^3$, $CSA=2\pi r^2$, $TSA=3\pi r^2$.
  - Euler's Formula: $F + V - E = 2$.

### Topic 11: Coordinate Geometry
- Quadrants: I `(+,+)`, II `(-,+)`, III `(-,-)`, IV `(+,-)`.
- Distance: $d = \sqrt{(x_2-x_1)^2 + (y_2-y_1)^2}$ | Origin: $\sqrt{x^2+y^2}$.
- Midpoint: $M = \left(\frac{x_1+x_2}{2}, \frac{y_1+y_2}{2}\right)$.
- Slope: $m = \frac{y_2-y_1}{x_2-x_1}$ | Parallel: $m_1 = m_2$ | Perpendicular: $m_1 m_2 = -1$.

### Topic 12: Basic Statistics
- $\text{Mean} = \frac{\sum x}{n}$ | $\text{Weighted Mean} = \frac{\sum(f \times x)}{\sum f}$.
- Median: Middle value when sorted (odd: $\frac{n+1}{2}$th; even: average of middle two).
- Mode: Most frequent | Range: $\text{Max} - \text{Min}$.
- Empirical Formula: $\text{Mode} = 3(\text{Median}) - 2(\text{Mean})$.

### Topic 13: Basic Probability
- $P(E) = \frac{\text{Favorable}}{\text{Total}}$, $0 \le P(E) \le 1$, $P(\text{Not } E) = 1 - P(E)$.
- Coins ($2^n$): 1 Coin = 2, 2 Coins = 4, 3 Coins = 8.
- Dice ($6^n$): 1 Die = 6, 2 Dice = 36 (Min sum 2, Max sum 12, Most common sum = 7 in 6 ways).
- 52-Card Deck: 26 Red, 26 Black; 4 Suits × 13; 12 Face Cards (`J, Q, K × 4`); 4 Aces (not face cards).
- OR = ADD (mutually exclusive) | AND = MULTIPLY (independent).