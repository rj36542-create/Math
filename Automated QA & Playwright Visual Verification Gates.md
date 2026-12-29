# 06 — AUTOMATED QA & VISUAL VERIFICATION GATES

**HARD RULE:** Do NOT declare the build complete or push final code until **every gate below passes with 0 errors**.

---

## 1. Rust Backend Gates (`src-tauri/`)
```bash
cd src-tauri
cargo fmt --check
cargo clippy -- -D warnings
cargo test
```
Must verify:
- FSRS-7 scheduling transitions (`Again`, `Good`) update stability/due dates deterministically.
- SQLite persistence reads/writes progress cleanly without panics.
- Session builder respects `10 / 15 / 20 / 30` minute caps and 3-turn Cover-Copy-Compare miss re-queuing.

---

## 2. Frontend, Math Accuracy & KaTeX Gates (`src/`)
```bash
npm run typecheck
npm run test
npm run build
```
Must include unit tests verifying:
- **100% Curriculum Coverage:** All 200 Multiplication Table facts (`1×1`–`20×10`) + all 13 Topics across Parts 1–3 are present.
- **Zero Wrong Answers:** Automated math-assertion tests validate squares, cubes, primes, fraction-to-% conversions, and formula answers.
- **Zero Broken LaTeX:** Every card's KaTeX string parses cleanly via `katex.renderToString(..., { throwOnError: true })`.

---

## 3. Headless Playwright Visual QA Gate (`qa_screenshots/`)
Write and run an automated Playwright script (`npm run qa:visual`) that:
1. Launches the production preview (`1280×720` desktop AND `390×844` mobile).
2. Asserts **0 console errors**, **0 uncaught page errors**, and **0 horizontal overflow**.
3. Plays through real interactions and captures PNG screenshots into `qa_screenshots/`:
   - `01_home_desk_desktop.png` & `01_home_desk_mobile.png`
   - `02_paper_stamp_blitz.png`
   - `03_miss_stamp_feedback.png` (proving the red `MISS` stamp + instant answer/shortcut reveal)
   - `04_cutout_formula_forge.png`
   - `05_sort_stamp_slicer_svg.png`
   - `06_victory_lap_summary.png`
4. **Visually inspect every captured PNG** to confirm the 9-color Painted Paper Cut-Out aesthetic, crisp KaTeX math, readable contrast, and zero clipped elements.

---

## 4. Final Deliverables
- Commit `QA_REPORT.md` summarizing all command outputs and screenshot checks.
- Commit `README.md` with clear instructions to run in browser (`npm run dev`) or build the native Rust/Tauri app (`npm run tauri dev` / `npm run tauri build`).