import { useCallback, useEffect, useRef, useState } from 'react';
import { playCorrect, playDeal, playLap, playMiss } from '../audio/sfx';
import { getCard } from '../curriculum/index';
import { PART_BY_ID, TOPIC_BY_ID } from '../curriculum/topics';
import { REQUEUE_TURNS } from '../curriculum/types';
import type { Card, DurationMins, PartId } from '../curriculum/types';
import { GAME_LABEL, TURN_TIME_LIMIT, formatClock, formatIntervalDays } from '../engine/gameUtils';
import { requeueInsertIndex } from '../engine/queue';
import type {
  AnswerResult,
  MathEngine,
  PartProgress,
  ProgressOverview,
  SessionPlan,
} from '../engine/types';
import { palette } from '../theme/palette';
import { GameView } from './GameCards';
import { ClockIcon } from './Icons';
import { Tex } from './Math';
import { SummaryReceipt, type SessionSummary } from './SummaryReceipt';
import { SoundToggle } from './SoundToggle';

interface SessionViewProps {
  engine: MathEngine;
  durationMins: DurationMins;
  filterPart: PartId | null;
  onExit: () => void;
  onPlayAgain: () => void;
  onOverview: (overview: ProgressOverview) => void;
}

interface QueueItem {
  cardId: string;
  phase: 'main' | 'lap';
  firstEncounter: boolean;
}

interface StatsState {
  mainTotal: number;
  mainAnswered: number;
  mainCorrect: number;
  totalAnswers: number;
  totalMissEvents: number;
  missedIds: string[];
  lapFixed: string[];
  lapTotal: number;
}

type Stage = 'loading' | 'playing' | 'lapIntro' | 'summary' | 'error';

interface FeedbackState {
  correct: boolean;
  result: AnswerResult;
  card: Card;
  phase: 'main' | 'lap';
}

const EMPTY_STATS: StatsState = {
  mainTotal: 0,
  mainAnswered: 0,
  mainCorrect: 0,
  totalAnswers: 0,
  totalMissEvents: 0,
  missedIds: [],
  lapFixed: [],
  lapTotal: 0,
};

function snapshot(s: StatsState): StatsState {
  return { ...s, missedIds: [...s.missedIds], lapFixed: [...s.lapFixed] };
}

function partBadgeColors(part: PartId): { bg: string; fg: string } {
  switch (part) {
    case 0:
      return { bg: palette.lightAqua, fg: palette.deepInk };
    case 1:
      return { bg: palette.roofRust, fg: palette.warmPaper };
    case 2:
      return { bg: palette.burntOrange, fg: palette.deepInk };
    default:
      return { bg: palette.gold, fg: palette.deepInk };
  }
}

function fallbackOverview(parts: PartProgress[], nowIso: string): ProgressOverview {
  return {
    parts,
    streakDays: 0,
    reviewsToday: 0,
    correctToday: 0,
    accuracyToday: 0,
    totalCards: parts.reduce((acc, p) => acc + p.total, 0),
    totalMastered: parts.reduce((acc, p) => acc + p.mastered, 0),
    dueNow: parts.reduce((acc, p) => acc + p.due, 0),
    generatedAt: nowIso,
  };
}

export function SessionView({ engine, durationMins, filterPart, onExit, onPlayAgain, onOverview }: SessionViewProps) {
  const [stage, setStage] = useState<Stage>('loading');
  const [errorMessage, setErrorMessage] = useState('');
  const [queue, setQueue] = useState<QueueItem[]>([]);
  const [feedback, setFeedback] = useState<FeedbackState | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [stats, setStats] = useState<StatsState>(EMPTY_STATS);
  const [summary, setSummary] = useState<SessionSummary | null>(null);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [turnLimit, setTurnLimit] = useState(20);
  const [turnRemaining, setTurnRemaining] = useState(20);
  const [turnExpired, setTurnExpired] = useState(false);
  const [planInfo, setPlanInfo] = useState<SessionPlan | null>(null);
  const [combo, setCombo] = useState(0);

  const statsRef = useRef<StatsState>({ ...EMPTY_STATS });
  const comboRef = useRef(0);
  const startedAtRef = useRef<number>(Date.now());
  const shownAtRef = useRef<number>(0);
  const answeringRef = useRef(false);
  const lapStartedRef = useRef(false);
  const advanceRef = useRef<() => void>(() => {});

  const currentItem = queue[0];
  const activeCard = currentItem ? getCard(currentItem.cardId) : undefined;
  const displayCard = feedback ? feedback.card : activeCard;

  // --- Load the session plan once. -----------------------------------------
  useEffect(() => {
    let cancelled = false;
    setStage('loading');
    (async () => {
      try {
        const plan = await engine.getDailySession(durationMins, filterPart);
        if (cancelled) return;
        if (plan.cards.length === 0) throw new Error('No cards are available for this session.');
        const items: QueueItem[] = plan.cards.map((c) => ({ cardId: c.cardId, phase: 'main', firstEncounter: true }));
        startedAtRef.current = Date.now();
        lapStartedRef.current = false;
        comboRef.current = 0;
        setCombo(0);
        statsRef.current = { ...EMPTY_STATS, mainTotal: items.length };
        setStats(snapshot(statsRef.current));
        setPlanInfo(plan);
        setQueue(items);
        setSummary(null);
        setFeedback(null);
        setElapsedSec(0);
        setAttempt((a) => a + 1);
        setStage('playing');
      } catch (err) {
        if (cancelled) return;
        setErrorMessage(err instanceof Error ? err.message : String(err));
        setStage('error');
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [engine, durationMins, filterPart]);

  // --- Session elapsed clock. -----------------------------------------------
  useEffect(() => {
    if (stage !== 'playing' && stage !== 'lapIntro') return;
    const tick = () => setElapsedSec(Math.floor((Date.now() - startedAtRef.current) / 1000));
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [stage]);

  // --- Gentle per-turn countdown. --------------------------------------------
  useEffect(() => {
    if (stage !== 'playing' || feedback || !displayCard) return;
    const limit = TURN_TIME_LIMIT[displayCard.game];
    shownAtRef.current = performance.now();
    setTurnLimit(limit);
    setTurnRemaining(limit);
    setTurnExpired(false);
    const id = window.setInterval(() => {
      const elapsed = (performance.now() - shownAtRef.current) / 1000;
      const remaining = Math.max(0, limit - elapsed);
      setTurnRemaining(remaining);
      if (remaining <= 0) {
        setTurnExpired(true);
        window.clearInterval(id);
      }
    }, 150);
    return () => window.clearInterval(id);
  }, [stage, feedback, attempt, displayCard]);

  // --- Soft paper flick when a fresh card lands (skipped on the silent first paint). ---
  useEffect(() => {
    if (stage === 'playing' && !feedback && displayCard && attempt > 1) playDeal();
  }, [attempt, stage, feedback, displayCard]);

  // --- Victory Lap intro thump. ---------------------------------------------------
  useEffect(() => {
    if (stage === 'lapIntro') playLap();
  }, [stage]);

  // --- Keyboard: Enter/Space advances feedback, Esc returns to the desk. -----------
  useEffect(() => {
    if (stage !== 'playing' && stage !== 'lapIntro') return;
    const onKey = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
      if (event.key === 'Escape') {
        event.preventDefault();
        onExit();
        return;
      }
      if (!feedback || submitting) return;
      if (event.key === 'Enter' || event.key === ' ') {
        const tag = (event.target as HTMLElement | null)?.tagName;
        if (tag === 'BUTTON' || tag === 'INPUT' || tag === 'A' || tag === 'TEXTAREA') return;
        event.preventDefault();
        advanceRef.current();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [stage, feedback, submitting, onExit]);

  const finishSession = useCallback(async () => {
    const s = snapshot(statsRef.current);
    let overview: ProgressOverview;
    try {
      overview = await engine.getProgressOverview();
    } catch {
      const now = new Date().toISOString();
      overview = fallbackOverview(
        ([0, 1, 2, 3] as PartId[]).map((p) => ({
          part: p,
          label: PART_BY_ID[p].label,
          total: 0,
          studied: 0,
          mastered: 0,
          due: 0,
          masteryPct: 0,
          averageStability: 0,
        })),
        now,
      );
    }
    onOverview(overview);
    setSummary({
      durationMins,
      filterPart,
      mainTotal: s.mainTotal,
      mainAnswered: s.mainAnswered,
      mainCorrect: s.mainCorrect,
      totalAnswers: s.totalAnswers,
      missedCount: s.missedIds.length,
      lapFixedCount: s.lapFixed.length,
      elapsedSeconds: Math.max(1, Math.round((Date.now() - startedAtRef.current) / 1000)),
      overview,
      completedAt: new Date().toISOString(),
    });
    setFeedback(null);
    setStage('summary');
  }, [durationMins, engine, filterPart, onOverview]);

  const advance = useCallback(() => {
    if (!feedback) return;
    setFeedback(null);
    if (queue.length === 0) {
      if (!lapStartedRef.current && statsRef.current.missedIds.length > 0) {
        setStage('lapIntro');
      } else {
        void finishSession();
      }
      return;
    }
    setAttempt((a) => a + 1);
  }, [feedback, queue.length, finishSession]);

  advanceRef.current = advance;

  // Correct answers advance automatically (snappily); misses wait for the learner.
  useEffect(() => {
    if (!feedback || !feedback.correct) return;
    const id = window.setTimeout(() => advanceRef.current(), 1300);
    return () => window.clearTimeout(id);
  }, [feedback]);

  const handleAnswer = useCallback(
    async (correct: boolean) => {
      if (!planInfo || !currentItem || submitting || feedback || answeringRef.current) return;
      const card = getCard(currentItem.cardId);
      if (!card) return;
      answeringRef.current = true;
      setSubmitting(true);
      const responseMs = Math.max(1, Math.round(performance.now() - shownAtRef.current));
      try {
        const result = await engine.submitAnswer(card.id, correct, responseMs);
        if (correct) {
          comboRef.current += 1;
          setCombo(comboRef.current);
          playCorrect(comboRef.current);
        } else {
          comboRef.current = 0;
          setCombo(0);
          playMiss();
        }
        const s = statsRef.current;
        s.totalAnswers += 1;
        if (!correct) {
          s.totalMissEvents += 1;
          if (!s.missedIds.includes(card.id)) s.missedIds.push(card.id);
        }
        if (currentItem.phase === 'main') {
          if (currentItem.firstEncounter) {
            s.mainAnswered += 1;
            if (correct) s.mainCorrect += 1;
          }
        } else if (correct && !s.lapFixed.includes(card.id)) {
          s.lapFixed.push(card.id);
        }
        const rest = queue.slice(1);
        let nextQueue: QueueItem[];
        if (correct) {
          nextQueue = rest;
        } else {
          const index = requeueInsertIndex(rest.length, REQUEUE_TURNS);
          const requeued: QueueItem = { cardId: card.id, phase: currentItem.phase, firstEncounter: false };
          nextQueue = [...rest.slice(0, index), requeued, ...rest.slice(index)];
        }
        setQueue(nextQueue);
        setStats(snapshot(s));
        setFeedback({ correct, result, card, phase: currentItem.phase });
      } catch (err) {
        setErrorMessage(err instanceof Error ? err.message : String(err));
        setStage('error');
      } finally {
        answeringRef.current = false;
        setSubmitting(false);
      }
    },
    [engine, planInfo, currentItem, submitting, feedback, queue],
  );

  const startLap = useCallback(() => {
    const missed = statsRef.current.missedIds;
    const items: QueueItem[] = missed.map((cardId) => ({ cardId, phase: 'lap', firstEncounter: false }));
    lapStartedRef.current = true;
    comboRef.current = 0;
    setCombo(0);
    statsRef.current = { ...statsRef.current, lapTotal: items.length };
    setStats(snapshot(statsRef.current));
    setQueue(items);
    setFeedback(null);
    setAttempt((a) => a + 1);
    setStage('playing');
  }, []);

  // -------------------------------------------------------------------------
  // Render states
  // -------------------------------------------------------------------------
  if (stage === 'loading') {
    return (
      <div className="session-screen">
        <div className="session-center">
          <div className="session-loading taped-card">
            <div className="stack-art" aria-hidden="true">
              <span className="stack-card stack-card--1" />
              <span className="stack-card stack-card--2" />
              <span className="stack-card stack-card--3" />
            </div>
            <h1 className="session-loading-title">SHUFFLING YOUR PAPER DECK…</h1>
            <p className="session-loading-sub">Cutting, taping and stacking {durationMins} minutes of cards.</p>
          </div>
        </div>
      </div>
    );
  }

  if (stage === 'error') {
    return (
      <div className="session-screen">
        <div className="session-center">
          <div className="session-loading taped-card" role="alert">
            <h1 className="session-loading-title">THE PAPER JAMMED</h1>
            <p className="session-loading-sub">{errorMessage || 'Something went wrong while loading the session.'}</p>
            <button type="button" className="paper-btn paper-btn--orange" onClick={onExit}>
              BACK TO DESK
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (stage === 'summary' && summary) {
    return <SummaryReceipt summary={summary} onExit={onExit} onPlayAgain={onPlayAgain} />;
  }

  const inLapPhase = stage === 'lapIntro' || (currentItem?.phase ?? feedback?.phase) === 'lap';
  const phaseLabel = inLapPhase
    ? 'VICTORY LAP · FIX YOUR MISSES'
    : filterPart === null
      ? 'DAILY PAPER DUEL'
      : `${PART_BY_ID[filterPart].label} · ${PART_BY_ID[filterPart].tagline.toUpperCase()}`;

  let progressPct = 0;
  let progressLabel = '';
  if (inLapPhase) {
    const total = Math.max(1, stats.lapTotal);
    progressPct = ((total - queue.length) / total) * 100;
    progressLabel = `${total - queue.length} / ${total}`;
  } else {
    const total = Math.max(1, stats.mainTotal);
    const shown = Math.min(stats.mainTotal, stats.mainAnswered + (feedback ? 0 : 1));
    progressPct = (stats.mainAnswered / total) * 100;
    progressLabel = `${feedback ? stats.mainAnswered : shown} / ${stats.mainTotal}`;
  }

  const topBar = (
    <header className="session-top">
      <button type="button" className="paper-btn paper-btn--ghost exit-btn" data-testid="exit-session" onClick={onExit}>
        ← DESK
      </button>
      <div className="session-progress">
        <div className="session-phase">{phaseLabel}</div>
        <div className="progress-line">
          <div className="progress-track" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progressPct)} aria-label="Session progress">
            <div className="progress-fill" style={{ width: `${Math.max(progressPct, 2)}%` }} />
          </div>
          <span className="progress-count" data-testid="progress-count">
            {progressLabel}
          </span>
        </div>
      </div>
      <SoundToggle />
      <div className="session-clock" title="Session time">
        <ClockIcon size={20} />
        <span>
          {formatClock(elapsedSec)} <span className="session-clock-total">/ {formatClock(durationMins * 60)}</span>
        </span>
      </div>
    </header>
  );

  if (stage === 'lapIntro') {
    const missedCards = stats.missedIds.map((id) => getCard(id)).filter((c): c is Card => Boolean(c));
    const topicNames = Array.from(new Set(missedCards.map((c) => TOPIC_BY_ID[c.topicId].shortTitle)));
    return (
      <div className="session-screen" data-testid="session-screen">
        {topBar}
        <main className="session-main">
          <section className="lap-intro taped-card" data-testid="lap-intro">
            <div className="tape tape--tl" aria-hidden="true" />
            <div className="tape tape--br" aria-hidden="true" />
            <div className="stamp stamp--red lap-stamp">FIX YOUR MISSES</div>
            <h1 className="lap-title">VICTORY LAP</h1>
            <p className="lap-lead">
              You missed <strong>{missedCards.length}</strong> {missedCards.length === 1 ? 'card' : 'cards'} in this duel.
              Clear every one now — the session only ends at 100% recall.
            </p>
            <div className="lap-topics">
              {topicNames.map((t) => (
                <span className="chip chip--ink" key={t}>
                  {t}
                </span>
              ))}
            </div>
            <div className="lap-cards-preview" aria-hidden="true">
              {missedCards.slice(0, 5).map((c) => (
                <div className="mini-card" key={c.id}>
                  <Tex latex={c.game === 'forge' && c.answerLatex.length > 28 ? `${c.slots[0]}` : c.answerLatex} />
                </div>
              ))}
              {missedCards.length > 5 ? <span className="lap-more">+{missedCards.length - 5} more</span> : null}
            </div>
            <button type="button" className="paper-btn paper-btn--orange lap-start-btn" data-testid="start-lap" onClick={startLap}>
              START VICTORY LAP →
            </button>
            <p className="lap-note">
              Mandatory miss-clearing round · Every wrong card bounces back {REQUEUE_TURNS} turns later.
            </p>
          </section>
        </main>
      </div>
    );
  }

  if (!displayCard) {
    return (
      <div className="session-screen">
        {topBar}
        <div className="session-center">
          <div className="session-loading taped-card">
            <h1 className="session-loading-title">STAMPING YOUR RECEIPT…</h1>
          </div>
        </div>
      </div>
    );
  }

  const topic = TOPIC_BY_ID[displayCard.topicId];
  const badgeColors = partBadgeColors(displayCard.part);
  const timerRatio = turnLimit > 0 ? turnRemaining / turnLimit : 0;
  const answerIsPlain = displayCard.game === 'slicer' && !displayCard.bucketsLatex;
  const plainAnswer = answerIsPlain ? displayCard.buckets[displayCard.answerIndex] ?? '' : '';

  return (
    <div className="session-screen" data-testid="session-screen">
      {topBar}
      <main className="session-main">
        <div className="session-stage">
        <div
          className="game-card taped-card"
          data-testid="game-card"
          data-card-id={displayCard.id}
          data-game={displayCard.game}
          data-has-diagram={displayCard.game === 'slicer' && displayCard.diagram ? 'true' : 'false'}
          data-slots={displayCard.game === 'forge' ? String(displayCard.slots.length) : undefined}
          data-feedback={feedback ? (feedback.correct ? 'correct' : 'miss') : 'none'}
        >
          <div className="tape tape--tl" aria-hidden="true" />
          <div className="tape tape--br" aria-hidden="true" />
          <div className="card-top">
            <div className="card-badges">
              <span className="chip chip--topic" style={{ backgroundColor: badgeColors.bg, color: badgeColors.fg }}>
                {topic.shortTitle}
              </span>
              <span className="game-chip">{GAME_LABEL[displayCard.game]}</span>
            </div>
            {feedback ? (
              <span className="turn-clock turn-clock--done">{feedback.correct ? 'STAMPED' : 'MISSED'}</span>
            ) : (
              <div className={`turn-clock${turnExpired ? ' is-expired' : ''}`} title="Gentle per-card timer">
                <span className="turn-clock-label">{turnExpired ? "TIME'S UP · KEEP GOING" : `${Math.ceil(turnRemaining)}s`}</span>
                <div className="turn-timer">
                  <div
                    className={`turn-timer-fill${timerRatio < 0.3 ? ' is-low' : ''}`}
                    style={{ width: `${Math.max(0, Math.min(100, timerRatio * 100))}%` }}
                  />
                </div>
              </div>
            )}
          </div>

          {feedback ? (
            <div className="feedback" data-testid="feedback" data-result={feedback.correct ? 'correct' : 'miss'}>
              <div className="feedback-reminder">
                {displayCard.game === 'blitz' ? (
                  <Tex latex={displayCard.promptLatex} className="feedback-question-math" />
                ) : null}
                {displayCard.game === 'slicer' && displayCard.promptText ? (
                  <p className="feedback-question-text">{displayCard.promptText}</p>
                ) : null}
              </div>
              <div className="feedback-hero">
                <div className={`big-stamp ${feedback.correct ? 'is-correct' : 'is-miss'}`} data-testid="result-stamp">
                  {feedback.correct ? 'CORRECT!' : 'MISS'}
                </div>
                {feedback.correct && combo >= 2 ? (
                  <div className="combo-pop" data-testid="combo-pop">
                    {combo} IN A ROW
                  </div>
                ) : null}
                <div className="feedback-answer">
                  <div className="feedback-caption">{feedback.correct ? 'NAILED IT' : 'EXACT ANSWER + SHORTCUT'}</div>
                  {answerIsPlain ? (
                    <div className="feedback-answer-plain">{plainAnswer}</div>
                  ) : (
                    <Tex latex={displayCard.answerLatex} className="feedback-answer-math" />
                  )}
                </div>
              </div>
              {feedback.correct ? (
                <p className="feedback-shortcut">
                  <strong>WHY IT CLICKS:</strong> {displayCard.shortcut}
                </p>
              ) : (
                <>
                  <p className="feedback-shortcut">
                    <strong>MEMORY SHORTCUT:</strong> {displayCard.shortcut}
                  </p>
                  {displayCard.ruleLatex ? (
                    <div className="feedback-rule">
                      <Tex latex={displayCard.ruleLatex} />
                    </div>
                  ) : null}
                </>
              )}
              <div className="feedback-footer">
                {feedback.correct ? (
                  <div className="requeue-note requeue-note--correct">
                    <span className="requeue-dot" /> Next review in {formatIntervalDays(feedback.result.intervalDays)} · FSRS scheduled
                  </div>
                ) : (
                  <div className="requeue-note requeue-note--miss">
                    <span className="requeue-dot" /> Queued again in {REQUEUE_TURNS} turns · Cover → Copy → Compare
                  </div>
                )}
                <button
                  type="button"
                  className="paper-btn paper-btn--orange feedback-next"
                  data-testid="next-btn"
                  onClick={advance}
                  disabled={submitting}
                >
                  {feedback.correct ? 'NEXT CARD →' : 'GOT IT — NEXT →'}
                </button>
              </div>
            </div>
          ) : (
            <GameView key={`${attempt}-${displayCard.id}`} card={displayCard} disabled={submitting} onAnswer={handleAnswer} />
          )}
        </div>

        <div className="session-tip" aria-hidden="true">
          <span>ACTIVE RECALL</span> · MISS = INSTANT FIX + 3-TURN RETURN · MISSES CLEARED IN THE VICTORY LAP
        </div>
        </div>
      </main>
    </div>
  );
}
