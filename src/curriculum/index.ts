import { catalogMeta } from './helpers';
import { part1Cards } from './part1';
import { part2Cards } from './part2';
import { part3Cards } from './part3';
import { tableCards } from './tables';
import { makeSessionVariant } from './variants';
import type { Card, CatalogEntry, PartId } from './types';

export * from './types';
export * from './topics';
export { FRACTION_TABLE, part1Cards } from './part1';
export { part2Cards } from './part2';
export { part3Cards } from './part3';
export { tableCards, isReverseDivision } from './tables';
export { REFERENCE_SECTIONS, REFERENCE_CHAPTERS, chapterEntries, countChapterEntries } from './reference';
export type { ReferenceSection, ReferenceEntry, ReferenceChapter } from './reference';
export { hintFor } from './hints';
export type { CardHint, HintLine } from './hints';
export { makeSessionVariant } from './variants';

/** Every playable card, grouped by Part (0 → 3) in catalog order. */
export const ALL_CARDS: Card[] = [...tableCards, ...part1Cards, ...part2Cards, ...part3Cards];

export const CARD_BY_ID: ReadonlyMap<string, Card> = new Map(ALL_CARDS.map((c) => [c.id, c]));

if (CARD_BY_ID.size !== ALL_CARDS.length) {
  const seen = new Set<string>();
  const dupes: string[] = [];
  for (const c of ALL_CARDS) {
    if (seen.has(c.id)) dupes.push(c.id);
    seen.add(c.id);
  }
  throw new Error(`Duplicate card ids: ${dupes.slice(0, 10).join(', ')}`);
}

export const CARDS_BY_PART: Record<PartId, Card[]> = {
  0: ALL_CARDS.filter((c) => c.part === 0),
  1: ALL_CARDS.filter((c) => c.part === 1),
  2: ALL_CARDS.filter((c) => c.part === 2),
  3: ALL_CARDS.filter((c) => c.part === 3),
};

/** Compact metadata list embedded into the Rust session builder. */
export const CATALOG: CatalogEntry[] = catalogMeta(ALL_CARDS);

export function getCard(id: string): Card | undefined {
  return CARD_BY_ID.get(id);
}

/** Card to display for a planned turn; cycle > 0 swaps operands for procedural cards. */
export function getSessionCard(id: string, cycle: number): Card | undefined {
  const card = CARD_BY_ID.get(id);
  return card ? makeSessionVariant(card, cycle) : undefined;
}

/** Deterministic JSON used for `src-tauri/src/catalog.json` (freshness-tested). */
export function buildCatalogJson(): string {
  return JSON.stringify(CATALOG);
}
