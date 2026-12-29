import type { PartId, PartInfo, TopicId, TopicInfo } from './types';

export const TOPICS: TopicInfo[] = [
  { id: 'P0', part: 0, title: 'Multiplication Tables 1–20', shortTitle: 'Tables 1–20' },
  { id: 'T1', part: 1, title: 'Number System Vocabulary & Divisibility', shortTitle: 'Number Systems' },
  { id: 'T2', part: 1, title: 'Squares, Cubes & Roots', shortTitle: 'Squares & Roots' },
  { id: 'T3', part: 1, title: 'Laws of Exponents & Powers', shortTitle: 'Exponents' },
  { id: 'T4', part: 1, title: 'Fractions, Decimals & Percentages', shortTitle: 'Fractions & %' },
  { id: 'T5', part: 2, title: 'Algebraic Identities & Equations', shortTitle: 'Identities' },
  { id: 'T6', part: 2, title: 'Ratios, Proportions & Variation', shortTitle: 'Ratios' },
  { id: 'T7', part: 2, title: 'Financial Math', shortTitle: 'Financial Math' },
  { id: 'T8', part: 2, title: 'Set Theory & Venn Diagrams', shortTitle: 'Set Theory' },
  { id: 'T9', part: 3, title: 'Measurements & Scaling', shortTitle: 'Measurements' },
  { id: 'T10', part: 3, title: 'Lines, Angles & 2D/3D Geometry', shortTitle: 'Geometry' },
  { id: 'T11', part: 3, title: 'Coordinate Geometry', shortTitle: 'Coordinates' },
  { id: 'T12', part: 3, title: 'Basic Statistics', shortTitle: 'Statistics' },
  { id: 'T13', part: 3, title: 'Basic Probability', shortTitle: 'Probability' },
];

export const TOPIC_BY_ID: Record<TopicId, TopicInfo> = Object.fromEntries(
  TOPICS.map((t) => [t.id, t]),
) as Record<TopicId, TopicInfo>;

export const PARTS: PartInfo[] = [
  {
    id: 0,
    label: 'Tables 1–20',
    title: 'Tables 1–20',
    subtitle: '200 speed facts · 1×1 to 20×10',
    tagline: 'Warmup to high-value speed mastery',
    accent: 'lightAqua',
  },
  {
    id: 1,
    label: 'Part 1',
    title: 'Part 1 · Number Systems',
    subtitle: 'Primes, divisibility, squares, cubes, exponents, fractions & %',
    tagline: 'Topics 1–4',
    accent: 'roofRust',
  },
  {
    id: 2,
    label: 'Part 2',
    title: 'Part 2 · Algebra & Money',
    subtitle: 'Identities, ratios, profit/loss, SI/CI & set theory',
    tagline: 'Topics 5–8',
    accent: 'burntOrange',
  },
  {
    id: 3,
    label: 'Part 3',
    title: 'Part 3 · Geometry & Chance',
    subtitle: 'Measures, angles, 2D/3D shapes, coordinates, stats & probability',
    tagline: 'Topics 9–13',
    accent: 'gold',
  },
];

export const PART_BY_ID: Record<PartId, PartInfo> = {
  0: PARTS[0],
  1: PARTS[1],
  2: PARTS[2],
  3: PARTS[3],
};
