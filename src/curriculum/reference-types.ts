import type { TopicId } from './types';

/** One page of the Quick Paper Reference book. */
export interface ReferenceEntry {
  title: string;
  /** Short one-line summary (also used for search). */
  note: string;
  /** Single display formula (KaTeX). */
  latex?: string;
  /** Two or more related formulas, stacked on separate lines (KaTeX). */
  formulas?: string[];
  /** Plain-text list rows. */
  lines?: string[];
  /** Compact grid items: table facts, fraction rows, squares, primes. */
  cells?: string[];
  /** Render cells as wrap-safe pills instead of a grid (prime lists). */
  pills?: boolean;
  /** Plain-English explanation: why the rule works and when to use it. */
  explanation: string;
  /** Numbered worked-example steps with real numbers (plain text). */
  example: string[];
  /** Quick mental shortcut / memory hook. */
  shortcut: string;
}

export interface ReferenceSection {
  id: string;
  topicId: TopicId;
  title: string;
  entries: ReferenceEntry[];
}

export interface ReferenceChapter {
  id: string;
  title: string;
  /** Section ids in this chapter; empty for the All / Search chapter. */
  sectionIds: string[];
}
