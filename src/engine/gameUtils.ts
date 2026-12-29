import type { ForgeCard, GameKind } from '../curriculum/types';

/** Deterministic tile shuffle per Forge card (correct tiles are never left in data order). */
export function shuffledTiles(card: ForgeCard): string[] {
  const tiles = [...card.tiles];
  let h = 2166136261 >>> 0;
  for (let i = 0; i < card.id.length; i += 1) {
    h ^= card.id.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  let a = h >>> 0;
  const rng = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296;
  };
  for (let i = tiles.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = tiles[i]!;
    tiles[i] = tiles[j]!;
    tiles[j] = tmp;
  }
  return tiles;
}

/** Human interval label for the post-answer feedback note. */
export function formatIntervalDays(days: number): string {
  if (!Number.isFinite(days) || days <= 0) return 'soon';
  const totalMinutes = days * 24 * 60;
  if (totalMinutes < 60) return `${Math.max(1, Math.round(totalMinutes))} min`;
  if (days < 1) return `${Math.round(days * 24)} hr`;
  const rounded = Math.round(days);
  return `${rounded} ${rounded === 1 ? 'day' : 'days'}`;
}

export function formatClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export const GAME_LABEL: Record<GameKind, string> = {
  blitz: 'PAPER STAMP BLITZ',
  forge: 'CUT-OUT FORMULA FORGE',
  slicer: 'SORT & STAMP SLICER',
};

/** Per-turn countdown seconds (gentle: reaching zero never auto-fails a card). */
export const TURN_TIME_LIMIT: Record<GameKind, number> = {
  blitz: 20,
  forge: 40,
  slicer: 30,
};
