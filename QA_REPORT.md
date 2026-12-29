# QA Report — Math Mastery (2D Painted Paper Cut-Out)

- **Run date:** 2026-12-29 (UTC), final consolidated run at 18:46 UTC.
- **Environment:** Linux x86_64 cloud VM, Node v24.22.1, npm 11.19.1, rustc 1.101.0.
- **Verdict:** every automated gate passes. **The Tauri desktop shell was not compiled or run here** (see [Not verified](#7-not-verified-limitations)).

## 1. Gate results

| # | Gate | Command | Exit | Result |
|---|---|---|---|---|
| 1 | Rust format | `cd src-tauri && cargo fmt --check` | 0 | Clean |
| 2 | Rust lints | `cd src-tauri && cargo clippy -- -D warnings` | 0 | Zero warnings |
| 3 | Rust tests | `cd src-tauri && cargo test` | 0 | **27 passed** (19 unit + 8 integration), 0 failed |
| 4 | TypeScript | `npm run typecheck` | 0 | `tsc --noEmit` clean |
| 5 | Frontend tests | `npm run test` | 0 | **54 passed** in 3 files (curriculum 28, KaTeX 3, engine 23) |
| 6 | Production build | `npm run build` | 0 | Built in 1.66 s; JS 570.91 kB (gzip 170.19 kB), CSS 86.35 kB (gzip 18.22 kB) |
| 7 | Visual + interaction QA | `npm run qa:visual` | 0 | **`QA VISUAL GATE PASSED`** — 267 `ok` checks, 8 screenshots |
| 8 | Production Rust static scan | script over `src-tauri/src/*.rs` before `#[cfg(test)]` | 0 | No `.unwrap()`, `.expect()`, `panic!`, `unreachable!`, `todo!`, `unimplemented!`, `unsafe` in the 10 production files |

The build prints Vite's advisory `Some chunks are larger than 500 kB after minification` because the app ships as one bundle (React + KaTeX + 663-card curriculum). It is a warning, not an error; no code-splitting was added.

## 2. Exact captured outputs

Log of the final consolidated run (package-manager banner lines and per-asset font list trimmed; all result lines kept):

```text
### date
2026-12-29T18:46:32Z
### npm run typecheck
> math-mastery-paper-cutout@1.0.0 typecheck
> tsc --noEmit

exit=0
### npm run test
 ✓ src/curriculum/katex.test.ts (3 tests) 255ms
 ✓ src/curriculum/curriculum.test.ts (28 tests) 173ms
 ✓ src/engine/engine.test.ts (23 tests) 62ms
 Test Files  3 passed (3)
      Tests  54 passed (54)
   Duration  1.61s (transform 308ms, setup 0ms, collect 531ms, tests 490ms, environment 0ms, prepare 178ms)
exit=0
### npm run build
dist/assets/index-CWArclxq.css                               86.35 kB │ gzip:  18.22 kB
dist/assets/index-D6GGx9FI.js                               570.91 kB │ gzip: 170.19 kB
(!) Some chunks are larger than 500 kB after minification. Consider:
✓ built in 1.66s
exit=0
### qa:visual
exit=0 ok_count=267
[1/6] Desktop home desk
[2/6] Duration pills + Quick Paper Reference drawer
[3/6] Daily Paper Duel: real answers, deliberate MISS, 3-turn re-queue
[4/6] Victory Lap: Fix Your Misses
[5/6] Summary receipt
[6/6] Mobile home desk + reference drawer (390×844)
  ok  all required screenshots captured (7 required, 8 written, incl. Victory Lap intro)

QA VISUAL GATE PASSED
Screenshots in qa_screenshots/:
  - 01_home_desk_desktop.png (1280×720)
  - 02_paper_stamp_blitz.png (1280×720)
  - 03_miss_stamp_feedback.png (1280×720)
  - 04_cutout_formula_forge.png (1280×720)
  - 05_sort_stamp_slicer_svg.png (1280×720)
  - 07_victory_lap_intro.png (1280×720)
  - 06_victory_lap_summary.png (1280×720)
  - 01_home_desk_mobile.png (390×844)
### cargo (src-tauri)
-- fmt
exit=0
-- clippy
    Finished `dev` profile [unoptimized + debuginfo] target(s) in 0.17s
exit=0
-- test
     Running unittests src/lib.rs (.../math_mastery_lib-...)
test result: ok. 19 passed; 0 failed; 0 ignored; 0 measured; 0 filtered out; finished in 0.03s
     Running tests/engine_tests.rs (.../engine_tests-...)
test result: ok. 8 passed; 0 failed; 0 ignored; 0 measured; 0 filtered out; finished in 0.05s
test result: ok. 0 passed; 0 failed; 0 ignored; 0 measured; 0 filtered out; finished in 0.00s
exit=0
```

Production Rust scan output (each line is `file CLEAN`):

```text
src/catalog.rs CLEAN
src/db.rs CLEAN
src/desktop.rs CLEAN
src/engine.rs CLEAN
src/error.rs CLEAN
src/lib.rs CLEAN
src/main.rs CLEAN
src/session.rs CLEAN
src/scheduler.rs CLEAN
src/time.rs CLEAN
```

Representative assertion lines from the final `qa:visual` log (`/tmp/final_qa.txt`, 267 `ok` lines in total):

```text
  ok  four paper topic folders on the desk
  ok  local Anton + Nunito fonts are loaded offline
  ok  zero external network requests (offline fonts + KaTeX)
  ok  mul:11x8: 3-turn re-queue note shown
  ok  turn 5: mul:11x8 renders in its blitz mini-game
  ok  3-turn re-queue verified in the live session
  ok  10-minute duel served exactly 24 first-pass cards (saw 24)
  ok  queue held 24 cards + 1 re-queued miss (saw 25 main-phase turns)
  ok  first-pass accuracy is 96% (23/24 first-pass hits): got 96%
  ok  daily streak shows 1 day: got "1 day"
  ok  total answers stamped = 26 (24 first pass + 1 re-queue + 1 Victory Lap)
  ok  desk streak chip shows 1 day after the session: got "1 DAY STREAK"
  ok  zero horizontal overflow · desktop home (scrollWidth 1280 ≤ 1280)
  ok  layout + 44px tap targets · desktop home
  ok  no raw LaTeX in UI text · desktop home
  ok  KaTeX rendered 3 formula(s) · desktop home
  ok  zero horizontal overflow · mobile reference drawer (scrollWidth 390 ≤ 390)
  ok  zero console errors and zero uncaught page errors
```

### Test coverage highlights

- **Rust (27):** FSRS-7 first-exposure values (Good → S≈3.9221, D≈3.5307, interval≈4.7777 d; Again → S≈0.1104, D≈6.1686), 10-minute Again clamp, Review→Relearning lapse increments once, Good→Review growth, mastery at Review && stability ≥ 21 days, duration caps 24/36/48/72, invalid duration/part rejections, part filters, deterministic sessions, interleaving mix (Part 0 all blitz; a 10-minute duel yields 12 blitz / 6 forge / 6 slicer), 3-turn requeue index, SQLite persistence across reopen, streak/accuracy/overview, catalog validation.
- **Vitest (54):** every arithmetic fact verified (200 table facts, squares 1–30, cubes 1–15, 25 primes with trap classification, divisibility rule applications, fraction table, 9 exponent laws, 9 identities checked numerically, geometry/angle/3D formula↔diagram matching, 13 topics ≥ 5 cards each, Rust catalog in sync, structural validity, reference completeness), every LaTeX string renders with `throwOnError: true` (2,288 strings), no raw LaTeX in plain-text fields, browser fallback schedule transitions, corrupted `localStorage` recovery, 3-turn queue math, streak logic.

## 3. Screenshot verification

All eight PNGs were opened and inspected visually after the final CSS change (folder masking-tape strips).

| File | Size | Inspected for |
|---|---|---|
| `qa_screenshots/01_home_desk_desktop.png` | 1280×720 | Desk fits the viewport exactly; tape on duel poster and all four folders; 4 duration pills; streak / mastery / today chips; nothing clipped or overlapping. |
| `qa_screenshots/01_home_desk_mobile.png` | 390×1058 (full page) | Single-column poster, 2×2 folders with tape, 44px pills and buttons, no sideways scroll. |
| `qa_screenshots/02_paper_stamp_blitz.png` | 1280×720 | Blitz card, prompt, numeric keypad, timer bar, HIT/MISS pills, no raw LaTeX. |
| `qa_screenshots/03_miss_stamp_feedback.png` | 1280×720 | Red MISS stamp, exact KaTeX answer, shortcut line, "Queued again in 3 turns" note. |
| `qa_screenshots/04_cutout_formula_forge.png` | 1280×720 | Blank slots + scrambled formula tiles, readable KaTeX tiles. |
| `qa_screenshots/05_sort_stamp_slicer_svg.png` | 1280×720 | Custom SVG diagram (transversal) on the Warm Paper frame + answer buckets. |
| `qa_screenshots/07_victory_lap_intro.png` | 1280×720 | Extra beyond the 7 required: mandatory "Fix Your Misses" intro card with missed count/topic. |
| `qa_screenshots/06_victory_lap_summary.png` | 1280×720 | 100% recall stamp, 96% first-pass accuracy, 24 cards in run, misses 1/1 cleared, 1-day streak, 26 answers; receipt sits fully inside 720 px. |

Additional visual probe (not part of `qa:visual`): a temporary Playwright render exercised every diagram kind produced by the curriculum (transversal X/Z/F/C, Venn 2-set ×4, polygons, solids, right triangle, dice, playing cards, quadrant, angle classes including 360°) and was deleted after use. It surfaced two label/ray clipping defects that were fixed in `src/components/Diagrams.tsx`.

## 4. Root causes found and fixed

| Symptom | Root cause | Fix |
|---|---|---|
| Rust: a second miss on a Relearning card fell back to Learning | Match in scheduler handled only Review→Relearning and let everything else fall through | `match prev_state`: Review→(Relearning, lapse +1); Relearning→(Relearning, +0) |
| Rust tests: daily duel game mix expected all three games in 10 minutes but Part 0 has only blitz cards | Wrong test expectation, not an engine bug (Part 0 = 6 of 24 cards all blitz; Parts 1–3 add 2 forge + 2 slicer each → 12/6/6) | Corrected expectations and added a dedicated Part 0 assertion |
| Quadrant diagram labels clipped at the plot edge | Labels anchored outside the axes for edge quadrants | Clamp label positions inside the SVG frame |
| Angle diagram ray too short / 360° rendered as a degenerate wedge | Ray length constant too small for reflex angles; no full-turn branch | Length scaled to radius; explicit 360° circle branch |
| Screenshots showed one answer tile highlighted gold on non-hover shots | Mouse pointer remained over the last clicked tile | Move pointer to (3, 3) before each screenshot |
| Desktop home taller than 720 px; summary overflowed | Content spacing/padding and receipt blocks too tall | Tightened `.desk` spacing and compressed receipt; `qa:visual` asserts layout + zero overflow at 1280×720 |
| `Math` component risked shadowing the global `Math` object | Named export `Math` | Renamed component to `Tex` (`src/components/Math.tsx`) |
| Topic folders lacked the spec's masking-tape corner strip | Tape pseudo-elements existed only on posters/cards/receipts | Added rotated translucent tape `::before` on `.folder` (alternating corners, smaller on mobile); re-ran build, QA, and inspected both home screenshots |

## 5. Skills used (and deviations)

| Skill | Source | How it was applied |
|---|---|---|
| `frontend-design` | `anthropics/skills`, installed via `npx skills add anthropics/skills --skill frontend-design -y` | Font pairing (Anton + Nunito), deliberate layout hierarchy, copy tone, self-critique against rendered screenshots. Deviation: the paper-cut-out spec overrides generic minimalism (tape, ink outlines, stamps, all-caps headlines are mandatory). |
| `av-rust-desktop-architecture`, `-bootstrap`, `-design`, `-develop`, `-grow`, `-ship` | `avatsaev/av-rust-desktop-app-builder-skill`, installed via `npx skills add avatsaev/av-rust-desktop-app-builder-skill -y` | Headless engine decoupled from Tauri commands; no panics/`unwrap`/`expect`/`unsafe` in non-test Rust; typed errors and input validation; thin command wrappers; lockfile committed; assets attributed in `ATTRIBUTION.md`. Deviations: kept the spec's single `src-tauri` crate instead of the skill's multi-crate workspace + `cargo xtask` + wasm target, and the desktop feature could not be compiled in this VM (missing WebKitGTK/GTK dev packages, no root). |
| `paper-cutout-2d-ui` | project-local (`.agents/skills/paper-cutout-2d-ui/SKILL.md`) | Governed the locked 9-color palette via `palette.ts`/CSS variables, tape, hard offset shadows, 44px targets, diagram and motion rules. |
| `math-memory-science` | project-local (`.agents/skills/math-memory-science/SKILL.md`) | Governed FSRS-7 values, binary Again/Good grading, 3-turn re-queue, caps, interleaving, 21-day mastery, Victory Lap, honest browser fallback wording. |
| `playwright-visual-qa` | project-local (`.agents/skills/playwright-visual-qa/SKILL.md`) | Governed `scripts/qa-visual.ts` assertions, screenshot list, and the manual inspection step. |
| `test-driven-development`, `verification-before-completion` | Freebuff account skills | Red→green tests for curriculum/scheduler/engine; ran every gate before reporting. |

No external skill was modified; `skills-lock.json` records installed commits, and `.claude/skills/*` symlinks point into `.agents/skills/*`.

## 6. Requirement checklist

- [x] Home Desk: 4 folders + Daily Paper Duel with 10/15/20/30-minute radio pills, streak/mastery/today chips, Quick Paper Reference.
- [x] Paper Stamp Blitz, Cut-Out Formula Forge, Sort & Stamp Slicer (numeric pad, tile assembly, classification/choice tiles; custom SVG diagrams).
- [x] Daily Paper Duel: 10/15/20/30 min → 24/36/48/72 cards, mixed Parts 0–3 and games, gentle per-card timing, instant MISS feedback, 3-turn re-queue, mandatory Victory Lap, summary receipt.
- [x] Rust commands `get_daily_session(duration_mins, filter_part)`, `submit_answer(card_id, is_correct, response_ms)`, `get_progress_overview()` with `fsrs = "=7.0.0"` and bundled SQLite, exercised by 27 Rust tests.
- [x] Browser fallback (`LocalEngine`, `localStorage` key `math-mastery.v1`) with the same API contract.
- [x] Locked 9-color palette in `src/theme/palette.ts`; no raw hex in `src/styles` or components.
- [x] Offline KaTeX + bundled fonts; zero external network requests during QA.
- [x] No raw LaTeX visible, no emojis, no generic SaaS UI, ≥ 44 px tap targets, zero horizontal overflow at 1280×720 and 390×844.
- [x] 663-card verified curriculum (200 + 244 + 68 + 151) with math-accuracy and KaTeX tests; Rust catalog generated and verified in sync.
- [x] Seven required screenshots present in `qa_screenshots/` (+ extra Victory Lap intro).
- [x] External skills installed (`frontend-design`, `av-rust-desktop-*`), three project-local skills, `AGENTS.md`, `README.md`, `QA_REPORT.md`, `ATTRIBUTION.md`.
- [x] Committed on a clean working tree and pushed to `rj36542-create/Math` `main`.

## 7. Not verified / limitations

1. **Tauri desktop shell (`--features desktop`) was not compiled or run.** The VM reports `pkg-config --exists webkit2gtk-4.1 gtk+-3.0` as missing and provides no root to install them, so `tauri`, `tauri-build`, `src-tauri/src/desktop.rs`, `src-tauri/src/main.rs`, `tauri.conf.json`, `capabilities/default.json`, and the desktop icons were written and reviewed but **not compiled**. `cargo fmt --check`, `cargo clippy -- -D warnings` and `cargo test` ran with default features (engine only, `desktop` off). To finish verification on a machine with Tauri prerequisites: `npm run desktop:dev`, answer one card in each game, confirm the SQLite file appears in the app data directory, and confirm the three invokes succeed.
2. **CSP is not hardened yet.** `tauri.conf.json` keeps `csp: null` (the generated default) because the desktop shell could not be runtime-tested; set a strict CSP (no remote origins, no inline script beyond Vite's built bundle) once the shell runs.
3. **Browser fallback ≠ Rust FSRS-7.** In a plain browser the scheduler is `fallbackSchedule` in `src/engine/localEngine.ts` (deterministic FSRS-style curve with matching states, caps, lapses and 21-day mastery). Only the native engine calls the `fsrs` 7.0.0 crate. Browser QA therefore verifies UI flows and contract behavior, not the crate.
4. **Playwright environment workaround.** Chromium from Playwright 1.66 could not load in this VM (missing shared libraries and default fontconfig). System libraries were extracted into `/tmp/pwlibs` and the gate was run with `LD_LIBRARY_PATH=/tmp/pwlibs/root/usr/lib/x86_64-linux-gnu:/tmp/pwlibs/root/lib/x86_64-linux-gnu FONTCONFIG_FILE=/tmp/pwlibs/fonts.conf npm run qa:visual`. None of this is in the repository; on a normal desktop `npx playwright install --with-deps chromium` is sufficient.
5. **Mobile screenshot is full-page** (390×1058), not a single 390×844 viewport, so the whole desk can be reviewed; the QA viewport was 390×844 and all overflow/tap-target checks ran at that viewport.
6. **Extras beyond the required set:** `qa_screenshots/07_victory_lap_intro.png` was added; `ATTRIBUTION.md` was added; folder tape strips were added to match the design spec.
7. **Build warning:** one JS chunk of 570.91 kB (> 500 kB advisory). Behaviour is unaffected; the app is offline and loads from local disk in the desktop shell.
8. **Mastery after one session is 0% by design:** first Good exposure gives FSRS stability ≈ 3.92 days, below the 21-day mastery threshold; the summary screenshot shows this honestly.
9. **`scripts/qa-visual.ts` is not covered by `tsc --noEmit`** (`tsconfig.json` includes `src` only); it is executed through `tsx` and fails loudly on assertions.
10. **Spec text vs data notes:** the fraction reference has 49 rows (all spec rows plus related unit fractions through 1/25 with exact fractions, decimals, and percentages); `3/7` is displayed as `42.85%` exactly as the curriculum table specifies (not rounded to 42.86%). No claim is made that every real-world fact is covered beyond the verified curriculum spec.

## 8. Reproducing the checks

```bash
npm install
npm run typecheck && npm run test && npm run build
npx playwright install chromium      # once per machine
npm run qa:visual

cd src-tauri
cargo fmt --check && cargo clippy -- -D warnings && cargo test
```

`npm run qa:visual` expects `dist/` to be fresh, reuses `http://localhost:4173` if it is already serving, and otherwise starts and stops `vite preview` itself.
