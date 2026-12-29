---
name: math-memory-science
description: Enforces the memory-science contract — FSRS-7 spaced repetition, active recall with gentle timing, Cover-Copy-Compare 3-turn miss re-queue, interleaving, mastery measured by 21-day stability, and the mandatory Victory Lap.
---

# Math Memory Science (Math Mastery)

Use this skill before changing scheduling, session building, answer handling, mastery, or any copy that makes claims about learning.

## What the app must guarantee

1. **FSRS-7 is the source of truth in the native engine.**
   - Crate: `fsrs = "=7.0.0"`; parameters: `DEFAULT_PARAMETERS` (34 FSRS-7 values); desired retention `0.9`.
   - Only `Again` (miss, rating 1) and `Good` (hit, rating 3) are scheduled — the app deliberately avoids asking learners to self-grade four buttons.
   - First exposure: Good → stability ≈ 3.9221 d, difficulty ≈ 3.5307, interval ≈ 4.7777 d. Again → stability ≈ 0.1104, difficulty ≈ 6.1686.
   - Miss due time is clamped to **10 minutes** (`AGAIN_MINIMUM_SECS`); the UI always uses the Cover-Copy-Compare 3-turn re-queue inside the session regardless of the FSRS minute-level interval.
   - A miss on a Review card → `Relearning` + `lapses += 1`; further misses stay in `Relearning` and do not increment `lapses` again.
   - Elapsed time passed to FSRS is whole days since `last_review` (UTC): `max(0, now - last_review) / 86400`.
   - Persist `stability`, `difficulty`, **`stability_fast`** (FSRS-7 short-term trace), `state`, `reps`, `lapses`, `last_review`, `due`.
   - Mastery = `state == Review && stability >= 21.0` days. One exposure cannot be "mastered"; the summary receipt showing 0% mastery after a fresh run is correct, not a bug.
2. **Browser fallback is honest.** Without Tauri the app runs on `LocalEngine` (`localStorage` key `math-mastery.v1`) with the same caps, interleaving, re-queue, state names and mastery threshold, but a deterministic FSRS-style curve (`fallbackSchedule`), not the `fsrs` crate. Copy must never claim the fallback uses the Rust crate.
3. **Active recall + explicit timing.**
   - One card on screen, answer before feedback. Per-card gentle countdown (`TURN_TIME_LIMIT`: blitz 20 s, forge 40 s, slicer 30 s); reaching zero never auto-fails — it only shows "TIME'S UP · KEEP GOING".
   - Correct answers auto-advance after ~1.3 s; a fallback "NEXT CARD" button is always present. Misses never auto-advance.
4. **Cover-Copy-Compare error correction.**
   - On a miss: big red `MISS` stamp, exact answer in KaTeX/paper label, 1-line memory shortcut, optional rule line, and the note "Queued again in 3 turns · Cover → Copy → Compare".
   - The missed card is re-inserted **3 other turns later** (`REQUEUE_TURNS = 3`, `requeueIndex = min(3, rest.length)`); near the end of the queue it clamps to the tail. Re-queued cards do not count as first-pass attempts.
   - Every card missed at least once in the main run must be cleared in the Victory Lap; the queue only empties when each is answered correctly.
5. **Interleaving.** Mix Parts 0–3 round-robin and mix blitz → forge → slicer inside each part's fresh pool. The seed is deterministic from `(UTC day, part filter, duration)` so the same day draws the same queue for a given progress state.
6. **Daily Paper Duel caps.** Durations `10 / 15 / 20 / 30` minutes only; target cards = `minutes * 60 / 25` → `24 / 36 / 48 / 72`. Invalid durations/parts are typed errors (`InvalidDuration`, `InvalidPart`).
7. **Victory Lap ("Fix Your Misses").** Mandatory intro card after the main queue empties with ≥1 miss; shows missed count/topics; replays only the missed cards; summary reaches "100% RECALL" only after every miss is cleared. A clean run goes straight to the summary.
8. **Progress overview.** Per part: `total`, `studied`, `mastered`, `due`, `masteryPct` (1 decimal), `averageStability`; plus `streakDays` (consecutive active UTC days ending today or yesterday), `reviewsToday`, `correctToday`, `accuracyToday` (0..1, 3 decimals), `totalCards`, `totalMastered`, `dueNow`.

## Invariants to test when touching this area

- `cargo test` covers: FSRS-7 initial Again/Good values, stability/interval growth on repeated Good, lapse behavior, 10-minute Again clamp, SQLite persistence across reopen, caps 24/36/48/72, part filters, determinism, 3-turn requeue index, streak/accuracy/mastery overview.
- `npm run test` covers the mirrored browser engine and queue math (`src/engine/engine.test.ts`, 23 tests).
- Never weaken these tests to get green; fix the behavior and add a regression assertion.

## Files that own these rules

- Rust: `src-tauri/src/scheduler.rs`, `session.rs`, `engine.rs`, `db.rs`; tests in `src-tauri/src/*` and `src-tauri/tests/engine_tests.rs`.
- TypeScript: `src/engine/localEngine.ts`, `queue.ts`, `gameUtils.ts`, `types.ts`; tests in `src/engine/engine.test.ts`.
- Session UI: `src/components/SessionView.tsx` (queue state, 3-turn re-queue, lap intro, summary), `SummaryReceipt.tsx`.
