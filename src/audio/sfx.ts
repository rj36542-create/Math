/**
 * Offline tactile paper-craft sound effects, synthesized with the Web Audio API.
 * No audio files, no network requests, no console output when audio is blocked.
 * The mute preference persists in localStorage under `math-mastery.sound-muted`.
 */
import { useSyncExternalStore } from 'react';

const STORAGE_KEY = 'math-mastery.sound-muted';
type Listener = () => void;
const listeners = new Set<Listener>();

function readMuted(): boolean {
  try {
    return typeof localStorage !== 'undefined' && localStorage.getItem(STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

let muted = readMuted();
let ctx: AudioContext | null = null;
let noiseBuffer: AudioBuffer | null = null;

export function isMuted(): boolean {
  return muted;
}

export function setMuted(next: boolean): void {
  if (muted === next) return;
  muted = next;
  try {
    localStorage.setItem(STORAGE_KEY, next ? '1' : '0');
  } catch {
    /* Storage can be blocked in private mode; the in-memory choice still applies. */
  }
  listeners.forEach((listener) => listener());
}

export function toggleMuted(): boolean {
  setMuted(!muted);
  return muted;
}

export function subscribeMuted(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** React hook: current mute flag, reactive to toggles from any component. */
export function useSoundMuted(): boolean {
  return useSyncExternalStore(subscribeMuted, isMuted, () => false);
}

function audioContext(): AudioContext | null {
  if (muted || typeof window === 'undefined') return null;
  if (!ctx) {
    const Ctor = window.AudioContext;
    if (!Ctor) return null;
    try {
      ctx = new Ctor();
    } catch {
      ctx = null;
      return null;
    }
  }
  if (ctx.state === 'suspended') {
    void ctx.resume().catch(() => undefined);
  }
  return ctx;
}

/** Call from the first real user gesture so the AudioContext starts unlocked. */
export function unlockAudio(): void {
  if (muted) return;
  const c = audioContext();
  if (!c) return;
  try {
    if (!noiseBuffer) {
      const length = Math.floor(c.sampleRate * 0.25);
      const buffer = c.createBuffer(1, length, c.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i += 1) {
        data[i] = Math.random() * 2 - 1;
      }
      noiseBuffer = buffer;
    }
  } catch {
    /* Audio is optional; never break play. */
  }
}

function safe(run: () => void): void {
  try {
    run();
  } catch {
    /* Ignore audio failures entirely. */
  }
}

function tone(
  c: AudioContext,
  type: OscillatorType,
  fromHz: number,
  toHz: number,
  at: number,
  duration: number,
  peak: number,
): void {
  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(Math.max(20, fromHz), at);
  if (toHz !== fromHz) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, toHz), at + duration);
  }
  gain.gain.setValueAtTime(0.0001, at);
  gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), at + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + duration);
  osc.connect(gain).connect(c.destination);
  osc.start(at);
  osc.stop(at + duration + 0.03);
}

function noise(
  c: AudioContext,
  at: number,
  duration: number,
  peak: number,
  filterType: BiquadFilterType,
  frequency: number,
): void {
  if (!noiseBuffer) return;
  const source = c.createBufferSource();
  source.buffer = noiseBuffer;
  const filter = c.createBiquadFilter();
  filter.type = filterType;
  filter.frequency.setValueAtTime(frequency, at);
  const gain = c.createGain();
  gain.gain.setValueAtTime(Math.max(0.0002, peak), at);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + duration);
  source.connect(filter).connect(gain).connect(c.destination);
  source.start(at);
  source.stop(at + duration + 0.02);
}

/** Soft paper flick when a new card is dealt. */
export function playDeal(): void {
  safe(() => {
    const c = audioContext();
    if (!c) return;
    const now = c.currentTime;
    noise(c, now, 0.085, 0.05, 'bandpass', 2100);
    tone(c, 'triangle', 540, 330, now, 0.07, 0.028);
  });
}

/** Tiny click when a cut-out tile snaps into a slot. */
export function playPlace(): void {
  safe(() => {
    const c = audioContext();
    if (!c) return;
    const now = c.currentTime;
    tone(c, 'square', 640, 540, now, 0.03, 0.02);
    noise(c, now, 0.03, 0.028, 'highpass', 2600);
  });
}

/** Crisp ink-stamp thock plus a light chime. The chime rises a semitone per streak step. */
export function playCorrect(combo = 1): void {
  safe(() => {
    const c = audioContext();
    if (!c) return;
    const now = c.currentTime;
    tone(c, 'sine', 175, 78, now, 0.095, 0.15);
    noise(c, now, 0.055, 0.075, 'lowpass', 720);
    const semitones = Math.min(Math.max(combo - 1, 0), 7);
    const root = 523.25 * Math.pow(2, semitones / 12);
    tone(c, 'sine', root, root, now + 0.055, 0.24, 0.052);
    tone(c, 'sine', root * 1.25, root * 1.25, now + 0.1, 0.26, 0.034);
    tone(c, 'sine', root * 1.5, root * 1.5, now + 0.135, 0.28, 0.03);
  });
}

/** Soft dull thud for a miss or timeout. Never a harsh buzzer. */
export function playMiss(): void {
  safe(() => {
    const c = audioContext();
    if (!c) return;
    const now = c.currentTime;
    tone(c, 'sine', 132, 52, now, 0.2, 0.2);
    noise(c, now, 0.085, 0.07, 'lowpass', 320);
  });
}

/** Low thump when the Victory Lap intro card lands. */
export function playLap(): void {
  safe(() => {
    const c = audioContext();
    if (!c) return;
    const now = c.currentTime;
    tone(c, 'sine', 115, 58, now, 0.17, 0.17);
    noise(c, now, 0.06, 0.06, 'lowpass', 600);
    tone(c, 'triangle', 392, 392, now + 0.1, 0.22, 0.045);
    tone(c, 'triangle', 523.25, 523.25, now + 0.19, 0.28, 0.045);
  });
}

/** Gold wax-seal press: stamp thump plus a short completion chord. */
export function playVictory(): void {
  safe(() => {
    const c = audioContext();
    if (!c) return;
    const now = c.currentTime;
    tone(c, 'sine', 98, 46, now, 0.25, 0.22);
    noise(c, now, 0.09, 0.085, 'lowpass', 440);
    const chord = [523.25, 659.25, 783.99, 1046.5];
    chord.forEach((freq, index) => {
      const at = now + 0.11 + index * 0.065;
      tone(c, 'triangle', freq, freq, at, 0.55, 0.04);
      tone(c, 'sine', freq * 2, freq * 2, at, 0.36, 0.012);
    });
  });
}
