import { LocalEngine } from './localEngine';
import { TauriEngine, isTauriRuntime } from './tauriEngine';
import type { MathEngine } from './types';

export * from './types';
export { LocalEngine, STORAGE_KEY, fallbackSchedule, targetCountFor, validateDuration, validateFilterPart } from './localEngine';
export { TauriEngine, isTauriRuntime } from './tauriEngine';
export { applyTurnOutcome, requeueInsertIndex } from './queue';

/** Use the Rust FSRS-7 backend inside Tauri; otherwise use the localStorage adapter. */
export function createEngine(): MathEngine {
  return isTauriRuntime() ? new TauriEngine() : new LocalEngine();
}
