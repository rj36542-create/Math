import { REQUEUE_TURNS } from '../curriculum/types';

/**
 * Cover-Copy-Compare re-queue math shared by the UI session player.
 *
 * `queue[0]` is the card on screen. After a hit the card leaves the queue.
 * After a miss the same card is silently re-inserted `turns` other turns later
 * (clamped to the end of the remaining queue when fewer cards are left).
 */
export function applyTurnOutcome<T>(
  queue: readonly T[],
  isCorrect: boolean,
  turns: number = REQUEUE_TURNS,
): T[] {
  if (queue.length === 0) return [];
  const [current, ...rest] = queue;
  if (isCorrect) return rest;
  if (current === undefined) return rest;
  const index = Math.min(Math.max(turns, 0), rest.length);
  return [...rest.slice(0, index), current, ...rest.slice(index)];
}

/** Position (0-based from the front of the remaining queue) of a re-queued miss. */
export function requeueInsertIndex(remainingLength: number, turns: number = REQUEUE_TURNS): number {
  return Math.min(Math.max(turns, 0), Math.max(remainingLength, 0));
}
