import { describe, expect, it } from 'vitest';
import { ALL_CARDS, CARD_BY_ID, CARDS_BY_PART, SECONDS_PER_CARD } from '../curriculum/index';
import type { PartId } from '../curriculum/types';
import {
  LocalEngine,
  applyTurnOutcome,
  fallbackSchedule,
  requeueInsertIndex,
  targetCountFor,
} from './index';
import type { StorageLike } from './types';

const MS_DAY = 86_400_000;
const MS_MIN = 60_000;

class MemoryStorage implements StorageLike {
  private readonly data = new Map<string, string>();
  getItem(key: string): string | null {
    return this.data.get(key) ?? null;
  }
  setItem(key: string, value: string): void {
    this.data.set(key, value);
  }
  removeItem(key: string): void {
    this.data.delete(key);
  }
  raw(key: string): string | undefined {
    return this.data.get(key);
  }
  poison(key: string, value: string): void {
    this.data.set(key, value);
  }
}

function makeClock(startMs: number) {
  let current = startMs;
  return {
    now: () => new Date(current),
    advanceDays: (days: number) => {
      current += Math.round(days * MS_DAY);
    },
    advanceMs: (ms: number) => {
      current += ms;
    },
    get: () => current,
  };
}

const START = Date.UTC(2026, 0, 10, 9, 0, 0);

function freshEngine() {
  const storage = new MemoryStorage();
  const clock = makeClock(START);
  return { storage, clock, engine: new LocalEngine(storage, clock.now) };
}

describe('Session builder — duration caps and budgets', () => {
  it('maps 10 / 20 / 30 / 60 / 90 / 120 / 150 / 200 minutes to 24 / 48 / 72 / 144 / 216 / 288 / 360 / 480 cards at 25 s per card', () => {
    const durations = [10, 20, 30, 60, 90, 120, 150, 200];
    expect(durations.map(targetCountFor)).toEqual([24, 48, 72, 144, 216, 288, 360, 480]);
    for (const mins of durations) {
      expect(targetCountFor(mins) * SECONDS_PER_CARD).toBeLessThanOrEqual(mins * 60);
    }
  });

  it('rejects durations outside the 8 presets (including the retired 15-minute slot)', () => {
    const { engine } = freshEngine();
    for (const bad of [0, 5, 12, 15, 25, 45, -10]) {
      expect(() => engine.buildSession(bad, null)).toThrow(/Invalid duration/);
    }
    expect(() => engine.buildSession(10, 4 as unknown as PartId)).toThrow(/Invalid part filter/);
  });

  it('caps a fresh Daily Paper Duel exactly to each duration target', () => {
    for (const [mins, expected] of [[10, 24], [20, 48], [30, 72], [60, 144], [90, 216], [120, 288], [150, 360], [200, 480]] as const) {
      const { engine } = freshEngine();
      const plan = engine.buildSession(mins, null);
      expect(plan.durationMins).toBe(mins);
      expect(plan.targetCount).toBe(expected);
      expect(plan.cards).toHaveLength(expected);
      expect(plan.filterPart).toBeNull();
      for (const c of plan.cards) {
        expect(CARD_BY_ID.has(c.cardId)).toBe(true);
        expect(c.isReview).toBe(false);
        expect(c.due).toBeNull();
        expect(c.cycle).toBeGreaterThanOrEqual(0);
      }
      // Up to 60 minutes a full duel draws unique cards across Parts 0–3.
      if (mins <= 60) expect(new Set(plan.cards.map((c) => c.cardId)).size).toBe(expected);
    }
  });

  it('balances a Daily Paper Duel evenly across Parts 0–3 and mixes all three mini-games', () => {
    const { engine } = freshEngine();
    const plan = engine.buildSession(10, null);
    expect(plan.cards.slice(0, 4).map((c) => c.part)).toEqual([0, 1, 2, 3]);
    const counts = [0, 1, 2, 3].map((p) => plan.cards.filter((c) => c.part === p).length);
    expect(counts).toEqual([6, 6, 6, 6]);
    expect(new Set(plan.cards.map((c) => c.game))).toEqual(new Set(['blitz', 'forge', 'slicer']));
  });

  it('restricts folder sessions to the selected part and cycles the deck when the target exceeds unique cards', () => {
    for (const part of [0, 1, 2, 3] as const) {
      const { engine } = freshEngine();
      const plan = engine.buildSession(10, part);
      expect(plan.cards).toHaveLength(24);
      expect(plan.filterPart).toBe(part);
      for (const c of plan.cards) {
        expect(c.part).toBe(part);
        expect(CARD_BY_ID.get(c.cardId)?.part).toBe(part);
      }
    }
    // Part 2 holds only 68 unique cards; a 30-minute folder run still serves 72.
    const { engine } = freshEngine();
    const bigPart2 = engine.buildSession(30, 2);
    expect(bigPart2.cards).toHaveLength(72);
    expect(bigPart2.cards.filter((c) => c.cycle === 0)).toHaveLength(CARDS_BY_PART[2].length);
    expect(bigPart2.cards.filter((c) => c.cycle === 1)).toHaveLength(72 - CARDS_BY_PART[2].length);
    expect(new Set(bigPart2.cards.slice(0, 68).map((c) => c.cardId)).size).toBe(68);
  });

  it('cycles the tables deck with fresh procedural variations for a 200-minute marathon', () => {
    const { engine } = freshEngine();
    const plan = engine.buildSession(200, 0);
    expect(plan.cards).toHaveLength(480);
    expect(plan.targetCount).toBe(480);
    expect(plan.cards.filter((c) => c.cycle === 0)).toHaveLength(200);
    expect(new Set(plan.cards.filter((c) => c.cycle === 0).map((c) => c.cardId)).size).toBe(200);
    expect(plan.cards.some((c) => c.cycle === 1)).toBe(true);
    expect(plan.cards.some((c) => c.cycle === 2)).toBe(true);
    for (let cycle = 0; cycle <= 2; cycle += 1) {
      const ids = plan.cards.filter((c) => c.cycle === cycle).map((c) => c.cardId);
      expect(new Set(ids).size).toBe(ids.length);
    }
    // Same id, fresh operands when the deck comes round again.
    const first = plan.cards[0]!;
    const repeat = plan.cards.find((c) => c.cycle === 1 && c.cardId === first.cardId);
    expect(repeat).toBeDefined();
  });

  it('interleaves blitz, forge and slicer inside a Part 1 folder session', () => {
    const { engine } = freshEngine();
    const plan = engine.buildSession(20, 1);
    expect(plan.cards).toHaveLength(48);
    expect(new Set(plan.cards.slice(0, 3).map((c) => c.game))).toEqual(new Set(['blitz', 'forge', 'slicer']));
    const games = new Set(plan.cards.map((c) => c.game));
    expect(games.has('forge')).toBe(true);
    expect(games.has('slicer')).toBe(true);
    const part0 = freshEngine().engine.buildSession(10, 0);
    expect(part0.cards.every((c) => c.game === 'blitz')).toBe(true);
  });

  it('is deterministic for the same day and seed inputs', () => {
    const a = freshEngine().engine.buildSession(10, null);
    const b = freshEngine().engine.buildSession(10, null);
    expect(a.cards.map((c) => c.cardId)).toEqual(b.cards.map((c) => c.cardId));
    expect(a.sessionId).toBe('s1');
    expect(b.sessionId).toBe('s1');
    const second = freshEngine().engine;
    second.buildSession(10, null);
    expect(second.buildSession(10, null).sessionId).toBe('s2');
  });

  it('prioritizes due review cards and marks them as reviews', () => {
    const { engine, clock } = freshEngine();
    engine.recordAnswer('mul:2x2', true, 900);
    clock.advanceDays(5);
    const before = engine.overview();
    expect(before.dueNow).toBe(1);
    expect(before.parts[0].due).toBe(1);
    const plan = engine.buildSession(10, 0);
    expect(plan.cards[0]!.cardId).toBe('mul:2x2');
    expect(plan.cards[0]!.isReview).toBe(true);
    expect(plan.cards[0]!.due).not.toBeNull();
    expect(plan.cards.filter((c) => c.isReview)).toHaveLength(1);
    // A future card is not pulled back early.
    const fresh = freshEngine();
    fresh.engine.recordAnswer('mul:3x3', true, 900);
    const plan2 = fresh.engine.buildSession(10, 0);
    expect(plan2.cards.some((c) => c.cardId === 'mul:3x3')).toBe(false);
  });
});

describe('FSRS-style Again / Good scheduling (browser fallback)', () => {
  it('schedules a new card with Good: stability up, review state, ~4-day due date', async () => {
    const { engine } = freshEngine();
    const res = await engine.submitAnswer('mul:7x8', true, 1200);
    expect(res).toMatchObject({
      cardId: 'mul:7x8',
      isCorrect: true,
      rating: 3,
      requeueAfter: null,
      state: 'review',
      stability: 3.9221,
      difficulty: 3.5307,
      intervalDays: 4,
      reps: 1,
      lapses: 0,
      reviewedAt: new Date(START).toISOString(),
      due: new Date(START + 4 * MS_DAY).toISOString(),
    });
  });

  it('schedules a new card with Again: short 10-minute due, learning state, 3-turn requeue', async () => {
    const { engine } = freshEngine();
    const res = await engine.submitAnswer('sq:7', false, 2500);
    expect(res).toMatchObject({
      cardId: 'sq:7',
      isCorrect: false,
      rating: 1,
      requeueAfter: 3,
      state: 'learning',
      stability: 0.1104,
      difficulty: 6.1686,
      reps: 1,
      lapses: 0,
    });
    expect(res.intervalDays).toBeCloseTo(10 / 1440, 4);
    expect(new Date(res.due).getTime()).toBe(START + 10 * MS_MIN);
  });

  it('recovers on the same-session Good retry and moves the card into review', async () => {
    const { engine } = freshEngine();
    const miss = await engine.submitAnswer('sq:7', false, 2500);
    const retry = await engine.submitAnswer('sq:7', true, 1800);
    expect(retry.state).toBe('review');
    expect(retry.requeueAfter).toBeNull();
    expect(retry.reps).toBe(2);
    expect(retry.stability).toBeGreaterThan(miss.stability);
    expect(retry.intervalDays).toBeGreaterThanOrEqual(1);
    const overview = engine.overview();
    expect(overview.reviewsToday).toBe(2);
    expect(overview.correctToday).toBe(1);
    expect(overview.accuracyToday).toBe(0.5);
  });

  it('treats a miss on a review card as a lapse and lowers stability', async () => {
    const { engine, clock } = freshEngine();
    const first = await engine.submitAnswer('t1:hcf-lcm-1', true, 1000);
    expect(first.state).toBe('review');
    clock.advanceDays(5);
    const lapsed = await engine.submitAnswer('t1:hcf-lcm-1', false, 3000);
    expect(lapsed.state).toBe('relearning');
    expect(lapsed.lapses).toBe(1);
    expect(lapsed.reps).toBe(2);
    expect(lapsed.stability).toBeLessThan(first.stability);
    expect(lapsed.requeueAfter).toBe(3);
    expect(new Date(lapsed.due).getTime()).toBe(clock.get() + 10 * MS_MIN);
  });

  it('is deterministic for identical inputs', () => {
    const a = freshEngine();
    const b = freshEngine();
    expect(a.engine.recordAnswer('cube:7', true, 900)).toEqual(b.engine.recordAnswer('cube:7', true, 900));
    expect(a.engine.recordAnswer('cube:7', false, 900).stability).toBeCloseTo(
      b.engine.recordAnswer('cube:7', false, 900).stability,
      10,
    );
  });

  it('fallbackSchedule grows stability on success and shrinks it on failure with clamped difficulty', () => {
    const prev = { stability: 10, difficulty: 5, state: 2, reps: 3, lapses: 0, lastReview: START, due: START };
    const onTime = fallbackSchedule(prev, true, 0, START);
    const late = fallbackSchedule(prev, true, 10, START);
    const failed = fallbackSchedule(prev, false, 0, START);
    expect(onTime.stability).toBeGreaterThan(10);
    expect(late.stability).toBeGreaterThan(onTime.stability);
    expect(failed.stability).toBeLessThan(10);
    expect(onTime.difficulty).toBeLessThan(prev.difficulty);
    expect(failed.difficulty).toBeGreaterThan(prev.difficulty);
    expect(onTime.state).toBe(2);
    expect(failed.state).toBe(3);
    const floorDiff = fallbackSchedule({ ...prev, difficulty: 1.1 }, true, 0, START);
    expect(floorDiff.difficulty).toBe(1);
    const ceilDiff = fallbackSchedule({ ...prev, difficulty: 9.5 }, false, 0, START);
    expect(ceilDiff.difficulty).toBe(10);
    expect(fallbackSchedule(prev, true, 0, START)).toEqual(onTime);
  });

  it('rejects unknown card ids and negative response times', async () => {
    const { engine } = freshEngine();
    await expect(engine.submitAnswer('does-not-exist', true, 100)).rejects.toThrow(/Unknown card/);
    await expect(engine.submitAnswer('mul:1x1', true, -5)).rejects.toThrow(/Invalid response time/);
    await expect(engine.submitAnswer('mul:1x1', true, Number.NaN)).rejects.toThrow(/Invalid response time/);
  });

  it('reaches mastery after repeated spaced Good reviews', async () => {
    const { engine, clock } = freshEngine();
    let last = await engine.submitAnswer('t1:hcf-lcm-1', true, 1000);
    let rounds = 1;
    while (last.stability < 21 && rounds < 10) {
      clock.advanceDays(last.intervalDays);
      last = await engine.submitAnswer('t1:hcf-lcm-1', true, 1000);
      rounds += 1;
    }
    expect(rounds).toBeLessThanOrEqual(8);
    expect(last.state).toBe('review');
    expect(last.stability).toBeGreaterThanOrEqual(21);
    const overview = engine.overview();
    expect(overview.parts[1]!.mastered).toBe(1);
    expect(overview.parts[1]!.studied).toBe(1);
    expect(overview.parts[1]!.masteryPct).toBeGreaterThan(0);
    expect(overview.totalMastered).toBe(1);
  });
});

describe('Progress overview, persistence and streak', () => {
  it('persists answers across engine instances using the same storage', async () => {
    const { storage, clock, engine } = freshEngine();
    await engine.submitAnswer('mul:7x8', true, 1500);
    const reloaded = new LocalEngine(storage, clock.now);
    const overview = reloaded.overview();
    expect(overview.parts[0]).toMatchObject({ part: 0, label: 'Tables 1–20', total: 200, studied: 1, mastered: 0, due: 0 });
    expect(overview.reviewsToday).toBe(1);
    expect(overview.correctToday).toBe(1);
    expect(overview.streakDays).toBe(1);
    expect(overview.totalCards).toBe(ALL_CARDS.length);
    // Raw card state also survived.
    expect(JSON.parse(storage.raw('math-mastery.v1')!).cards['mul:7x8'].reps).toBe(1);
  });

  it('recovers from corrupted or malformed localStorage data', () => {
    const storage = new MemoryStorage();
    const clock = makeClock(START);
    storage.poison('math-mastery.v1', '{not json');
    const a = new LocalEngine(storage, clock.now);
    expect(a.overview().totalMastered).toBe(0);
    expect(a.buildSession(10, null).cards).toHaveLength(24);
    storage.poison('math-mastery.v1', JSON.stringify({ version: 1, cards: {} }));
    const b = new LocalEngine(storage, clock.now);
    expect(b.overview().reviewsToday).toBe(0);
  });

  it('counts consecutive active days (UTC) and tolerates an unplayed current day', async () => {
    const { engine, clock } = freshEngine();
    const dayMs = 24 * 60 * MS_MIN;
    await engine.submitAnswer('mul:1x1', true, 500);
    expect(engine.overview().streakDays).toBe(1);
    clock.advanceMs(dayMs);
    await engine.submitAnswer('mul:1x2', true, 500);
    expect(engine.overview().streakDays).toBe(2);
    // Skip Jan 12, play on Jan 13 → streak resets to 1.
    clock.advanceMs(2 * dayMs);
    await engine.submitAnswer('mul:1x3', true, 500);
    expect(engine.overview().streakDays).toBe(1);
    // Next day before playing: yesterday's streak still counts.
    clock.advanceMs(dayMs);
    expect(engine.overview().streakDays).toBe(1);
    // Miss a full day: streak drops to 0.
    clock.advanceMs(dayMs);
    expect(engine.overview().streakDays).toBe(0);
  });

  it('reports all four parts with zeroed values on a fresh install', () => {
    const { engine } = freshEngine();
    const overview = engine.overview();
    expect(overview.parts.map((p) => p.part)).toEqual([0, 1, 2, 3]);
    expect(overview.parts.map((p) => p.total)).toEqual([200, 244, 68, 151]);
    expect(overview.parts.every((p) => p.studied === 0 && p.mastered === 0 && p.masteryPct === 0)).toBe(true);
    expect(overview.streakDays).toBe(0);
    expect(overview.accuracyToday).toBe(0);
    expect(overview.totalCards).toBe(663);
  });
});

describe('Cover-Copy-Compare 3-turn re-queue', () => {
  it('re-inserts a missed card after exactly three other turns', () => {
    const queue = ['A', 'B', 'C', 'D', 'E'];
    expect(applyTurnOutcome(queue, false)).toEqual(['B', 'C', 'D', 'A', 'E']);
    expect(applyTurnOutcome(['A', 'B', 'C', 'D', 'E'], false)[3]).toBe('A');
  });

  it('removes a correct card and clamps re-queue near the end of the queue', () => {
    expect(applyTurnOutcome(['A', 'B', 'C', 'D', 'E'], true)).toEqual(['B', 'C', 'D', 'E']);
    expect(applyTurnOutcome(['A', 'B', 'C'], false)).toEqual(['B', 'C', 'A']);
    expect(applyTurnOutcome(['A', 'B'], false)).toEqual(['B', 'A']);
    expect(applyTurnOutcome(['A'], false)).toEqual(['A']);
    expect(applyTurnOutcome(['A'], true)).toEqual([]);
    expect(applyTurnOutcome([], false)).toEqual([]);
    expect(applyTurnOutcome(queueFixture(), false, 1)).toEqual(['B', 'A', 'C', 'D', 'E']);
    expect(requeueInsertIndex(10)).toBe(3);
    expect(requeueInsertIndex(2)).toBe(2);
    expect(requeueInsertIndex(0)).toBe(0);
  });

  it('keeps the queue at the same length after a miss and shrinks it after a hit', () => {
    const queue = ['x', 'y', 'z', 'w', 'v', 'u'];
    const missed = applyTurnOutcome(queue, false);
    expect(missed).toHaveLength(queue.length);
    expect(missed[3]).toBe('x');
    const hits = applyTurnOutcome(queue, true);
    expect(hits).toHaveLength(queue.length - 1);
    expect(hits).not.toContain('x');
  });
});

function queueFixture(): string[] {
  return ['A', 'B', 'C', 'D', 'E'];
}
