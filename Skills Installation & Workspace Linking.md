# 03 — SKILLS INSTALLATION, LOCAL SKILLS & `AGENTS.md` LINKING

Before building the app, install the external skills below, create the 3 project-local skills inside `.agents/skills/`, and register all of them in `AGENTS.md` at the repo root.

---

## 1. Install External Skills (If Network/CLI Available)
Run:
```bash
npx skills add anthropics/skills --skill frontend-design -y
npx skills add avatsaev/av-rust-desktop-app-builder-skill -y
```
*(If offline or if `npx skills` is unavailable in the environment, log the fallback in `QA_REPORT.md` and rely on the 3 local `.agents/skills/` below.)*

---

## 2. Create 3 Project-Local Skills in `.agents/skills/`

### A. `.agents/skills/paper-cutout-2d-ui/SKILL.md`
- **Purpose:** Enforces the 9-color Painted Paper Cut-Out aesthetic (`#1F5F63` Night Teal desk, `#F1EBDD` Warm Paper taped cards, `#1C1C18` Deep Ink outlines + hard offset drop shadows, `Anton`/`Bebas Neue` stamps, springy stamp slams, and custom 2D SVG geometry/Venn/probability illustrations).
- **Hard Rule:** Rejects generic Tailwind SaaS cards, neon glows, glassmorphism, and unstyled text dumps.

### B. `.agents/skills/math-memory-science/SKILL.md`
- **Purpose:** Enforces scientifically proven fast memorization mechanics:
  - **FSRS-7** spaced repetition intervals via Rust `fsrs` crate.
  - **Active Recall + Explicit Timing** (no passive reading).
  - **Cover-Copy-Compare Immediate Error Correction:** Every wrong answer shows the exact correct answer + 1-line mental shortcut, then silently re-queues that exact card **3 turns later** in the same session.
  - **Interleaving & Victory Lap:** Mixes related topics and ends every 10–30 min run with a mandatory "Fix Your Misses" round.

### C. `.agents/skills/playwright-visual-qa/SKILL.md`
- **Purpose:** Drives headless Playwright to boot the app, play through real interactions (correct + wrong answers to verify the red `MISS` stamp and 3-turn re-queue), capture full-page PNGs at `1280×720` and `390×844` into `qa_screenshots/`, check for zero console errors and zero horizontal overflow, and verify KaTeX rendering.

---

## 3. Link Everything in `AGENTS.md` (Repo Root)
Create `AGENTS.md` at the repository root listing:
- The 6 specification files (`01`–`06`)
- All installed external + `.agents/skills/` paths
- Exact build, test, and QA commands (`cargo test`, `npm run test`, `npm run qa:visual`).