import type { DurationMins, GameKind, PartId, TopicId } from '../curriculum/types';

/** Session engine contract shared by the Tauri/Rust backend and the browser fallback. */

export type CardStateName = 'new' | 'learning' | 'review' | 'relearning';

export interface PlannedCard {
  cardId: string;
  part: PartId;
  game: GameKind;
  topicId: TopicId;
  isReview: boolean;
  /** ISO-8601 due time, or null for a never-seen card. */
  due: string | null;
  /** Deck pass: 0 = first pass, 1+ = cycled repeat with fresh procedural variation. */
  cycle: number;
}

export interface SessionPlan {
  sessionId: string;
  durationMins: DurationMins;
  filterPart: PartId | null;
  startedAt: string;
  targetCount: number;
  cards: PlannedCard[];
}

export interface AnswerResult {
  cardId: string;
  isCorrect: boolean;
  /** FSRS rating used: 1 = Again (miss), 3 = Good (hit). */
  rating: 1 | 3;
  /** 3 on a miss (Cover-Copy-Compare), null on a hit. */
  requeueAfter: number | null;
  state: CardStateName;
  stability: number;
  difficulty: number;
  intervalDays: number;
  due: string;
  reps: number;
  lapses: number;
  reviewedAt: string;
}

export interface PartProgress {
  part: PartId;
  label: string;
  total: number;
  studied: number;
  mastered: number;
  due: number;
  masteryPct: number;
  averageStability: number;
}

export interface ProgressOverview {
  parts: PartProgress[];
  streakDays: number;
  reviewsToday: number;
  correctToday: number;
  /** 0..1 accuracy for today's answers (0 when no reviews yet). */
  accuracyToday: number;
  totalCards: number;
  totalMastered: number;
  dueNow: number;
  generatedAt: string;
}

export interface MathEngine {
  getDailySession(durationMins: number, filterPart: PartId | null): Promise<SessionPlan>;
  submitAnswer(cardId: string, isCorrect: boolean, responseMs: number): Promise<AnswerResult>;
  getProgressOverview(): Promise<ProgressOverview>;
}

/** Minimal storage interface so tests can inject an in-memory store. */
export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}
