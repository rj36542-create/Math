import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { DeskView } from './components/DeskView';
import { PaperGrain } from './components/PaperGrain';
import { ReferenceDrawer } from './components/ReferenceDrawer';
import { SessionView } from './components/SessionView';
import { createEngine } from './engine/index';
import type { ProgressOverview } from './engine/types';
import type { DurationMins, PartId } from './curriculum/types';

interface ActiveSession {
  key: number;
  durationMins: DurationMins;
  filterPart: PartId | null;
}

export default function App() {
  const engine = useMemo(() => createEngine(), []);
  const [overview, setOverview] = useState<ProgressOverview | null>(null);
  const [durationMins, setDurationMins] = useState<DurationMins>(10);
  const [session, setSession] = useState<ActiveSession | null>(null);
  const [referenceOpen, setReferenceOpen] = useState(false);
  const [fatalError, setFatalError] = useState<string | null>(null);
  const runCounter = useRef(0);

  const refreshOverview = useCallback(async () => {
    try {
      const next = await engine.getProgressOverview();
      setOverview(next);
      setFatalError(null);
    } catch (err) {
      setFatalError(err instanceof Error ? err.message : String(err));
    }
  }, [engine]);

  useEffect(() => {
    void refreshOverview();
  }, [refreshOverview]);

  const startSession = useCallback(
    (filterPart: PartId | null) => {
      runCounter.current += 1;
      setSession({ key: runCounter.current, durationMins, filterPart });
    },
    [durationMins],
  );

  const exitSession = useCallback(() => {
    setSession(null);
    void refreshOverview();
  }, [refreshOverview]);

  const playAgain = useCallback(() => {
    setSession((current) => {
      if (!current) return current;
      runCounter.current += 1;
      return { key: runCounter.current, durationMins: current.durationMins, filterPart: current.filterPart };
    });
  }, []);

  const closeReference = useCallback(() => setReferenceOpen(false), []);
  const openReference = useCallback(() => setReferenceOpen(true), []);

  return (
    <>
      <PaperGrain />
      {session ? (
        <SessionView
          key={session.key}
          engine={engine}
          durationMins={session.durationMins}
          filterPart={session.filterPart}
          onExit={exitSession}
          onPlayAgain={playAgain}
          onOverview={setOverview}
        />
      ) : (
        <DeskView
          overview={overview}
          durationMins={durationMins}
          onDurationChange={setDurationMins}
          onStartDuel={() => startSession(null)}
          onStartPart={(part) => startSession(part)}
          onOpenReference={openReference}
        />
      )}
      <ReferenceDrawer open={referenceOpen} onClose={closeReference} />
      {fatalError ? (
        <div className="toast-error" role="alert">
          {fatalError}
        </div>
      ) : null}
    </>
  );
}
