import { useEffect, useMemo, useRef, useState } from 'react';
import { REFERENCE_CHAPTERS, TOPIC_BY_ID, chapterEntries, countChapterEntries } from '../curriculum/index';
import type { ReferenceEntry, ReferenceSection } from '../curriculum/index';
import { BookIcon, CloseIcon } from './Icons';
import { Tex } from './Math';

interface ReferenceDrawerProps {
  open: boolean;
  onClose: () => void;
}

function entryHaystack(entry: ReferenceEntry, section: ReferenceSection): string {
  return [
    entry.title,
    entry.note,
    entry.explanation,
    entry.shortcut,
    entry.latex ?? '',
    ...(entry.formulas ?? []),
    ...(entry.lines ?? []),
    ...(entry.cells ?? []),
    ...entry.example,
    section.title,
    TOPIC_BY_ID[section.topicId].title,
  ]
    .join(' ')
    .toLowerCase();
}

/** Quick Paper Reference book: chapter tabs, search, and expanded study cards. */
export function ReferenceDrawer({ open, onClose }: ReferenceDrawerProps) {
  const [query, setQuery] = useState('');
  const [chapterId, setChapterId] = useState('all');
  const inputRef = useRef<HTMLInputElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    setQuery('');
    setChapterId('all');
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

  const chapter = REFERENCE_CHAPTERS.find((c) => c.id === chapterId) ?? REFERENCE_CHAPTERS[0];
  const q = query.trim().toLowerCase();
  const terms = q.split(/\s+/).filter(Boolean);

  const sections = useMemo(() => {
    const base: ReferenceSection[] = q ? chapterEntries('all') : chapterEntries(chapterId);
    if (terms.length === 0) return base;
    return base
      .map((section) => ({
        ...section,
        entries: section.entries.filter((entry) => {
          const hay = entryHaystack(entry, section);
          return terms.every((term) => hay.includes(term));
        }),
      }))
      .filter((section) => section.entries.length > 0);
  }, [chapterId, q, terms]);

  if (!open) return null;
  const total = sections.reduce((acc, s) => acc + s.entries.length, 0);
  const bookTotal = countChapterEntries('all');

  const pickChapter = (id: string) => {
    setChapterId(id);
    bodyRef.current?.scrollTo({ top: 0 });
  };

  return (
    <div className="drawer-layer" data-testid="reference-drawer">
      <div className="drawer-backdrop" onClick={onClose} aria-hidden="true" />
      <aside className="reference-drawer" role="dialog" aria-modal="true" aria-label="Quick Paper Reference">
        <div className="drawer-top">
          <header className="drawer-head">
            <div className="drawer-title-wrap">
              <BookIcon size={28} />
              <div className="drawer-title-text">
                <h2 className="drawer-title">QUICK PAPER REFERENCE</h2>
                <span className="drawer-subtitle">
                  {bookTotal} entries · {REFERENCE_CHAPTERS.length - 1} chapters
                </span>
              </div>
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
              placeholder="Search: primes, 1/7, cone, SI, Venn…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              autoComplete="off"
              spellCheck={false}
            />
            <span className="drawer-count" data-testid="reference-count">
              {q ? `${total} of ${bookTotal}` : `${total} ${total === 1 ? 'entry' : 'entries'}`}
            </span>
          </div>

          <nav className="chapter-tabs" aria-label="Book chapters" data-testid="chapter-tabs">
            {REFERENCE_CHAPTERS.map((c) => {
              const count = countChapterEntries(c.id);
              const active = c.id === chapter.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  className={`chapter-tab${active ? ' is-active' : ''}`}
                  data-testid={`chapter-${c.id}`}
                  aria-pressed={active}
                  onClick={() => pickChapter(c.id)}
                >
                  <span className="chapter-tab-title">{c.title}</span>
                  <span className="chapter-tab-count">{count}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="drawer-body" ref={bodyRef}>
          {sections.length === 0 ? (
            <p className="drawer-empty">
              No paper matches “{query}”. Try “prime”, “fraction”, “cone” or “Venn”.
            </p>
          ) : (
            sections.map((section) => (
              <section key={section.id} className="ref-section" data-testid={`ref-section-${section.id}`}>
                <h3 className="ref-section-title">
                  <span>{section.title}</span>
                  <span className="ref-section-tag">{TOPIC_BY_ID[section.topicId].shortTitle}</span>
                </h3>
                <div className="ref-entries">
                  {section.entries.map((entry, i) => (
                    <article key={`${section.id}-${entry.title}-${i}`} className="ref-entry" data-testid="ref-entry">
                      <h4 className="ref-entry-title">{entry.title}</h4>
                      {entry.latex ? (
                        <div className="ref-latex">
                          <Tex latex={entry.latex} display />
                        </div>
                      ) : null}
                      {entry.formulas && entry.formulas.length > 0 ? (
                        <div className="ref-formulas">
                          {entry.formulas.map((formula) => (
                            <div className="ref-latex ref-latex--stacked" key={formula}>
                              <Tex latex={formula} display />
                            </div>
                          ))}
                        </div>
                      ) : null}
                      {entry.cells && entry.cells.length > 0 ? (
                        <div className={entry.pills ? 'ref-pills' : 'ref-cell-grid'} data-testid="ref-cells">
                          {entry.cells.map((cell) => (
                            <span className={entry.pills ? 'ref-pill' : 'ref-cell'} key={cell}>
                              {cell}
                            </span>
                          ))}
                        </div>
                      ) : null}
                      {entry.lines && entry.lines.length > 0 ? (
                        <div className="ref-lines">
                          {entry.lines.map((line) => (
                            <span className="ref-line" key={line}>
                              {line}
                            </span>
                          ))}
                        </div>
                      ) : null}
                      <div className="ref-block ref-block--why">
                        <h5 className="ref-block-label">WHY IT WORKS</h5>
                        <p className="ref-explanation">{entry.explanation}</p>
                      </div>
                      <div className="ref-block ref-block--example">
                        <h5 className="ref-block-label">STEP-BY-STEP EXAMPLE</h5>
                        <ol className="ref-example">
                          {entry.example.map((step, si) => (
                            <li key={si}>{step}</li>
                          ))}
                        </ol>
                      </div>
                      <div className="ref-block ref-block--hook">
                        <h5 className="ref-block-label">MEMORY HOOK</h5>
                        <p className="ref-shortcut">{entry.shortcut}</p>
                      </div>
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

