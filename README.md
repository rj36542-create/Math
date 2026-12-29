# Math Mastery — 2D Painted Paper Cut-Out

A tactile, offline-first math-memory trainer: **663 verified cards** covering Tables 1–20 and Complete Mathematics Parts 1–3, scheduled by **FSRS-7**, wrapped in a hand-cut paper desk in nine locked colors.

- **Native desktop app:** Rust + Tauri v2 + bundled SQLite + [`fsrs`](https://crates.io/crates/fsrs) `=7.0.0` (`src-tauri/`).
- **Thin frontend:** React 18 + TypeScript + Vite + offline KaTeX + bundled fonts (`src/`).
- **Browser fallback:** the same app runs in a plain browser with `localStorage` persistence so you can try it without a Rust toolchain.

![Home desk](qa_screenshots/01_home_desk_desktop.png)

## What you get

| Surface | What it does |
|---|---|
| **Home Desk** | Night Teal desk with taped poster cards, streak / mastery / today chips, Quick Reference drawer, a one-click **Daily Paper Duel** with 10 / 15 / 20 / 30-minute radio pills, and four taped topic folders (Tables 1–20, Part 1, Part 2, Part 3). |
| **Paper Stamp Blitz** | Numeric recall under a gentle countdown. Type the answer, slam STAMP ANSWER. Reaching 0:00 never fails you. |
| **Cut-Out Formula Forge** | Formula assembly: tap scrambled paper tiles in order to build the formula. |
| **Sort & Stamp Slicer** | Tap the matching bucket (or the right concept tile) for concept, diagram, and classification cards — arrows, Venn diagrams, triangles, angle rules, solids, dice, cards. |
| **Daily Paper Duel** | One interleaved run across Parts 0–3 and all three games, capped at 24 / 36 / 48 / 72 cards for 10 / 15 / 20 / 30 minutes (25 s per card budget). |
| **Fix Your Misses Victory Lap** | Missed cards get a red MISS stamp, the exact KaTeX answer, a memory shortcut, and return **three turns later**. Every missed card is replayed in a mandatory Victory Lap before the session can close at 100% recall. |
| **Quick Paper Reference** | Searchable formula sheet, one tab per part, with the same KaTeX and SVG diagrams. |

More screenshots: [Paper Stamp Blitz](qa_screenshots/02_paper_stamp_blitz.png) · [MISS feedback](qa_screenshots/03_miss_stamp_feedback.png) · [Cut-Out Formula Forge](qa_screenshots/04_cutout_formula_forge.png) · [Sort & Stamp Slicer](qa_screenshots/05_sort_stamp_slicer_svg.png) · [Victory Lap](qa_screenshots/07_victory_lap_intro.png) · [Summary receipt](qa_screenshots/06_victory_lap_summary.png) · [Mobile desk](qa_screenshots/01_home_desk_mobile.png)

## Quick start (browser)

Requires Node.js 20+ (built and tested with Node 24).

```bash
npm install
npm run dev          # http://localhost:1420
```

Production build and preview:

```bash
npm run build        # tsc --noEmit + vite build → dist/
npm run preview      # http://localhost:4173
```

In the browser the app uses `LocalEngine` (deterministic FSRS-style curve, state in `localStorage` key `math-mastery.v1`). It mirrors the native contract but does not run the Rust `fsrs` crate.

## Native desktop app (Rust + Tauri v2)

Prerequisites (see the [Tauri v2 prerequisites](https://v2.tauri.app/start/prerequisites/)):

- Rust stable (built with 1.101) and Cargo.
- Linux: `libwebkit2gtk-4.1-dev`, `libgtk-3-dev`, `librsvg2-dev`, `libayatana-appindicator3-dev` (or `libappindicator3-dev`), `patchelf`, and a C compiler.
- macOS: Xcode Command Line Tools. Windows: MSVC Build Tools + WebView2 (preinstalled on Windows 11) + NSIS/WiX for installers.

```bash
npm install
npm run desktop:dev      # tauri dev --features desktop
npm run desktop:build    # tauri build --features desktop
```

When the app runs inside Tauri (`window.__TAURI_INTERNALS__` is present), `src/engine/tauriEngine.ts` invokes the three Rust commands:

| Command | Arguments | Returns |
|---|---|---|
| `get_daily_session` | `duration_mins` (10, 15, 20, 30), `filter_part` (`null` or `0..=3`) | `SessionPlan` — deterministic `session_id`, `target_cards`, `cards[]` |
| `submit_answer` | `card_id`, `is_correct`, `response_ms` (≥ 0) | `AnswerResult` — FSRS-7 `state`, `stability`, `difficulty`, `interval_days`, `due_at`, `lapses`, `mastered`, `requeue_index` |
| `get_progress_overview` | — | `ProgressOverview` — per-part studied/mastered/due/mastery %, streak, today's accuracy |

The SQLite database is created at `<app data dir>/math-mastery.sqlite3` with a `PRAGMA user_version`-gated schema (`cards`, `reviews`, `daily_stats`, `sessions`). The `tauri` and `tauri-build` dependencies are optional behind the `desktop` Cargo feature (off by default), so `cargo test`, `cargo clippy` and `cargo fmt` work headlessly without a windowing toolkit.

## Curriculum — 663 cards

| Part | Cards | Content |
|---|---|---|
| **Part 0 — Tables 1–20** | 200 | Every fact 1×1 … 20×20 exactly once, with reverse-division prompts (e.g. 119 ÷ 17 = 7) and squares/cubes/fraction links. |
| **Part 1 — Number Systems** | 244 | Number vocabulary, primes & traps (the 25 primes to 100), divisibility rules 2–11, squares 1–30, cubes 1–15, decimal roots, 9 exponent laws, fractions 1/2 … 1/25 with percentage/decimal equivalents. |
| **Part 2 — Algebra, Ratio, Finance & Sets** | 68 | 9 algebraic identities, quadratic shortcuts, ratio & proportion & variation, profit/loss, SI/CI, set theory with Venn diagrams. |
| **Part 3 — Measurement, Geometry, Data & Chance** | 151 | Unit conversions, speed factors, transversals & angle rules (X/Z/F/C), triangles, polygons, 2D & 3D solids, coordinate geometry & quadrants, basic statistics, probability, dice and playing cards. |

Topics: 13 across Parts 1–3, each with a reference sheet in the Quick Reference drawer. Every arithmetic fact, rule and formula is asserted in `src/curriculum/curriculum.test.ts`; all 2,288 LaTeX strings are parsed by KaTeX with `throwOnError: true` in `src/curriculum/katex.test.ts`. The Rust side embeds the same catalog (`src-tauri/src/catalog.json`, regenerated with `npm run export:catalog`).

## Memory science

- **FSRS-7** via `fsrs = "=7.0.0"` default parameters, desired retention 0.9. Grades are binary: miss → Again, hit → Good. A Review lapse moves the card to Relearning and increments `lapses` once. Misses are clamped to a 10-minute minimum interval.
- **21-day mastery:** a card is mastered only when it is in Review with stability ≥ 21 days. A first correct exposure gives stability ≈ 3.92 days, so the first summary honestly shows 0% mastery.
- **Cover–Copy–Compare:** misses return after three other turns; the correct answer and a one-line memory shortcut are shown instead of a generic "wrong".
- **Interleaving:** daily runs mix Parts 0–3 round-robin and rotate Blitz → Forge → Slicer. Sessions are deterministic for the same UTC day, filter, duration and card state.
- **Gentle timing:** per-card countdown (20 s blitz / 40 s forge / 30 s slicer) prompts but never auto-fails.

## Commands

| Command | Purpose |
|---|---|
| `npm run dev` | Vite dev server on port 1420. |
| `npm run typecheck` | `tsc --noEmit` (strict). |
| `npm run test` | Vitest: curriculum accuracy (28), KaTeX rendering (3), browser engine & queue (23). |
| `npm run build` | Typecheck + production build to `dist/`. |
| `npm run qa:visual` | Playwright visual + interaction gate → PNGs in `qa_screenshots/`. Needs `npx playwright install chromium` once. |
| `npm run export:catalog` | Regenerate `src-tauri/src/catalog.json` from the TS curriculum. |
| `npm run desktop:dev` / `desktop:build` | Tauri v2 shell with `--features desktop`. |
| `cd src-tauri && cargo fmt --check` | Rust formatting gate. |
| `cd src-tauri && cargo clippy -- -D warnings` | Rust lint gate (zero warnings allowed). |
| `cd src-tauri && cargo test` | 19 unit + 8 integration tests: FSRS-7 schedule values, 10-minute Again clamp, Relearning lapses, caps, interleaving, determinism, SQLite persistence, overview. |

## Project layout

```
src/
  theme/palette.ts        locked 9 colors (only place in src/ with hex values)
  curriculum/             typed cards, topics, tables, reference sheets, math tests
  engine/                 MathEngine contract, browser fallback, Tauri bridge, queue & game utils
  components/             DeskView, SessionView, GameCards, SummaryReceipt, ReferenceDrawer,
                          Diagrams (custom SVG), Math (KaTeX), Icons, PaperGrain
  styles/app.css          all visual rules using CSS variables + color-mix
scripts/                  qa-visual.ts (Playwright gate), export-catalog.ts
src-tauri/                Rust crate: scheduler, db, session, engine, desktop commands, tests, icons
.agents/skills/           installed external skills + three project-local skills
qa_screenshots/           committed verification screenshots
AGENTS.md                 guide for contributors and coding agents
QA_REPORT.md              exact gate outputs, root causes fixed, skill usage, limitations
ATTRIBUTION.md            font / library licences
```

## Verification and limitations

Final gate status and exact command outputs are in [`QA_REPORT.md`](QA_REPORT.md). Summary of what was and was not verified:

- **Verified here:** `cargo fmt --check`, `cargo clippy -- -D warnings`, `cargo test` (27 passed), `npm run typecheck`, `npm run test` (54 passed), `npm run build`, and `npm run qa:visual` (267 assertions, 8 screenshots inspected).
- **Not verified here:** the Tauri desktop shell (`--features desktop`) was **not compiled or run** in the build VM because the WebKitGTK/GTK development packages are not installed and there is no root access. `src-tauri/src/desktop.rs`, `tauri.conf.json`, and `capabilities/default.json` were written against the Tauri v2 API but need `npm run desktop:dev` on a machine with Tauri prerequisites. `tauri.conf.json` keeps `csp: null` (Tauri default); set a strict CSP after verifying the shell.
- The Playwright run needed locally extracted Chromium runtime libraries on that VM; this affects only the test environment, not the app.

## Licence and attribution

Third-party fonts (Anton, Bebas Neue, Nunito — SIL OFL 1.1), KaTeX (MIT) and library licences are listed in [`ATTRIBUTION.md`](ATTRIBUTION.md).
