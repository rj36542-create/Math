import type {
  BlitzChoiceCard,
  BlitzPadCard,
  Card,
  DiagramSpec,
  ForgeCard,
  GameKind,
  PartId,
  SlicerCard,
  TopicId,
} from './types';

interface CommonArgs {
  id: string;
  part: PartId;
  topicId: TopicId;
  shortcut: string;
  answerLatex?: string;
  ruleLatex?: string;
  refId: string;
  tags?: string[];
}

function tagsFor(args: CommonArgs): string[] {
  return [...(args.tags ?? []), `topic:${args.topicId}`, `part:${args.part}`];
}

/** Build a numeric answer-pad card. `answer` is the canonical numeric answer. */
export function pad(
  args: CommonArgs & {
    prompt: string;
    answer: number | string;
    accept?: number[];
    tolerance?: number;
    unit?: string;
  },
): BlitzPadCard {
  const canonical = typeof args.answer === 'number' ? String(args.answer) : args.answer;
  const acceptNumbers =
    args.accept ?? (typeof args.answer === 'number' ? [args.answer] : [Number(args.answer)]);
  return {
    id: args.id,
    part: args.part,
    topicId: args.topicId,
    game: 'blitz',
    mode: 'pad',
    promptLatex: args.prompt,
    answerText: canonical,
    acceptNumbers,
    ...(args.tolerance !== undefined ? { tolerance: args.tolerance } : {}),
    ...(args.unit !== undefined ? { unit: args.unit } : {}),
    shortcut: args.shortcut,
    answerLatex: args.answerLatex ?? canonical,
    ...(args.ruleLatex !== undefined ? { ruleLatex: args.ruleLatex } : {}),
    refId: args.refId,
    tags: tagsFor(args),
  };
}

/** Build a multiple-choice blitz card. `answerIndex` points at the right option. */
export function choice(
  args: CommonArgs & { prompt: string; choices: string[]; answerIndex: number },
): BlitzChoiceCard {
  return {
    id: args.id,
    part: args.part,
    topicId: args.topicId,
    game: 'blitz',
    mode: 'choice',
    promptLatex: args.prompt,
    choices: args.choices,
    answerIndex: args.answerIndex,
    shortcut: args.shortcut,
    answerLatex: args.answerLatex ?? args.choices[args.answerIndex] ?? '',
    ...(args.ruleLatex !== undefined ? { ruleLatex: args.ruleLatex } : {}),
    refId: args.refId,
    tags: tagsFor(args),
  };
}

/** Build a cloze formula tile card with 1 or 2 blank slots. */
export function forge(
  args: CommonArgs & { segments: string[]; slots: string[]; tiles: string[] },
): ForgeCard {
  const answerLatex =
    args.answerLatex ??
    args.segments.reduce((acc, seg, i) => acc + seg + (i < args.slots.length ? args.slots[i] ?? '' : ''), '');
  return {
    id: args.id,
    part: args.part,
    topicId: args.topicId,
    game: 'forge',
    segments: args.segments,
    slots: args.slots,
    tiles: args.tiles,
    shortcut: args.shortcut,
    answerLatex,
    ...(args.ruleLatex !== undefined ? { ruleLatex: args.ruleLatex } : {}),
    refId: args.refId,
    tags: tagsFor(args),
  };
}

/** Build a classification / trap-spotter card with 2 to 4 buckets. */
export function slicer(
  args: CommonArgs & {
    promptText?: string;
    promptLatex?: string;
    diagram?: DiagramSpec;
    buckets: string[];
    bucketsLatex?: string[];
    answerIndex: number;
  },
): SlicerCard {
  const labels = args.bucketsLatex ?? args.buckets;
  return {
    id: args.id,
    part: args.part,
    topicId: args.topicId,
    game: 'slicer',
    ...(args.promptText !== undefined ? { promptText: args.promptText } : {}),
    ...(args.promptLatex !== undefined ? { promptLatex: args.promptLatex } : {}),
    ...(args.diagram !== undefined ? { diagram: args.diagram } : {}),
    buckets: args.buckets,
    ...(args.bucketsLatex !== undefined ? { bucketsLatex: args.bucketsLatex } : {}),
    answerIndex: args.answerIndex,
    shortcut: args.shortcut,
    answerLatex: args.answerLatex ?? labels[args.answerIndex] ?? '',
    ...(args.ruleLatex !== undefined ? { ruleLatex: args.ruleLatex } : {}),
    refId: args.refId,
    tags: tagsFor(args),
  };
}

export interface CatalogMeta {
  id: string;
  part: PartId;
  game: GameKind;
  topicId: TopicId;
}

export function catalogMeta(cards: Card[]): CatalogMeta[] {
  return cards.map((c) => ({ id: c.id, part: c.part, game: c.game, topicId: c.topicId }));
}
