import { useEffect, useRef, useState } from 'react';
import { ALLOWED_DURATIONS } from '../curriculum/types';
import type { DurationMins, PartId } from '../curriculum/types';
import { PART_BY_ID, TOPICS } from '../curriculum/topics';
import { targetCountFor } from '../engine/index';
import { ArrowIcon, ClockIcon, CloseIcon, FolderIcon } from './Icons';
import { palette, partAccents } from '../theme/palette';

interface FolderLaunchSheetProps {
  part: PartId;
  initialDuration: DurationMins;
  onStart: (part: PartId, mins: DurationMins) => void;
  onClose: () => void;
}

/** Mobile-friendly sheet that lets the learner choose the session length for a paper folder. */
export function FolderLaunchSheet({ part, initialDuration, onStart, onClose }: FolderLaunchSheetProps) {
  const [mins, setMins] = useState<DurationMins>(initialDuration);
  const startRef = useRef<HTMLButtonElement>(null);
  const info = PART_BY_ID[part];
  const accent = palette[partAccents[part]];
  const accentDark = part === 1;
  const topics = TOPICS.filter((t) => t.part === part).map((t) => t.shortTitle);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    startRef.current?.focus({ preventScroll: true });
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className="sheet-layer" data-testid="folder-sheet" role="dialog" aria-modal="true" aria-label={`Start ${info.label}`}>
      <div className="sheet-backdrop" onClick={onClose} aria-hidden="true" />
      <section className="folder-sheet taped-card">
        <div className="tape tape--tl" aria-hidden="true" />
        <div className="tape tape--br" aria-hidden="true" />
        <header className="folder-sheet-head">
          <span className="folder-sheet-icon" style={{ backgroundColor: accent, color: accentDark ? palette.warmPaper : palette.deepInk }}>
            <FolderIcon size={30} tabColor={accent} />
          </span>
          <div className="folder-sheet-titles">
            <div className="folder-sheet-eyebrow">CHOOSE YOUR SESSION LENGTH</div>
            <h2 className="folder-sheet-title">{info.title}</h2>
            <p className="folder-sheet-sub">{topics.join(' · ')}</p>
          </div>
          <button type="button" className="paper-btn folder-sheet-close" onClick={onClose} aria-label="Close folder picker">
            <CloseIcon size={20} />
          </button>
        </header>

        <div className="folder-sheet-pills" role="group" aria-label="Choose session length">
          {ALLOWED_DURATIONS.map((m) => (
            <button
              key={m}
              type="button"
              className={`timer-pill folder-pill${mins === m ? ' is-active' : ''}`}
              data-testid={`folder-duration-${m}`}
              aria-pressed={mins === m}
              onClick={() => setMins(m)}
            >
              <ClockIcon size={15} />
              <span className="timer-pill-mins">{m}m</span>
              <span className="timer-pill-cards">{targetCountFor(m)} cards</span>
            </button>
          ))}
        </div>

        <div className="folder-sheet-summary" data-testid="folder-summary">
          <strong>{mins} minutes</strong> · <strong>{targetCountFor(mins)} cards</strong> · about 25 seconds per card
        </div>

        <div className="folder-sheet-actions">
          <button type="button" className="paper-btn" data-testid="folder-cancel" onClick={onClose}>
            CANCEL
          </button>
          <button
            ref={startRef}
            type="button"
            className="paper-btn paper-btn--orange folder-start-btn"
            data-testid="folder-start"
            onClick={() => onStart(part, mins)}
          >
            START {mins}m FOLDER <ArrowIcon size={20} />
          </button>
        </div>
      </section>
    </div>
  );
}
