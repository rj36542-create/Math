import { useEffect, useMemo, useRef, useState } from 'react';
import { REFERENCE_SECTIONS, TOPIC_BY_ID } from '../curriculum/index';
import { BookIcon, CloseIcon } from './Icons';
import { Tex } from './Math';

interface ReferenceDrawerProps {
  open: boolean;
  onClose: () => void;
}

export function ReferenceDrawer({ open, onClose }: ReferenceDrawerProps) {
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    setQuery('');
    const timer = window.setTimeout(() => inputRef.current?.focus(), 40);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  const sections = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return REFERENCE_SECTIONS;
    const terms = q.split(/\s+/).filter(Boolean);
    return REFERENCE_SECTIONS.map((section) => {
      const sectionText = `${section.title} ${TOPIC_BY_ID[section.topicId].title}`.toLowerCase();
      return {
        ...section,
        entries: section.entries.filter((entry) => {
          const hay = [entry.title, entry.note, entry.latex ?? '', ...(entry.lines ?? []), sectionText]
            .join(' ')
            .toLowerCase();
          return terms.every((term) => hay.includes(term));
        }),
      };
    }).filter((section) => section.entries.length > 0);
  }, [query]);

  if (!open) return null;
  const total = sections.reduce((acc, s) => acc + s.entries.length, 0);

  return (
    <div className="drawer-layer" data-testid="reference-drawer">
      <div className="drawer-backdrop" onClick={onClose} aria-hidden="true" />
      <aside className="reference-drawer" role="dialog" aria-modal="true" aria-label="Quick Paper Reference">
        <header className="drawer-head">
          <div className="drawer-title-wrap">
            <BookIcon size={28} />
            <h2 className="drawer-title">QUICK PAPER REFERENCE</h2>
          </div>
          <button
            ref={closeRef}
            type="button"
            className="paper-btn drawer-close"
            data-testid="close-reference"
            onClick={onClose}
            aria-label="Close reference drawer"
          >
            <CloseIcon size={20} />
          </button>
        </header>
        <div className="drawer-search-row">
          <label className="sr-only" htmlFor="ref-search">
            Search formulas, rules and tables
          </label>
          <input
            id="ref-search"
            ref={inputRef}
            data-testid="reference-search"
            className="drawer-search"
            placeholder="Search: primes, 1/7, cone, SI, 19×7, Venn…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            autoComplete="off"
            spellCheck={false}
          />
          <span className="drawer-count" data-testid="reference-count">
            {total} {total === 1 ? 'entry' : 'entries'}
          </span>
        </div>
        <div className="drawer-body">
          {sections.length === 0 ? (
            <p className="drawer-empty">
              No paper matches “{query}”. Try “prime”, “fraction”, “cone” or “Venn”.
            </p>
          ) : (
            sections.map((section) => (
              <section key={section.id} className="ref-section" data-testid={`ref-section-${section.id}`}>
                <h3 className="ref-section-title">
                  {section.title}
                  <span className="ref-section-tag">{TOPIC_BY_ID[section.topicId].shortTitle}</span>
                </h3>
                <div className="ref-entries">
                  {section.entries.map((entry, i) => (
                    <article key={`${section.id}-${i}`} className="ref-entry">
                      <h4 className="ref-entry-title">{entry.title}</h4>
                      {entry.latex ? (
                        <div className="ref-latex">
                          <Tex latex={entry.latex} display />
                        </div>
                      ) : null}
                      {entry.lines ? (
                        <div className="ref-lines">
                          {entry.lines.map((line, j) => (
                            <span className="ref-line" key={j}>
                              {line}
                            </span>
                          ))}
                        </div>
                      ) : null}
                      <p className="ref-note">{entry.note}</p>
                    </article>
                  ))}
                </div>
              </section>
            ))
          )}
        </div>
      </aside>
    </div>
  );
}
