import { ALLOWED_DURATIONS } from '../curriculum/types';
import type { DurationMins, PartId } from '../curriculum/types';
import { CARDS_BY_PART, PARTS, TOPICS } from '../curriculum/index';
import { targetCountFor } from '../engine/index';
import type { ProgressOverview } from '../engine/types';
import { palette, partAccents } from '../theme/palette';
import { ArrowIcon, BookIcon, ClockIcon, FolderIcon, StarIcon } from './Icons';
import { Tex } from './Math';
import { SoundToggle } from './SoundToggle';

interface DeskViewProps {
  overview: ProgressOverview | null;
  durationMins: DurationMins;
  onDurationChange: (d: DurationMins) => void;
  onStartDuel: () => void;
  onPickFolder: (part: PartId) => void;
  onOpenReference: () => void;
}

function accentHex(accent: keyof typeof palette, useDarkText: boolean): { bg: string; fg: string } {
  const bg = palette[accent];
  return { bg, fg: useDarkText ? palette.deepInk : palette.warmPaper };
}

function folderProgress(overview: ProgressOverview | null, part: PartId) {
  const p = overview?.parts.find((x) => x.part === part);
  const total = CARDS_BY_PART[part].length;
  return {
    pct: p?.masteryPct ?? 0,
    studied: p?.studied ?? 0,
    mastered: p?.mastered ?? 0,
    total,
    due: p?.due ?? 0,
  };
}

export function DeskView({
  overview,
  durationMins,
  onDurationChange,
  onStartDuel,
  onPickFolder,
  onOpenReference,
}: DeskViewProps) {
  const selectedCards = targetCountFor(durationMins);
  const ready = overview !== null;
  const streak = overview?.streakDays ?? 0;
  const accuracy = overview ? Math.round(overview.accuracyToday * 100) : 0;
  const totalMastered = overview?.totalMastered ?? 0;
  const totalCards = overview?.totalCards ?? 663;
  const reviewsToday = overview?.reviewsToday ?? 0;
  const topicsPerPart: Record<PartId, number> = { 0: 1, 1: 4, 2: 4, 3: 5 };

  return (
    <div className="desk" data-testid="desk">
      <svg className="desk-scenery desk-scenery--left" viewBox="0 0 220 220" aria-hidden="true">
        <path d="M-10 150 Q 60 80 130 140 T 230 120 L 230 240 L -10 240 Z" fill={palette.lightAqua} opacity="0.12" />
        <circle cx="40" cy="52" r="26" fill={palette.moonCream} opacity="0.14" />
        <path d="M150 26 l20 10 -8 18 -20 -10 Z" fill={palette.gold} opacity="0.22" />
      </svg>
      <svg className="desk-scenery desk-scenery--right" viewBox="0 0 240 260" aria-hidden="true">
        <path d="M250 70 Q 170 120 190 220 L 250 260 Z" fill={palette.roofRust} opacity="0.22" />
        <circle cx="182" cy="60" r="34" fill={palette.gold} opacity="0.18" />
        <path d="M60 190 l34 -14 10 26 -34 14 Z" fill={palette.lightAqua} opacity="0.16" />
      </svg>

      <header className="desk-header">
        <div className="brand">
          <div className="brand-eyebrow">
            <span className="brand-dot" /> PAPER CUT-OUT DRILLS
          </div>
          <h1 className="brand-title">
            MATH <span className="brand-title-accent">MASTERY</span>
          </h1>
          <p className="brand-sub">
            Tables 1–20 + Complete Mathematics Parts 1–3 · 10–200 minutes a day
          </p>
        </div>

        <div className="desk-stats" aria-label="Your progress">
          <div className="stat-chip stat-chip--streak" data-testid="stat-streak">
            <StarIcon size={22} />
            <div>
              <span className="stat-value">{streak}</span>
              <span className="stat-label">day streak</span>
            </div>
          </div>
          <div className="stat-chip">
            <div>
              <span className="stat-value">
                {totalMastered}
                <span className="stat-value-small"> / {totalCards}</span>
              </span>
              <span className="stat-label">cards mastered</span>
            </div>
          </div>
          <div className="stat-chip stat-chip--today">
            <div>
              <span className="stat-value">{reviewsToday === 0 ? '—' : `${accuracy}%`}</span>
              <span className="stat-label">{reviewsToday === 0 ? 'no stamps today yet' : `${reviewsToday} stamped today`}</span>
            </div>
          </div>
        </div>

        <div className="desk-actions">
          <SoundToggle />
          <button type="button" className="paper-btn ref-trigger" data-testid="open-reference" aria-label="Open Quick Reference" onClick={onOpenReference}>
            <BookIcon size={22} /> QUICK REFERENCE
          </button>
        </div>
      </header>

      <main className="desk-main">
        <section className="duel-poster taped-card" aria-labelledby="duel-title">
          <div className="tape tape--tl" aria-hidden="true" />
          <div className="tape tape--tr" aria-hidden="true" />
          <div className="duel-copy">
            <div className="duel-eyebrow">ONE-CLICK INTERLEAVED SESSION</div>
            <h2 className="duel-title" id="duel-title">
              DAILY PAPER DUEL
            </h2>
            <p className="duel-desc">
              One mixed run across <strong>Tables 1–20</strong> and <strong>Parts 1–3</strong>. FSRS-7 schedules every
              card. Misses stamp instantly, return 3 turns later, and finish in the mandatory
              <strong> Fix Your Misses</strong> Victory Lap.
            </p>
            <div className="duel-controls">
              <div className="timer-pills" role="group" aria-label="Choose session length">
                {ALLOWED_DURATIONS.map((mins) => (
                  <button
                    key={mins}
                    type="button"
                    className={`timer-pill${durationMins === mins ? ' is-active' : ''}`}
                    data-testid={`duration-${mins}`}
                    aria-pressed={durationMins === mins}
                    onClick={() => onDurationChange(mins)}
                  >
                    <span className="timer-pill-main">
                      <ClockIcon size={15} /> <span className="timer-pill-mins">{mins}m</span>
                    </span>
                    <span className="timer-pill-cards">{targetCountFor(mins)} cards</span>
                  </button>
                ))}
              </div>
              <button
                type="button"
                className="paper-btn paper-btn--orange duel-start"
                data-testid="start-duel"
                onClick={onStartDuel}
                disabled={!ready}
              >
                {ready ? 'START DAILY DUEL' : 'SHUFFLING…'} <ArrowIcon size={22} />
              </button>
            </div>
            <div className="duel-foot">
              <span className="duel-foot-pill duel-foot-pill--count" data-testid="duration-summary">
                {durationMins}m → {selectedCards} cards
              </span>
              <span className="duel-foot-pill">Interleaved Parts 0–3</span>
              <span className="duel-foot-pill">Ends at 100% recall</span>
            </div>
          </div>
          <div className="duel-art" aria-hidden="true">
            <div className="mini-card mini-card--a">
              <Tex latex="7 \times 8 = 56" />
              <span className="mini-stamp">HIT</span>
            </div>
            <div className="mini-card mini-card--b">
              <Tex latex="(a+b)^2" />
              <span className="mini-stamp mini-stamp--gold">FORGE</span>
            </div>
            <div className="mini-card mini-card--c">
              <Tex latex="\frac{1}{4} = 25\%" />
              <span className="mini-stamp mini-stamp--red">MISS</span>
            </div>
            <div className="duel-burst">
              <span>10–200</span>
              <small>MIN / SESSION</small>
            </div>
          </div>
        </section>

        <section className="folders-section" aria-label="Topic folders">
          <div className="folders-head">
            <h2 className="folders-title">OR PICK A PAPER FOLDER</h2>
            <span className="folders-hint">Tap a folder, pick 10–200 minutes, and start</span>
          </div>
          <div className="folders">
            {PARTS.map((part) => {
              const fp = folderProgress(overview, part.id);
              const accentKey = partAccents[part.id];
              const colors = accentHex(accentKey, accentKey !== 'roofRust');
              const topicTitle = TOPICS.filter((t) => t.part === part.id)
                .map((t) => t.shortTitle)
                .slice(0, 3)
                .join(' · ');
              return (
                <button
                  key={part.id}
                  type="button"
                  className={`folder folder--${part.id}`}
                  data-testid={`folder-${part.id}`}
                  onClick={() => onPickFolder(part.id)}
                  disabled={!ready}
                  aria-label={`Choose length for ${part.label} session`}
                >
                  <span className="folder-tab" style={{ backgroundColor: colors.bg, color: colors.fg }}>
                    <FolderIcon size={30} tabColor={colors.bg} />
                    <span className="folder-tab-label">{topicsPerPart[part.id]} {topicsPerPart[part.id] === 1 ? 'deck' : 'topics'}</span>
                  </span>
                  <span className="folder-body">
                    <span className="folder-name">{part.label}</span>
                    <span className="folder-sub">{part.subtitle}</span>
                    <span className="folder-topics">{topicTitle}</span>
                    <span className="folder-mastery">
                      <span className="folder-mastery-head">
                        <span className="folder-mastery-label">MASTERY</span>
                        <span className="folder-mastery-pct" data-testid={`folder-mastery-${part.id}`}>
                          {fp.pct}%
                        </span>
                      </span>
                      <span className="folder-bar" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={fp.pct} aria-label={`${part.label} mastery`}>
                        <span className="folder-bar-fill" style={{ width: `${Math.max(fp.pct, 2)}%`, backgroundColor: colors.bg }} />
                      </span>
                      <span className="folder-meta">
                        {fp.studied} studied · {fp.mastered} mastered{fp.due > 0 ? ` · ${fp.due} due` : ''}
                      </span>
                    </span>
                  </span>
                  <span className="folder-play">
                    PLAY · PICK TIME <ArrowIcon size={18} />
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        <footer className="desk-foot">
          <div className="steps-strip" aria-label="How sessions work">
            <span className="step-chip"><b>1</b> RECALL</span>
            <span className="step-arrow">→</span>
            <span className="step-chip step-chip--red"><b>2</b> MISS? INSTANT FIX + 3-TURN RETURN</span>
            <span className="step-arrow">→</span>
            <span className="step-chip step-chip--gold"><b>3</b> FIX YOUR MISSES VICTORY LAP</span>
          </div>
          <span className="desk-foot-note">663 cards · offline KaTeX · Rust FSRS-7 engine</span>
        </footer>
      </main>
    </div>
  );
}
