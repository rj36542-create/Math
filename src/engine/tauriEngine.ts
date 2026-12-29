import { invoke } from '@tauri-apps/api/core';
import type { PartId } from '../curriculum/types';
import type { AnswerResult, MathEngine, ProgressOverview, SessionPlan } from './types';

/** True when running inside the Tauri v2 webview (desktop shell). */
export function isTauriRuntime(): boolean {
  if (typeof window === 'undefined') return false;
  const w = window as unknown as { __TAURI_INTERNALS__?: unknown; __TAURI__?: unknown };
  return Boolean(w.__TAURI_INTERNALS__ ?? w.__TAURI__);
}

/** Thin adapter over the three Rust commands in `src-tauri/src/desktop.rs`. */
export class TauriEngine implements MathEngine {
  async getDailySession(durationMins: number, filterPart: PartId | null): Promise<SessionPlan> {
    return invoke<SessionPlan>('get_daily_session', { durationMins, filterPart });
  }

  async submitAnswer(cardId: string, isCorrect: boolean, responseMs: number): Promise<AnswerResult> {
    return invoke<AnswerResult>('submit_answer', { cardId, isCorrect, responseMs: Math.round(responseMs) });
  }

  async getProgressOverview(): Promise<ProgressOverview> {
    return invoke<ProgressOverview>('get_progress_overview');
  }
}
