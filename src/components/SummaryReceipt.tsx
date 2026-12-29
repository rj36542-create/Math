import { useEffect } from 'react';
import type { PartId } from '../curriculum/types';
import { playVictory } from '../audio/sfx';
import { PARTS } from '../curriculum/topics';
import { formatClock } from '../engine/gameUtils';
import type { ProgressOverview } from '../engine/types';
import { palette } from '../theme/palette';
import { ArrowIcon, ScissorsIcon, StarIcon } from './Icons';

export interface SessionSummary {
  durationMins: number;
  filterPart: PartId | null;
  mainTotal: number;
  mainAnswered: number;
  mainCorrect: number;
  totalAnswers: number;
  missedCount: number;
  lapFixedCount: number;
  elapsedSeconds: number;
  overview: ProgressOverview;
  completedAt: string;
}

interface SummaryReceiptProps {
  summary: SessionSummary;
  onExit: () => void;
  onPlayAgain: () => void;
}

function accentColor(accent: string): string {
  switch (accent) {
    case 'lightAqua':
      return palette.lightAqua;
    case 'roofRust':
      return palette.roofRust;
    case 'burntOrange':
      return palette.burntOrange;
    default:
      return palette.gold;
  }
}

export function SummaryReceipt({ summary, onExit, onPlayAgain }: SummaryReceiptProps) {
  // Gold wax-seal press + short completion chord when the receipt lands.
  useEffect(() => {
    playVictory();
  }, []);

  const accuracy = summary.mainAnswered === 0 ? 0 : Math.round((summary.mainCorrect / summary.mainAnswered) * 100);
  const hadMisses = summary.missedCount > 0;
  const sessionLabel =
    summary.filterPart === null ? 'Daily Paper Duel' : PARTS[summary.filterPart]?.label ?? 'Session';

  return (
    <div className="summary-screen" data-testid="summary-screen">
      <div className="receipt taped-card" data-testid="summary-receipt">
        <div className="tape tape--tl" aria-hidden="true" />
        <div className="tape tape--br" aria-hidden="true" />
        <div className="receipt-head">
          <div>
            <div className="receipt-eyebrow">MATH MASTERY · PAPER SUMMARY RECEIPT</div>
            <h1 className="receipt-title">SESSION COMPLETE</h1>
            <div className="receipt-sub">
              {sessionLabel} · {summary.durationMins}-minute run
            </div>
          </div>
          <div className="receipt-stamp" data-testid="recall-stamp">
            <span className="receipt-stamp-big">100%</span>
            <span className="receipt-stamp-small">RECALL</span>
          </div>
        </div>

        <div className="receipt-cut" aria-hidden="true">
          <ScissorsIcon size={20} />
          <span className="receipt-cut-line" />
        </div>

        <dl className="receipt-rows">
          <div className="receipt-row">
            <dt>First-pass accuracy</dt>
            <dd data-testid="summary-accuracy">{accuracy}%</dd>
          </div>
          <div className="receipt-row">
            <dt>Cards in run</dt>
            <dd>
              {summary.mainTotal} <span className="receipt-small">({summary.mainCorrect} first-pass hits)</span>
            </dd>
          </div>
          <div className="receipt-row">
            <dt>Misses fixed in Victory Lap</dt>
            <dd data-testid="summary-misses">
              {hadMisses ? `${summary.lapFixedCount} / ${summary.missedCount}` : 'None — clean sheet!'}
            </dd>
          </div>
          <div className="receipt-row">
            <dt>Total answers stamped</dt>
            <dd>{summary.totalAnswers}</dd>
          </div>
          <div className="receipt-row">
            <dt>Session time</dt>
            <dd>
              {formatClock(summary.elapsedSeconds)} <span className="receipt-small">of {summary.durationMins}:00</span>
            </dd>
          </div>
          <div className="receipt-row">
            <dt>Daily streak</dt>
            <dd data-testid="summary-streak">
              <StarIcon size={18} /> {summary.overview.streakDays} {summary.overview.streakDays === 1 ? 'day' : 'days'}
            </dd>
          </div>
        </dl>

        <section className="receipt-mastery" aria-label="Mastery per part">
          <h2 className="receipt-section-title">MASTERY BY PART</h2>
          {summary.overview.parts.map((p) => {
            const info = PARTS[p.part];
            const fill = accentColor(info?.accent ?? 'gold');
            const tabText = info?.accent === 'roofRust' ? palette.warmPaper : palette.deepInk;
            return (
              <div className="mastery-row" key={p.part}>
                <div className="mastery-head">
                  <span className="mastery-label" style={{ backgroundColor: fill, color: tabText }}>
                    {p.label}
                  </span>
                  <span className="mastery-value">
                    {p.masteryPct}% <span className="receipt-small">· {p.mastered} / {p.total} mastered</span>
                  </span>
                </div>
                <div className="mastery-track" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={p.masteryPct} aria-label={`${p.label} mastery`}>
                  <div className="mastery-fill" style={{ width: `${Math.max(p.masteryPct, 1.5)}%`, backgroundColor: fill }} />
                </div>
              </div>
            );
          })}
        </section>

        <div className="receipt-footer">
          <div className="receipt-note">
            {hadMisses
              ? 'Every miss was replayed until it stuck. Come back tomorrow — FSRS-7 brings them due right before you forget.'
              : 'No misses this run. FSRS-7 has scheduled every card for its next review.'}
          </div>
          <div className="receipt-actions">
            <button type="button" className="paper-btn" data-testid="play-again-btn" onClick={onPlayAgain}>
              PLAY AGAIN
            </button>
            <button type="button" className="paper-btn paper-btn--orange" data-testid="back-to-desk-btn" onClick={onExit}>
              BACK TO DESK <ArrowIcon size={18} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
