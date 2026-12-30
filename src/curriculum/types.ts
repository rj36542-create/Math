/** Shared curriculum types: cards, topics, parts, diagrams and session engine payloads. */

export type PartId = 0 | 1 | 2 | 3;
export type GameKind = 'blitz' | 'forge' | 'slicer';

export type TopicId =
  | 'P0'
  | 'T1'
  | 'T2'
  | 'T3'
  | 'T4'
  | 'T5'
  | 'T6'
  | 'T7'
  | 'T8'
  | 'T9'
  | 'T10'
  | 'T11'
  | 'T12'
  | 'T13';

export type DiagramSpec =
  | { kind: 'transversal'; shape: 'X' | 'Z' | 'F' | 'C' }
  | { kind: 'venn2'; highlight: 'union' | 'intersection' | 'onlyA' | 'onlyB' }
  | { kind: 'polygon'; sides: number }
  | { kind: 'solid'; solid: 'cube' | 'cuboid' | 'cylinder' | 'cone' | 'sphere' | 'hemisphere' }
  | { kind: 'rightTriangle'; legs: [number, number]; hypotenuse: number }
  | { kind: 'dice'; values: number[] }
  | { kind: 'playingCard'; rank: string; suit: 'hearts' | 'spades' | 'diamonds' | 'clubs' }
  | { kind: 'quadrant'; x: number; y: number }
  | { kind: 'angle'; degrees: number };

interface CardBase {
  /** Stable id shared with the Rust catalog (`src-tauri/src/catalog.json`). */
  id: string;
  part: PartId;
  topicId: TopicId;
  game: GameKind;
  /** One-line mental shortcut / rule, shown immediately on a miss. Plain text. */
  shortcut: string;
  /** Exact right answer rendered with KaTeX. */
  answerLatex: string;
  /** Optional extra rule / derivation shown on a miss (KaTeX). */
  ruleLatex?: string;
  /** Reference drawer section id. */
  refId: string;
  /** Coverage tags used by unit tests. */
  tags: string[];
}

export interface BlitzPadCard extends CardBase {
  game: 'blitz';
  mode: 'pad';
  promptLatex: string;
  /** Canonical text form of the answer (used by the QA script and display). */
  answerText: string;
  /** Accepted numeric answers. The first value is the canonical numeric answer. */
  acceptNumbers: number[];
  /** Absolute tolerance for decimal answers (default 0). */
  tolerance?: number;
  /** Optional unit label after the input pad (e.g. "mm"). */
  unit?: string;
}

export interface BlitzChoiceCard extends CardBase {
  game: 'blitz';
  mode: 'choice';
  promptLatex: string;
  /** Four (or more) answer options as KaTeX strings. */
  choices: string[];
  answerIndex: number;
}

export type BlitzCard = BlitzPadCard | BlitzChoiceCard;

export interface ForgeCard extends CardBase {
  game: 'forge';
  /** KaTeX fragments around the blank slots. Length is always slots.length + 1. */
  segments: string[];
  /** Correct tile (KaTeX) for each slot, in order. 1 to 2 slots. */
  slots: string[];
  /** Distinct tile pool (KaTeX). Must contain every slot value. */
  tiles: string[];
}

export interface SlicerCard extends CardBase {
  game: 'slicer';
  promptText?: string;
  promptLatex?: string;
  diagram?: DiagramSpec;
  /** Plain-text bucket labels (used when bucketsLatex is absent). */
  buckets: string[];
  /** Optional KaTeX bucket labels; when present they replace `buckets` for display. */
  bucketsLatex?: string[];
  answerIndex: number;
}

export type Card = BlitzCard | ForgeCard | SlicerCard;

export interface TopicInfo {
  id: TopicId;
  part: PartId;
  title: string;
  shortTitle: string;
}

export interface PartInfo {
  id: PartId;
  label: string;
  title: string;
  subtitle: string;
  tagline: string;
  accent: 'lightAqua' | 'roofRust' | 'burntOrange' | 'gold';
}

/** Catalog metadata exported to Rust for the FSRS session builder. */
export interface CatalogEntry {
  id: string;
  part: PartId;
  game: GameKind;
  topicId: TopicId;
}

export const ALLOWED_DURATIONS = [10, 20, 30, 60, 90, 120, 150, 200] as const;
export type DurationMins = (typeof ALLOWED_DURATIONS)[number];

/** Seconds of study time budgeted per card (used for both engines). */
export const SECONDS_PER_CARD = 25;
/** On a miss, the card returns after exactly this many other turns. */
export const REQUEUE_TURNS = 3;
