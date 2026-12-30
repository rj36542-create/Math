import {
  ALL_CARDS,
  ALLOWED_DURATIONS,
  CARDS_BY_PART,
  CARD_BY_ID,
  PARTS,
  SECONDS_PER_CARD,
} from '../curriculum/index';
import type { Card, DurationMins, GameKind, PartId } from '../curriculum/types';
import type {
  AnswerResult,
  CardStateName,
  MathEngine,
  PartProgress,
  PlannedCard,
  ProgressOverview,
  SessionPlan,
  StorageLike,
} from './types';

/**
 * Browser-fallback engine (localStorage).
 *
 * It mirrors the Rust command contract, the queue caps, interleaving and
 * Again/Good state machine. Scheduling uses a deterministic FSRS-style
 * fallback curve; the native desktop build uses the `fsrs` 7.0.0 (FSRS-7)
 * crate for exact intervals.
 */

export const STORAGE_KEY = 'math-mastery.v1';
const MS_DAY = 86_400_000;
const MS_MINUTE = 60_000;
const AGAIN_MINIMUM_MS = 10 * MS_MINUTE;
const MASTERY_STABILITY_DAYS = 21;
const GOOD_INITIAL_STABILITY = 3.9221;
const AGAIN_INITIAL_STABILITY = 0.1104;
const GOOD_INITIAL_DIFFICULTY = 3.5307;
const AGAIN_INITIAL_DIFFICULTY = 6.1686;

const STATE_CODES: Record<CardStateName, number> = { new: 0, learning: 1, review: 2, relearning: 3 };
const STATE_NAMES: CardStateName[] = ['new', 'learning', 'review', 'relearning'];

interface StoredCard {
  stability: number;
  difficulty: number;
  state: number;
  reps: number;
  lapses: number;
  lastReview: number | null;
  due: number | null;
}

interface StoredDay {
  reviews: number;
  correct: number;
}

interface StoredState {
  version: 1;
  cards: Record<string, StoredCard>;
  days: Record<string, StoredDay>;
  sessionCounter: number;
}

function freshState(): StoredState {
  return { version: 1, cards: {}, days: {}, sessionCounter: 0 };
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, v));
}

function round4(v: number): number {
  return Math.round(v * 10_000) / 10_000;
}

function dayKey(ms: number): string {
  return new Date(ms).toISOString().slice(0, 10);
}

function iso(ms: number): string {
  return new Date(ms).toISOString();
}

/** Deterministic PRNG helpers (same seed → same queue). */
function hashSeed(...values: number[]): number {
  let h = 2166136261 >>> 0;
  for (const v of values) {
    h ^= (v + 0x9e3779b9) >>> 0;
    h = Math.imul(h, 16777619) >>> 0;
    h ^= h >>> 13;
  }
  return h >>> 0;
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296;
  };
}

function shuffle<T>(items: readonly T[], rng: () => number): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = out[i]!;
    out[i] = out[j]!;
    out[j] = tmp;
  }
  return out;
}

/** Round-robin blitz → forge → slicer so one session mixes game types. */
function interleaveByGame(cards: readonly Card[]): Card[] {
  const order: GameKind[] = ['blitz', 'forge', 'slicer'];
  const buckets: Record<GameKind, Card[]> = {
    blitz: cards.filter((c) => c.game === 'blitz'),
    forge: cards.filter((c) => c.game === 'forge'),
    slicer: cards.filter((c) => c.game === 'slicer'),
  };
  const out: Card[] = [];
  let added = true;
  while (added) {
    added = false;
    for (const g of order) {
      const next = buckets[g].shift();
      if (next) {
        out.push(next);
        added = true;
      }
    }
  }
  return out;
}

/** Number of cards for a session length: 24 / 36 / 48 / 72 at 25 s per card. */
export function targetCountFor(durationMins: number): number {
  return Math.floor((durationMins * 60) / SECONDS_PER_CARD);
}

export function validateDuration(durationMins: number): asserts durationMins is DurationMins {
  if (!(ALLOWED_DURATIONS as readonly number[]).includes(durationMins)) {
    throw new Error(`Invalid duration: ${durationMins}. Allowed: ${ALLOWED_DURATIONS.join(', ')} minutes.`);
  }
}

export function validateFilterPart(filterPart: PartId | null): void {
  if (filterPart !== null && ![0, 1, 2, 3].includes(filterPart)) {
    throw new Error(`Invalid part filter: ${String(filterPart)}.`);
  }
}

interface FallbackSchedule {
  stability: number;
  difficulty: number;
  state: number;
  intervalDays: number;
  dueMs: number;
}

/** Deterministic FSRS-style fallback scheduler (Again / Good only). */
export function fallbackSchedule(
  prev: StoredCard | undefined,
  isCorrect: boolean,
  elapsedDays: number,
  nowMs: number,
): FallbackSchedule {
  const prevState = prev?.state ?? 0;
  const prevStability = prev?.stability ?? 0;
  const prevDifficulty = prev?.difficulty ?? 0;
  const isNew = !prev || prev.reps === 0;

  let stability: number;
  let difficulty: number;
  if (isNew) {
    stability = isCorrect ? GOOD_INITIAL_STABILITY : AGAIN_INITIAL_STABILITY;
    difficulty = isCorrect ? GOOD_INITIAL_DIFFICULTY : AGAIN_INITIAL_DIFFICULTY;
  } else {
    const retrievability = Math.pow(1 + Math.max(elapsedDays, 0) / (9 * Math.max(prevStability, 0.01)), -1);
    if (isCorrect) {
      stability = prevStability * (1.6 + 0.8 * (1 - retrievability));
      difficulty = clamp(prevDifficulty - 0.25, 1, 10);
    } else {
      stability = Math.max(0.05, prevStability * 0.35);
      difficulty = clamp(prevDifficulty + 0.9, 1, 10);
    }
  }
  stability = round4(clamp(stability, 0.01, 3650));

  let state: number;
  let intervalDays: number;
  let dueMs: number;
  if (isCorrect) {
    intervalDays = Math.max(1, Math.round(stability));
    state = STATE_CODES.review;
    dueMs = nowMs + intervalDays * MS_DAY;
  } else {
    intervalDays = round4(AGAIN_MINIMUM_MS / MS_DAY);
    state = prevState === STATE_CODES.review ? STATE_CODES.relearning : STATE_CODES.learning;
    if (isNew) state = STATE_CODES.learning;
    dueMs = nowMs + AGAIN_MINIMUM_MS;
  }
  return { stability, difficulty: round4(difficulty), state, intervalDays, dueMs };
}

function isStoredState(value: unknown): value is StoredState {
  if (typeof value !== 'object' || value === null) return false;
  const v = value as Partial<StoredState>;
  return (
    v.version === 1 &&
    typeof v.cards === 'object' &&
    v.cards !== null &&
    typeof v.days === 'object' &&
    v.days !== null &&
    typeof v.sessionCounter === 'number'
  );
}

function memoryStorage(): StorageLike {
  const map = new Map<string, string>();
  return {
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => {
      map.set(k, v);
    },
    removeItem: (k) => {
      map.delete(k);
    },
  };
}

export class LocalEngine implements MathEngine {
  private readonly storage: StorageLike;
  private readonly now: () => Date;
  private state: StoredState;

  constructor(storage?: StorageLike, now: () => Date = () => new Date()) {
    this.storage = storage ?? defaultStorage();
    this.now = now;
    this.state = this.load();
  }

  private load(): StoredState {
    try {
      const raw = this.storage.getItem(STORAGE_KEY);
      if (!raw) return freshState();
      const parsed: unknown = JSON.parse(raw);
      return isStoredState(parsed) ? parsed : freshState();
    } catch {
      return freshState();
    }
  }

  private save(): void {
    this.storage.setItem(STORAGE_KEY, JSON.stringify(this.state));
  }

  async getDailySession(durationMins: number, filterPart: PartId | null): Promise<SessionPlan> {
    return this.buildSession(durationMins, filterPart);
  }

  /** Synchronous core of getDailySession (also used by unit tests). */
  buildSession(durationMins: number, filterPart: PartId | null): SessionPlan {
    validateDuration(durationMins);
    validateFilterPart(filterPart);
    const nowMs = this.now().getTime();
    const target = targetCountFor(durationMins);
    const allowedParts: PartId[] = filterPart === null ? [0, 1, 2, 3] : [filterPart];
    const dayNumber = Math.floor(nowMs / MS_DAY);
    const rng = mulberry32(hashSeed(dayNumber, filterPart ?? 9, durationMins, 0x51ed));

    const perPart = allowedParts.map((part) => this.selectPartCards(part, target, nowMs, rng));

    // Round-robin merge across parts so one run truly interleaves Parts 0–3.
    const planned: PlannedCard[] = [];
    const maxLen = Math.max(0, ...perPart.map((list) => list.length));
    for (let i = 0; i < maxLen; i += 1) {
      for (const list of perPart) {
        const item = list[i];
        if (item) planned.push(item);
      }
    }
    const cards = planned.slice(0, target);

    this.state.sessionCounter += 1;
    const sessionId = `s${this.state.sessionCounter}`;
    this.save();

    return {
      sessionId,
      durationMins,
      filterPart,
      startedAt: iso(nowMs),
      targetCount: target,
      cards,
    };
  }

  /**
   * One pass over every unique card of a part: due reviews first, alternating with
   * fill (fresh cards interleaved by game, then future-scheduled cards).
   */
  private partPass(part: PartId, nowMs: number, rng: () => number): Card[] {
    const cards = CARDS_BY_PART[part];
    const orderIndex = new Map(cards.map((c, i) => [c.id, i] as const));
    const recOf = (c: Card): StoredCard | undefined => this.state.cards[c.id];

    const dueList = cards
      .filter((c) => {
        const r = recOf(c);
        return !!r && r.reps > 0 && r.due !== null && r.due <= nowMs;
      })
      .sort((a, b) => {
        const da = recOf(a)!.due!;
        const db = recOf(b)!.due!;
        return da - db || orderIndex.get(a.id)! - orderIndex.get(b.id)!;
      });
    const dueIds = new Set(dueList.map((c) => c.id));

    const newPool = cards.filter((c) => {
      if (dueIds.has(c.id)) return false;
      const r = recOf(c);
      return !r || r.reps === 0;
    });
    const futurePool = cards
      .filter((c) => {
        if (dueIds.has(c.id)) return false;
        const r = recOf(c);
        return !!r && r.reps > 0;
      })
      .sort((a, b) => {
        const da = recOf(a)!.due ?? Number.MAX_SAFE_INTEGER;
        const db = recOf(b)!.due ?? Number.MAX_SAFE_INTEGER;
        return da - db || orderIndex.get(a.id)! - orderIndex.get(b.id)!;
      });

    const freshOrdered = interleaveByGame(shuffle(newPool, rng));
    const fillPool = [...freshOrdered, ...futurePool];

    // Alternate due reviews with fill so reviews are spread through the pass.
    const ordered: Card[] = [];
    let di = 0;
    let fi = 0;
    while (di < dueList.length || fi < fillPool.length) {
      if (di < dueList.length) ordered.push(dueList[di++]!);
      if (fi < fillPool.length) ordered.push(fillPool[fi++]!);
    }
    return ordered;
  }

  /**
   * Fill a part quota. When the requested session needs more cards than the deck
   * holds, cycle the deck again (fresh shuffle per pass) and mark the pass number
   * so the UI can vary procedural operands.
   */
  private selectPartCards(part: PartId, quota: number, nowMs: number, rng: () => number): PlannedCard[] {
    const planned: PlannedCard[] = [];
    let cycle = 0;
    while (planned.length < quota && cycle < 64) {
      const pass = this.partPass(part, nowMs, rng);
      for (const c of pass) {
        if (planned.length >= quota) break;
        planned.push(this.toPlanned(c, cycle));
      }
      cycle += 1;
    }
    return planned;
  }

  private toPlanned(c: Card, cycle: number): PlannedCard {
    const r = this.state.cards[c.id];
    return {
      cardId: c.id,
      part: c.part,
      game: c.game,
      topicId: c.topicId,
      isReview: !!r && r.reps > 0,
      due: r && r.due !== null ? iso(r.due) : null,
      cycle,
    };
  }

  async submitAnswer(cardId: string, isCorrect: boolean, responseMs: number): Promise<AnswerResult> {
    return this.recordAnswer(cardId, isCorrect, responseMs);
  }

  /** Synchronous core of submitAnswer. */
  recordAnswer(cardId: string, isCorrect: boolean, responseMs: number): AnswerResult {
    const card = CARD_BY_ID.get(cardId);
    if (!card) throw new Error(`Unknown card: ${cardId}`);
    if (!Number.isFinite(responseMs) || responseMs < 0) {
      throw new Error(`Invalid response time: ${String(responseMs)}`);
    }
    const nowMs = this.now().getTime();
    const prev = this.state.cards[cardId];
    const prevState = prev?.state ?? STATE_CODES.new;
    const elapsedDays =
      prev && prev.lastReview !== null ? Math.max(0, Math.floor((nowMs - prev.lastReview) / MS_DAY)) : 0;

    const sched = fallbackSchedule(prev, isCorrect, elapsedDays, nowMs);
    const reps = (prev?.reps ?? 0) + 1;
    const lapsedNow = !isCorrect && prevState === STATE_CODES.review;
    const lapses = (prev?.lapses ?? 0) + (lapsedNow ? 1 : 0);

    this.state.cards[cardId] = {
      stability: sched.stability,
      difficulty: sched.difficulty,
      state: sched.state,
      reps,
      lapses,
      lastReview: nowMs,
      due: sched.dueMs,
    };

    const key = dayKey(nowMs);
    const day = this.state.days[key] ?? { reviews: 0, correct: 0 };
    day.reviews += 1;
    if (isCorrect) day.correct += 1;
    this.state.days[key] = day;
    this.save();

    return {
      cardId,
      isCorrect,
      rating: isCorrect ? 3 : 1,
      requeueAfter: isCorrect ? null : 3,
      state: STATE_NAMES[sched.state] ?? 'learning',
      stability: sched.stability,
      difficulty: sched.difficulty,
      intervalDays: sched.intervalDays,
      due: iso(sched.dueMs),
      reps,
      lapses,
      reviewedAt: iso(nowMs),
    };
  }

  async getProgressOverview(): Promise<ProgressOverview> {
    return this.overview();
  }

  overview(): ProgressOverview {
    const nowMs = this.now().getTime();
    const today = dayKey(nowMs);

    const parts: PartProgress[] = PARTS.map((info) => {
      const cards = CARDS_BY_PART[info.id];
      let studied = 0;
      let mastered = 0;
      let due = 0;
      let stabilitySum = 0;
      for (const c of cards) {
        const r = this.state.cards[c.id];
        if (!r || r.reps === 0) continue;
        studied += 1;
        stabilitySum += r.stability;
        if (r.state === STATE_CODES.review && r.stability >= MASTERY_STABILITY_DAYS) mastered += 1;
        if (r.due !== null && r.due <= nowMs) due += 1;
      }
      return {
        part: info.id,
        label: info.label,
        total: cards.length,
        studied,
        mastered,
        due,
        masteryPct: Math.round((mastered / Math.max(1, cards.length)) * 1000) / 10,
        averageStability: studied === 0 ? 0 : Math.round((stabilitySum / studied) * 100) / 100,
      };
    });

    // Streak: consecutive active days ending today or yesterday (UTC).
    let streak = 0;
    let cursor = nowMs;
    if (!this.state.days[dayKey(cursor)]) cursor -= MS_DAY;
    while (this.state.days[dayKey(cursor)]?.reviews) {
      streak += 1;
      cursor -= MS_DAY;
    }

    const todayStats = this.state.days[today] ?? { reviews: 0, correct: 0 };
    return {
      parts,
      streakDays: streak,
      reviewsToday: todayStats.reviews,
      correctToday: todayStats.correct,
      accuracyToday: todayStats.reviews === 0 ? 0 : Math.round((todayStats.correct / todayStats.reviews) * 1000) / 1000,
      totalCards: ALL_CARDS.length,
      totalMastered: parts.reduce((acc, p) => acc + p.mastered, 0),
      dueNow: parts.reduce((acc, p) => acc + p.due, 0),
      generatedAt: iso(nowMs),
    };
  }
}

function defaultStorage(): StorageLike {
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      const probe = '__math_mastery_probe__';
      window.localStorage.setItem(probe, '1');
      window.localStorage.removeItem(probe);
      return window.localStorage;
    } catch {
      // Storage blocked (private mode) → volatile in-memory fallback.
    }
  }
  return memoryStorage();
}
