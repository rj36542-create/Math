import katex from 'katex';
import { useMemo } from 'react';

interface MathProps {
  latex: string;
  display?: boolean;
  className?: string;
}

/**
 * Offline KaTeX renderer. Every LaTeX string in the curriculum is unit-tested
 * with `throwOnError: true`; the fallback only protects against unexpected data.
 */
export function Tex({ latex, display = false, className }: MathProps) {
  const html = useMemo(() => {
    try {
      return katex.renderToString(latex, {
        throwOnError: true,
        displayMode: display,
        strict: 'ignore',
        output: 'html',
      });
    } catch {
      return '';
    }
  }, [latex, display]);

  const classes = ['math', display ? 'math--display' : '', className ?? ''].filter(Boolean).join(' ');
  if (!html) {
    return <span className={classes}>{latex}</span>;
  }
  return <span className={classes} dangerouslySetInnerHTML={{ __html: html }} />;
}

type PromptChunk = { kind: 'text'; text: string } | { kind: 'math'; tex: string };

/** Split a prompt into readable \\text{...} runs and atomic math runs. */
function splitPrompt(source: string): PromptChunk[] {
  const chunks: PromptChunk[] = [];
  const re = /\\text\{([^{}]*)\}/g;
  let last = 0;
  let match: RegExpExecArray | null;
  while ((match = re.exec(source)) !== null) {
    const before = source.slice(last, match.index).trim();
    if (before) chunks.push({ kind: 'math', tex: before });
    const plain = match[1]
      .replace(/\\([%$&#_{}])/g, '$1')
      .replace(/\\,/g, ',')
      .replace(/\\ /g, ' ')
      .trim();
    if (plain) chunks.push({ kind: 'text', text: plain });
    last = re.lastIndex;
  }
  const rest = source.slice(last).trim();
  if (rest) chunks.push({ kind: 'math', tex: rest });
  return chunks.length > 0 ? chunks : [{ kind: 'math', tex: source }];
}

/**
 * Prompt renderer that keeps math expressions (ratios like 2:3, fractions)
 * unbreakable while plain-English runs still wrap naturally on narrow phones.
 */
export function PromptMath({ latex, className }: { latex: string; className?: string }) {
  const chunks = useMemo(() => splitPrompt(latex), [latex]);
  return (
    <span className={`prompt-wrap${className ? ` ${className}` : ''}`}>
      {chunks.map((chunk, i) =>
        chunk.kind === 'text' ? (
          <span className="prompt-text-chunk" key={i}>
            {chunk.text}{' '}
          </span>
        ) : (
          <Tex key={i} latex={chunk.tex} className="prompt-math-chunk" />
        ),
      )}
    </span>
  );
}
