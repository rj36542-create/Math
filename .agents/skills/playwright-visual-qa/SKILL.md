---
name: playwright-visual-qa
description: Drives headless Playwright to boot the production preview, play real interactions (right + wrong answers, 3-turn re-queue, Victory Lap), capture the required PNG screenshots into qa_screenshots/, and enforce zero console errors, zero horizontal overflow and 44px tap targets.
---

# Playwright Visual QA (Math Mastery)

Use this skill whenever UI, curriculum data shown on screen, CSS, or session logic changes — and before any claim that the app "looks right".

## Command

```bash
npm run build
npx playwright install chromium        # once per machine (Linux also needs Chromium's system libs)
npm run qa:visual                      # scripts/qa-visual.ts (tsx + Playwright)
```

`qa:visual` reuses a preview server on `http://localhost:4173` if one answers; otherwise it starts `npx vite preview --port 4173 --strictPort` from `dist/` and stops it afterwards. `dist/index.html` must exist first. Override the URL with `QA_BASE_URL`.

Linux container note: if Chromium cannot start because shared libraries or a fontconfig default are absent and you have no root, extract Ubuntu `lib*.deb` runtime packages into a scratch folder, point `LD_LIBRARY_PATH` at their `usr/lib/x86_64-linux-gnu`, and set `FONTCONFIG_FILE` to a minimal config that lists a real font directory (for example DejaVu). This is an environment workaround only — none of it belongs in the repository.

## What the script does (do not remove checks)

1. **Desktop 1280×720**: loads `/`, waits for `start-duel:not([disabled])`, asserts 4 folders, 4 duration pills, locally loaded `Anton` + `Nunito`, zero external network requests, zero horizontal overflow, layout inside viewport, every visible button ≥ 44×44 px, no raw LaTeX in visible text, KaTeX present. Saves `qa_screenshots/01_home_desk_desktop.png`.
2. **Controls + drawer**: toggles the 20m and 10m pills, opens Quick Paper Reference, asserts `t1-prime-list` exists, types `prime` and checks the entry count drops, closes with Escape.
3. **Daily Paper Duel (10 min) with real answers**:
   - First card is answered **wrong on purpose** → asserts `data-result="miss"`, stamp text `MISS`, the card's shortcut text and "Queued again in 3 turns", and saves `03_miss_stamp_feedback.png`.
   - All other first-pass cards are answered right through the real UI for their game type: pad input + STAMP ANSWER, choice tiles, Forge tiles clicked in `shuffledTiles(card)` order, Slicer bucket.
   - Verifies the missed card reappears exactly on turn 5 (3 other turns later), 24 first-pass cards complete, and the game mix includes blitz + forge + slicer.
   - Captures play-state shots on the first blitz card (`02_paper_stamp_blitz.png`), first forge card (`04_cutout_formula_forge.png`, checks slot and tile counts), and first diagram slicer card (`05_sort_stamp_slicer_svg.png`, checks `data-has-diagram="true"` and the SVG inside `diagram-frame`). If the daily draw has no diagram slicer, it plays focused Part 3/Part 2 folder sessions until one appears.
4. **Victory Lap**: waits for `lap-intro`, asserts "VICTORY LAP", "FIX YOUR MISSES", "You missed 1 card", saves `07_victory_lap_intro.png` (extra, useful for docs), clicks START VICTORY LAP, replays the missed card correctly.
5. **Summary**: asserts 100% RECALL stamp, first-pass accuracy 96% (23/24), misses `1 / 1`, streak `1 day`, total answers `26` (24 + 1 re-queue + 1 lap), 24 cards in run; saves `06_victory_lap_summary.png`; returns to desk and checks the 1-day streak chip.
6. **Mobile 390×844**: fresh context, asserts no overflow/layout/tap-target violations, saves full-page `01_home_desk_mobile.png`; opens the reference drawer, searches `cone`, asserts an entry is found, closes with Escape.
7. **Error gate**: fails on any `console.error`, `pageerror`, missing required screenshot. Final line must be `QA VISUAL GATE PASSED`.

## After running

- Open **every** PNG in `qa_screenshots/` with an image viewer and check: 9-color palette only, crisp KaTeX with no clipping, readable contrast, no overlapping tape/buttons, paper borders intact, card fully visible in 1280×720.
- Common fixes: vertical fit (`desk` must be ≤ 720 px tall at 1280×720), aspect of the receipt, quadrant label clamping inside the plot, long formula scrolling inside its own box, neutral mouse position (`page.mouse.move(3, 3)`) before screenshots so hover gold does not look like a selected answer.
- Record real results (pass/fail, screenshot names and sizes, anything not verified) in `QA_REPORT.md`; never claim a visual check you did not perform.
