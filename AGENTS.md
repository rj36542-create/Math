# AGENTS.md — Math Mastery (2D Painted Paper Cut-Out)

This repository builds a zero-bloat, tactile math-memory desktop app: **Rust + Tauri v2 + `fsrs` 7.0.0 + bundled SQLite** in `src-tauri/`, and a thin **React + TypeScript + Vite + offline KaTeX** frontend in `src/`.

## 1. Specification files (read first)

These six root files are the source of truth. Read them before changing behavior or visuals:

1. `Freebuff 7-Hour Master Prompt.md` — scope, phases, deliverables (`01_FREEBUFF_MASTER_PROMPT.md` in the reading order).
2. `2D Paper Cut-Out Design & Engineering Rules.md` — locked 9-color palette, tactile rules, anti-slop bans, Rust/TS discipline (`02_RULES.md`).
3. `Skills Installation & Workspace Linking.md` — required skills and this linking file (`03_SKILLS_AND_SETUP.md`).
4. `Complete Verified Math Curriculum (Part 0 + Parts 1-3).md` — verified curriculum: Tables 1–20 and Topics 1–13 (`04_MATH_CURRICULUM_SPEC.md`).
5. `Memory Science & 4 Minimal 2D Mini-Games.md` — FSRS-7, Cover-Copy-Compare, interleaving, Victory Lap, four mini-games (`05_GAME_DESIGN_AND_MEMORY_SCIENCE.md`).
6. `Automated QA & Playwright Visual Verification Gates.md` — hard QA gates (`06_QA_AND_VERIFICATION.md`).

`Complete Mathematics Reference (Parts 1, 2 & 3).pdf` is the printable reference companion that the curriculum spec was verified against.

## 2. Skills (read before the matching work)

Installed external skills (`.agents/skills/`):

- `.agents/skills/frontend-design/SKILL.md` — from `anthropics/skills` (`npx skills add anthropics/skills --skill frontend-design -y`). Applied to type pairing, layout discipline, copywriting, self-critique against screenshots. **The paper-cut-out brief overrides generic style defaults** (all-caps stamps, eyebrows, middle dots and arrows are mandated by the spec).
- `.agents/skills/av-rust-desktop-architecture/SKILL.md`, `av-rust-desktop-bootstrap/SKILL.md`, `av-rust-desktop-design/SKILL.md`, `av-rust-desktop-develop/SKILL.md`, `av-rust-desktop-grow/SKILL.md`, `av-rust-desktop-ship/SKILL.md` — from `avatsaev/av-rust-desktop-app-builder-skill`. Applied: headless engine without UI toolkit, no panics/`unwrap`/`expect`/`unsafe` in non-test Rust, hostile-input validation, thin Tauri command layer. Deviations: the project keeps the spec's single `src-tauri` crate (not the skill's multi-crate workspace / `cargo xtask ci` / wasm target), and the desktop feature could not be compiled in the build VM (see `QA_REPORT.md`).

Project-local skills (created for this repo):

- `.agents/skills/paper-cutout-2d-ui/SKILL.md` — palette, tape, ink outlines, hard shadows, typography, spring motion, SVG diagrams, 44px targets.
- `.agents/skills/math-memory-science/SKILL.md` — FSRS-7 contract, 3-turn Cover-Copy-Compare, interleaving, 21-day mastery, Victory Lap, honest browser fallback.
- `.agents/skills/playwright-visual-qa/SKILL.md` — how to run and extend `npm run qa:visual`, what it asserts, and how to inspect screenshots.

Freebuff account skills used during the build: `test-driven-development`, `verification-before-completion`.

## 3. Commands (exact gates)

```bash
# Frontend (Node 20+; run `npm install` once)
npm run typecheck        # tsc --noEmit (strict)
npm run test             # vitest run — curriculum accuracy, KaTeX parse of every string, browser engine
npm run build            # typecheck + vite build → dist/
npm run qa:visual        # Playwright gate → qa_screenshots/ (requires `npx playwright install chromium`)
npm run export:catalog   # regenerate src-tauri/src/catalog.json after curriculum id changes
npm run dev              # Vite dev server on http://localhost:1420
npm run preview          # production preview on http://localhost:4173

# Rust engine (in src-tauri/)
cargo fmt --check
cargo clippy -- -D warnings
cargo test               # unit + integration tests; default features = [] so it runs headless

# Desktop shell (needs Tauri v2 OS prerequisites: webkit2gtk-4.1 + gtk+-3.0 dev on Linux)
npm run desktop:dev      # tauri dev --features desktop
npm run desktop:build    # tauri build --features desktop
```

All gates must pass before any "done" or push claim. Visual changes are not done until the new PNGs in `qa_screenshots/` have been opened and inspected.

## 4. Architecture map

```
src/
  theme/palette.ts          locked 9 colors + CSS var injection (only place with hex values in src/)
  curriculum/               663 cards as typed data + math-accuracy & KaTeX tests
    types.ts helpers.ts topics.ts tables.ts part1.ts part2.ts part3.ts reference.ts index.ts
  engine/                   shared MathEngine contract (types.ts), queue math, game utils
    localEngine.ts          browser fallback (localStorage `math-mastery.v1`, deterministic FSRS-style curve)
    tauriEngine.ts          invokes Rust commands when `window.__TAURI_INTERNALS__` exists
  components/               DeskView, SessionView, GameCards, SummaryReceipt, ReferenceDrawer,
                            Diagrams (custom SVGs), Math (KaTeX), Icons, PaperGrain, Math helper
  styles/app.css            all styling via CSS variables + color-mix; responsive 1280×720 / 390×844
src-tauri/
  src/catalog.json          generated 663-entry catalog shared with Rust
  src/time.rs               UTC date/timestamp helpers (no external date crate)
  src/error.rs              typed EngineError → Result<T, String> at the command boundary
  src/catalog.rs            embedded catalog + validation
  src/scheduler.rs          FSRS-7 wrapper (fsrs 7.0.0, DEFAULT_PARAMETERS, retention 0.9)
  src/db.rs                 SQLite schema v1 (PRAGMA user_version), cards/reviews/daily_stats/sessions
  src/session.rs            deterministic caps 24/36/48/72, interleaving, 3-turn requeue index
  src/engine.rs             Engine facade: get_daily_session, submit_answer, get_progress_overview
  src/desktop.rs            Tauri commands + window setup (feature = "desktop")
  tests/engine_tests.rs     end-to-end engine tests (caps, FSRS transitions, persistence, overview)
scripts/qa-visual.ts        Playwright gate script
qa_screenshots/             committed screenshots (desktop + mobile + games + MISS + Victory Lap + summary)
```

## 5. Non-negotiable engineering rules

- **Rust:** no `.unwrap()`, `.expect()`, `panic!`, `unreachable!`, `todo!` or `unsafe` in non-test code (`src-tauri/src/*.rs` production sections are scanned clean). Command handlers return `Result<T, String>`. `EngineError` is the only error type inside the engine. Validate duration (`10/15/20/30`), part filter (`None | 0..=3`), card id, and `response_ms >= 0`.
- **FSRS-7:** native scheduling goes through `fsrs = "=7.0.0"` with default parameters. Persist `stability_fast`. A miss on Review enters Relearning and counts one lapse; further misses stay in Relearning. Mastery = Review && stability ≥ 21 days. The TS fallback only mirrors the contract; it must not be described as the FSRS crate.
- **Catalog single source:** card ids live in `src/curriculum/*.ts`; run `npm run export:catalog` after any id/game/part change (a curriculum test verifies `src-tauri/src/catalog.json` is current).
- **TypeScript:** `strict: true`, no `any`, no TODO/PLACEHOLDER stubs. Every card's math must be asserted in `src/curriculum/*.test.ts`; every KaTeX string must render with `throwOnError: true` (`katex.test.ts`).
- **UI:** colors only through `src/theme/palette.ts` / CSS variables; KaTeX only (no raw LaTeX visible); no emojis; ≥ 44×44 px tap targets; zero horizontal overflow; offline fonts (`@fontsource`) and offline KaTeX CSS.
- **Tests are the gate:** never weaken or delete a test to get green. Add a regression test for every bug fix. Report only what actually ran.

## 6. Session and game contract (frontend ↔ Rust)

| Frontend call (`src/engine/tauriEngine.ts`) | Rust command (`src-tauri/src/desktop.rs`) | Engine method |
|---|---|---|
| `invoke('get_daily_session', { durationMins, filterPart })` | `get_daily_session(duration_mins, filter_part)` | `Engine::get_daily_session` |
| `invoke('submit_answer', { cardId, isCorrect, responseMs })` | `submit_answer(card_id, is_correct, response_ms)` | `Engine::submit_answer` |
| `invoke('get_progress_overview')` | `get_progress_overview()` | `Engine::get_progress_overview` |

Payload shapes are camelCase and identical between `LocalEngine` and the Rust structs (`SessionPlan`, `PlannedCard`, `AnswerResult`, `ProgressOverview`, `PartProgress`). Keep them in sync when either side changes.

## 7. Known environment limits (see `QA_REPORT.md`)

- The build VM has no `webkit2gtk-4.1` / `gtk+-3.0` development packages and no root, so the `desktop` feature and Tauri window were **not compiled or run** there. The engine (default features) is compiled, linted, and tested. On a machine with Tauri prerequisites, run `npm run desktop:dev` to verify the shell.
- Headless Chromium in that VM required local copies of missing shared libraries and fontconfig; that workaround is environment-only and not part of the repository.
