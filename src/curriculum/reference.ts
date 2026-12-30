import type { ReferenceChapter, ReferenceEntry, ReferenceSection } from './reference-types';
import { bookData1 } from './reference.data1';
import { bookData2 } from './reference.data2';
import { bookData3 } from './reference.data3';
import { bookData4 } from './reference.data4';
import { bookData5 } from './reference.data5';

export type { ReferenceChapter, ReferenceEntry, ReferenceSection } from './reference-types';

/** Every Quick Paper Reference section, in book order. */
export const REFERENCE_SECTIONS: ReferenceSection[] = [
  ...bookData1,
  ...bookData2,
  ...bookData3,
  ...bookData4,
  ...bookData5,
];

/** The 11 book chapters (the first one is the All / Search view). */
export const REFERENCE_CHAPTERS: ReferenceChapter[] = [
  { id: 'all', title: 'All / Search', sectionIds: [] },
  { id: 'tables', title: 'Tables 1–20', sectionIds: ['tables'] },
  { id: 'number-systems', title: 'Number Systems', sectionIds: ['t1-number-types', 't1-prime-list', 't1-div'] },
  { id: 'fractions', title: 'Fractions & %', sectionIds: ['t4-frac', 't4-ops'] },
  { id: 'roots', title: 'Squares, Cubes & Roots', sectionIds: ['t2-squares-1-20', 't2-squares-21-30', 't2-cubes', 't2-roots'] },
  { id: 'exponents', title: 'Exponents & Powers', sectionIds: ['t3-exp'] },
  { id: 'algebra', title: 'Algebra & Identities', sectionIds: ['t5-identities', 't5-shortcuts'] },
  { id: 'ratio', title: 'Ratios & Proportions', sectionIds: ['t6-ratio'] },
  { id: 'finance', title: 'Profit/Loss & SI/CI', sectionIds: ['t7-profit', 't7-si-ci'] },
  {
    id: 'geometry',
    title: 'Geometry & 3D Solids',
    sectionIds: ['t9-units', 't9-speed', 't10-angles', 't10-polygons', 't10-2d', 't10-3d', 't11-coord'],
  },
  {
    id: 'stats',
    title: 'Statistics & Set Theory',
    sectionIds: ['t8-sets', 't12-stats', 't13-prob', 't13-deck'],
  },
];

const SECTION_BY_ID: ReadonlyMap<string, ReferenceSection> = new Map(REFERENCE_SECTIONS.map((s) => [s.id, s]));

export function sectionById(id: string): ReferenceSection | undefined {
  return SECTION_BY_ID.get(id);
}

/** Sections that belong to one chapter; `all` returns the whole book. */
export function chapterEntries(chapterId: string): ReferenceSection[] {
  if (chapterId === 'all') return REFERENCE_SECTIONS;
  const chapter = REFERENCE_CHAPTERS.find((c) => c.id === chapterId);
  if (!chapter) return [];
  return chapter.sectionIds
    .map((id) => SECTION_BY_ID.get(id))
    .filter((s): s is ReferenceSection => Boolean(s));
}

/** Total entries in a chapter (`all` = every entry in the book). */
export function countChapterEntries(chapterId: string): number {
  return chapterEntries(chapterId).reduce((acc, s) => acc + s.entries.length, 0);
}

export function totalReferenceEntries(): number {
  return REFERENCE_SECTIONS.reduce((acc, s) => acc + s.entries.length, 0);
}

/** Reference entries keyed by section id for quick lookups (hints, tests). */
export const REFERENCE_BY_ID: ReadonlyMap<string, ReferenceSection> = SECTION_BY_ID;

export const ALL_REFERENCE_ENTRIES: ReferenceEntry[] = REFERENCE_SECTIONS.flatMap((s) => s.entries);
