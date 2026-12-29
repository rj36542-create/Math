# FREEBUFF MASTER PROMPT — 2D PAPER CUT-OUT MATH MASTERY APP (RUST + TAURI V2)

> **Repository:** `rj36542-create/Math`
> **Time Budget:** Up to 7 hours autonomous execution.
> **Goal:** Build a zero-bloat, tactile **2D Painted Paper Cut-Out** math game app in **Rust (Tauri v2 + `fsrs` v7 + SQLite)** with a lightweight TypeScript/React + SVG + KaTeX frontend that lets the user memorize **100% of Multiplication Tables (1–20) + Complete Mathematics Parts 1, 2 & 3 (Topics 1–13)** in **10–20 minutes per day (30 minutes max)**.

---

## MANDATORY PRE-FLIGHT READING ORDER
Before writing a single line of code, read all 6 root files from disk in full:
1. `01_FREEBUFF_MASTER_PROMPT.md` (this file)
2. `02_RULES.md` (locked 9-color Paper Cut-Out palette, anti-slop bans, Rust rules)
3. `03_SKILLS_AND_SETUP.md` (external skills to install + 3 local `.agents/skills/` to create & link)
4. `04_MATH_CURRICULUM_SPEC.md` (exact verified math content: Part 0 Tables 1–20 + Parts 1, 2 & 3 Topics 1–13)
5. `05_GAME_DESIGN_AND_MEMORY_SCIENCE.md` (FSRS-7 scheduling, Cover-Copy-Compare error correction, and the 4 minimal 2D mini-games)
6. `06_QA_AND_VERIFICATION.md` (hard Rust, Vitest, KaTeX, and Playwright visual screenshot gates)

---

## STRICT 7-HOUR PHASED EXECUTION PLAN

### Hour 0–1: Skills, Scaffolding & Architecture
1. Install and create all skills listed in `03_SKILLS_AND_SETUP.md` and wire them into `AGENTS.md`.
2. Scaffold a clean **Tauri v2** project (`src-tauri/` in Rust + `src/` in React/TypeScript/Vite) with:
   - Offline **KaTeX** math rendering (zero CDN dependency).
   - Offline Google Fonts (`Anton` or `Bebas Neue` for stamp headers + clean readable body font).
   - Rust crates: `fsrs` (v7 spaced repetition), `rusqlite` (bundled SQLite), `serde`, `serde_json`, `chrono`.
3. Create `src/theme/palette.ts` exporting the **exact 9 locked colors** from `02_RULES.md`.

### Hour 1–2.5: Complete Math Curriculum Data & Rust FSRS-7 Engine
1. Encode **100% of `04_MATH_CURRICULUM_SPEC.md`** into structured, unit-tested data modules covering:
   - **Part 0:** Multiplication Tables `1×1` through `20×10` (200 facts, grouped by 1–10 and 11–20).
   - **Part 1 (Topics 1–4):** Number Types, Primes 1–100, Divisibility 2–11, Squares 1–30, Cubes 1–15, Decimal Roots & Surds, 9 Exponent Laws, Master Fraction–Decimal–% Table (`1/2` to `1/25`), and Percentage Tricks.
   - **Part 2 (Topics 5–8):** 9 Algebraic Identities + Quadratics/Reciprocals, Ratios/Proportions/Variation, Profit/Loss/Discount/SI/CI/Rule of 72, and Set Theory/Venn Diagrams.
   - **Part 3 (Topics 9–13):** Measurement & Speed Conversions, Angles/Transversals/Polygons, 2D Perimeter & Area, 3D Volume & Surface Area + Euler's Formula, Coordinate Geometry, Statistics, and Probability (Coins, Dice, 52-Card Deck, OR/AND).
2. Implement the Rust backend commands (`src-tauri/src/`):
   - `get_daily_session(duration_mins, filter_part)` — builds an interleaved FSRS-7 queue capped to `10 / 15 / 20 / 30` minutes.
   - `submit_answer(card_id, is_correct, response_ms)` — updates FSRS-7 stability/difficulty in SQLite and triggers immediate **Cover-Copy-Compare** re-queue (3 turns later) on any miss.
   - `get_progress_overview()` — returns mastery % per Part (0, 1, 2, 3) and daily streak.
   - Include a browser-fallback localStorage adapter so the app also runs cleanly in Vite/Playwright without crashing outside Tauri.

### Hour 2.5–5: 2D Painted Paper Cut-Out UI & 4 Minimal Mini-Games
Build the tactile 2D Paper Cut-Out interface strictly following `02_RULES.md` and `05_GAME_DESIGN_AND_MEMORY_SCIENCE.md`:
1. **Home Desk (`DeskView`):**
   - Textured Night Teal (`#1F5F63`) desk backdrop with 4 taped Warm Paper (`#F1EBDD`) folders: **Tables 1–20**, **Part 1**, **Part 2**, **Part 3**, plus a giant **Daily Paper Duel** start button with `10m / 15m / 20m / 30m` timer pill selector.
2. **Game 1 — Paper Stamp Blitz:** Rapid-fire taped index cards with explicit timing, crisp answer pad / multiple choice, and red **`MISS`** stamp + 1-line mental shortcut on wrong answers.
3. **Game 2 — Cut-Out Formula Forge:** Torn cream formula cards with 1–2 blank slots; snap the right cut-out paper tile from 4 plausible distractors (e.g., `+ab` vs `-ab`).
4. **Game 3 — Sort & Stamp Slicer:** Fast classification / true-false / trap-spotter with custom 2D paper-cutout SVG diagrams (Primes, Divisibility, X/Z/F/C angles, Venn diagrams, math traps).
5. **Game 4 — Daily Paper Duel + "Fix Your Misses" Victory Lap:** One-click interleaved session across all unlocked parts, ending with a mandatory 2-minute miss-clearing round so every session ends at 100% recall.
6. **Quick Paper Reference Drawer:** Clean searchable cheat-sheet drawer for instant lookup (never replacing active recall).

### Hour 5–6.5: Automated Verification, Visual QA & Polish
Execute **every single gate** in `06_QA_AND_VERIFICATION.md`:
- `cargo fmt --check`, `cargo clippy -- -D warnings`, `cargo test`
- `npm run typecheck`, `npm run test` (curriculum math accuracy + KaTeX parse tests)
- Headless **Playwright** screenshot capture at `1280×720` (desktop) and `390×844` (mobile) across Home, all 3 mini-games, the MISS-stamp feedback state, and Victory Lap.
- Visually inspect every screenshot in `qa_screenshots/` and fix any overflow, contrast, KaTeX clipping, or paper-border bugs.

### Hour 6.5–7: Final Docs & Clean Push
- Write `QA_REPORT.md` (with exact command outputs and screenshot verification notes) and a clear `README.md` (how to run in browser or build native desktop app via Tauri).
- Commit and push cleanly to `main`.