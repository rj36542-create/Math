import katex from 'katex';
import { describe, expect, it } from 'vitest';
import { ALL_CARDS, REFERENCE_SECTIONS } from './index';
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
        if (!entry.latex) continue;
        count += 1;
        try {
          renderOk(entry.latex);
        } catch (err) {
          failures.push(`${section.id} / ${entry.title}: ${(err as Error).message}`);
        }
      }
    }
    expect(failures).toEqual([]);
    expect(count).toBeGreaterThan(50);
  });

  it('never shows raw LaTeX syntax in plain-text fields', () => {
    const bad: string[] = [];
    const rawPatterns = [/\\[a-zA-Z]+/, /[{}]/, /\$[^$]+\$/];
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
        const texts = [entry.title, entry.note, ...(entry.lines ?? [])];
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
