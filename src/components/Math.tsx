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
