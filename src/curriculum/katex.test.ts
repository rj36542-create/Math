import katex from 'katex';
import { describe, expect, it } from 'vitest';
import { ALL_CARDS, REFERENCE_SECTIONS, getSessionCard, hintFor } from './index';
import type { Card } from './types';

interface LatexSource {
  label: string;
  latex: string;
}

function renderOk(latex: string): string {
  return katex.renderToString(latex, { throwOnError: true, displayMode: false });
}

function collectCardLatex(c: Card): LatexSource[] {
  const out: LatexSource[] = [];
  out.push({ label: 'answerLatex', latex: c.answerLatex });
  if (c.ruleLatex) out.push({ label: 'ruleLatex', latex: c.ruleLatex });

  if (c.game === 'blitz') {
    out.push({ label: 'promptLatex', latex: c.promptLatex });
    if (c.mode === 'choice') {
      c.choices.forEach((ch, i) => out.push({ label: `choices[${i}]`, latex: ch }));
    }
  } else if (c.game === 'forge') {
    c.segments.forEach((seg, i) => out.push({ label: `segments[${i}]`, latex: seg }));
    c.slots.forEach((slot, i) => out.push({ label: `slots[${i}]`, latex: slot }));
    c.tiles.forEach((tile, i) => out.push({ label: `tiles[${i}]`, latex: tile }));
  } else {
    if (c.promptLatex) out.push({ label: 'promptLatex', latex: c.promptLatex });
    (c.bucketsLatex ?? []).forEach((b, i) => out.push({ label: `bucketsLatex[${i}]`, latex: b }));
  }
  return out;
}

function plainTextFields(c: Card): Array<{ field: string; text: string }> {
  const fields: Array<{ field: string; text: string }> = [{ field: 'shortcut', text: c.shortcut }];
  if (c.game === 'blitz' && c.mode === 'pad') {
    fields.push({ field: 'answerText', text: c.answerText });
    if (c.unit) fields.push({ field: 'unit', text: c.unit });
  }
  if (c.game === 'slicer') {
    if (c.promptText) fields.push({ field: 'promptText', text: c.promptText });
    c.buckets.forEach((b, i) => fields.push({ field: `buckets[${i}]`, text: b }));
  }
  return fields;
}

describe('KaTeX rendering gate — zero broken LaTeX', () => {
  it('renders every LaTeX string on every card without throwing', () => {
    let count = 0;
    const failures: string[] = [];
    for (const c of ALL_CARDS) {
      for (const src of collectCardLatex(c)) {
        count += 1;
        try {
          const html = renderOk(src.latex);
          if (!html.includes('katex')) failures.push(`${c.id} ${src.label}: missing katex markup`);
        } catch (err) {
          failures.push(`${c.id} ${src.label}: ${src.latex} → ${(err as Error).message}`);
        }
      }
    }
    expect(failures).toEqual([]);
    expect(count).toBeGreaterThan(2000);
  });

  it('renders every reference drawer formula cleanly', () => {
    let count = 0;
    const failures: string[] = [];
    for (const section of REFERENCE_SECTIONS) {
      for (const entry of section.entries) {
        const sources = [
          ...(entry.latex ? [{ label: 'latex', latex: entry.latex }] : []),
          ...(entry.formulas ?? []).map((latex, i) => ({ label: `formulas[${i}]`, latex })),
        ];
        for (const src of sources) {
          count += 1;
          try {
            const html = renderOk(src.latex);
            if (!html.includes('katex')) failures.push(`${section.id} / ${entry.title} ${src.label}: missing katex markup`);
          } catch (err) {
            failures.push(`${section.id} / ${entry.title} ${src.label}: ${(err as Error).message}`);
          }
        }
      }
    }
    expect(failures).toEqual([]);
    expect(count).toBeGreaterThan(100);
  });

  it('renders every hint rule, solution line and highlighted final answer', () => {
    let count = 0;
    const failures: string[] = [];
    for (const base of ALL_CARDS) {
      for (const cycle of [0, 1, 2]) {
        const card = getSessionCard(base.id, cycle);
        if (!card) {
          failures.push(`${base.id} cycle ${cycle}: missing card`);
          continue;
        }
        const hint = hintFor(card);
        if (!hint.ruleLatex) failures.push(`${base.id} cycle ${cycle}: missing rule formula`);
        const latexSources: Array<{ label: string; latex: string }> = [];
        if (hint.ruleLatex) latexSources.push({ label: 'ruleLatex', latex: hint.ruleLatex });
        hint.solution.forEach((line, i) => {
          if (line.latex) latexSources.push({ label: `solution[${i}]`, latex: line.latex });
        });
        if (hint.finalAnswer.latex) latexSources.push({ label: 'finalAnswer', latex: hint.finalAnswer.latex });
        for (const src of latexSources) {
          count += 1;
          try {
            const html = renderOk(src.latex);
            if (!html.includes('katex')) failures.push(`${base.id} cycle ${cycle} ${src.label}: missing katex markup`);
          } catch (err) {
            failures.push(`${base.id} cycle ${cycle} ${src.label}: ${(err as Error).message}`);
          }
        }
      }
    }
    expect(failures).toEqual([]);
    expect(count).toBeGreaterThan(2000);
  });

  it('never shows raw LaTeX syntax in plain-text fields', () => {
    const bad: string[] = [];
    // Set braces like {1, 2, 3} are valid maths notation; backslash commands and $...$ are raw LaTeX.
    const rawPatterns = [/\\[a-zA-Z]+/, /\$[^$]+\$/];
    for (const c of ALL_CARDS) {
      for (const { field, text } of plainTextFields(c)) {
        // "3 2/5" style is fine; only backslash commands, braces and $...$ are raw LaTeX.
        for (const re of rawPatterns) {
          if (re.test(text)) bad.push(`${c.id} ${field}: ${text}`);
        }
      }
    }
    for (const section of REFERENCE_SECTIONS) {
      for (const entry of section.entries) {
        const texts = [
          entry.title,
          entry.note,
          entry.explanation,
          entry.shortcut,
          ...entry.example,
          ...(entry.lines ?? []),
          ...(entry.cells ?? []),
        ];
        for (const text of texts) {
          for (const re of rawPatterns) {
            if (re.test(text)) bad.push(`reference ${section.id}: ${text}`);
          }
        }
      }
    }
    expect(bad).toEqual([]);
  });
});
