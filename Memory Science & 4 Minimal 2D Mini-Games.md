# 05 — COGNITIVE SCIENCE & 4 MINIMAL 2D PAPER MINI-GAMES

## 1. Designed for 10–20 Minutes/Day (30 Min Max)
Passive re-reading fails. To lock Tables 1–20 + Parts 1, 2 & 3 into permanent memory in short daily play sessions, the app enforces **5 proven cognitive mechanisms**:
1. **FSRS-7 Spaced Repetition (Rust `fsrs` crate):** Automatically surfaces due cards right before you forget them.
2. **Active Recall + Explicit Timing:** Every prompt requires retrieval under a gentle, visible paper-clock timer.
3. **Cover-Copy-Compare Immediate Error Correction:** When you miss a card, a bold red **`MISS`** stamp slams down, immediately reveals the **exact right answer + 1-line mental shortcut**, and silently re-inserts that exact card **3 turns later** in the same session.
4. **Interleaved Practice:** Mixes related formulas (e.g., `a³+b³` vs `a³-b³`, Cylinder vs Cone) so your brain learns to tell traps apart.
5. **Mandatory "Fix Your Misses" Victory Lap:** The last ~2 minutes of every session replays only the cards you missed until you hit 100%.

---

## 2. The 4 Minimal 2D Paper Mini-Games

### Game 1: Paper Stamp Blitz (Speed Recall)
- **Best For:** Tables 1–20, Squares 1–30, Cubes 1–15, Decimal Roots, Fraction–Decimal–% Table, Unit/Speed Conversions.
- **Loop:** Taped Warm Paper index card slides onto the Night Teal desk -> tap answer or type number -> crisp green/aqua stamp on hit, red **`MISS`** stamp + shortcut + 3-turn re-queue on miss.

### Game 2: Cut-Out Formula Forge (Cloze Tile Builder)
- **Best For:** Algebraic Identities, Exponent Laws, Ratios, Financial Math (SI/CI/Discount), 2D/3D Geometry, Coordinate Geometry, Statistics, Probability.
- **Loop:** A torn cream formula card displays an equation with 1–2 missing paper slots -> snap the right cut-out paper tile from 4 plausible distractors (e.g., `+ab` vs `-ab`, `1/3` vs `4/3`). Wrong tiles bounce back with the sign/derivation rule and re-queue 3 turns later.

### Game 3: Sort & Stamp Slicer (Trap & Diagram Discrimination)
- **Best For:** Number Types, Primes 1–100 (including traps like `51, 57, 87, 91`), Divisibility 2–11, Transversal Angles (`X/Z/F/C`), Set Operations, 52-Card Deck facts, and Math Traps ($\sqrt{a+b} \ne \sqrt{a}+\sqrt{b}$).
- **Loop:** Shows a custom 2D paper-cutout SVG diagram or number card -> player stamps the correct category bucket before time runs out.

### Game 4: Daily Paper Duel (One-Click 10–30 Min Run)
- **Best For:** Daily all-in-one habit.
- **Loop:** User picks `10m / 15m / 20m / 30m` -> Rust FSRS-7 engine builds a balanced interleaved queue across **Part 0 + Part 1 + Part 2 + Part 3** mixing Games 1, 2, and 3 -> ends with the **"Fix Your Misses" Victory Lap** and a taped Paper Summary Receipt showing accuracy, streak, and mastery % per Part.