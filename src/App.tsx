import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { DeskView } from './components/DeskView';
import { FolderLaunchSheet } from './components/FolderLaunchSheet';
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
  const [folderPicker, setFolderPicker] = useState<PartId | null>(null);
  const [referenceOpen, setReferenceOpen] = useState(false);
  const [fatalError, setFatalError] = useState<string | null>(null);
  const runCounter = useRef(0);
  const refreshRef = useRef<() => void>(() => {});
  const pushedOverlayRef = useRef(false);
  const ignorePopRef = useRef(false);

  const refreshOverview = useCallback(async () => {
    try {
      const next = await engine.getProgressOverview();
      setOverview(next);
      setFatalError(null);
    } catch (err) {
      setFatalError(err instanceof Error ? err.message : String(err));
    }
  }, [engine]);

  refreshRef.current = () => {
    void refreshOverview();
  };

  useEffect(() => {
    void refreshOverview();
  }, [refreshOverview]);

  const startSession = useCallback(
    (filterPart: PartId | null, mins?: DurationMins) => {
      runCounter.current += 1;
      const chosen = mins ?? durationMins;
      setDurationMins(chosen);
      setFolderPicker(null);
      setReferenceOpen(false);
      setSession({ key: runCounter.current, durationMins: chosen, filterPart });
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
  const openFolderPicker = useCallback((part: PartId) => setFolderPicker(part), []);
  const closeFolderPicker = useCallback(() => setFolderPicker(null), []);

  const overlayOpen = session !== null || referenceOpen || folderPicker !== null;

  // Android hardware back button: the system WebView calls history.back(), so each
  // overlay pushes one history entry. A back press closes the top overlay and lands
  // on the Desk; pressing back again on the Desk leaves the app normally.
  useEffect(() => {
    if (overlayOpen) {
      if (!pushedOverlayRef.current) {
        window.history.pushState({ ...(window.history.state ?? {}), mmOverlay: true }, '');
        pushedOverlayRef.current = true;
      }
    } else if (pushedOverlayRef.current) {
      pushedOverlayRef.current = false;
      const state = window.history.state as { mmOverlay?: boolean } | null;
      if (state?.mmOverlay) {
        ignorePopRef.current = true;
        window.history.back();
      }
    }
  }, [overlayOpen]);

  useEffect(() => {
    const onPopState = () => {
      if (ignorePopRef.current) {
        ignorePopRef.current = false;
        return;
      }
      if (!pushedOverlayRef.current) return;
      pushedOverlayRef.current = false;
      setSession((current) => {
        if (current) {
          refreshRef.current();
          return null;
        }
        return current;
      });
      setReferenceOpen(false);
      setFolderPicker(null);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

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
          onPickFolder={openFolderPicker}
          onOpenReference={openReference}
        />
      )}
      <ReferenceDrawer open={referenceOpen} onClose={closeReference} />
      {folderPicker !== null ? (
        <FolderLaunchSheet
          part={folderPicker}
          initialDuration={durationMins}
          onClose={closeFolderPicker}
          onStart={(part, mins) => startSession(part, mins)}
        />
      ) : null}
      {fatalError ? (
        <div className="toast-error" role="alert">
          {fatalError}
        </div>
      ) : null}
    </>
  );
}
