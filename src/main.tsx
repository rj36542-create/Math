import '@fontsource/anton/400.css';
import '@fontsource/bebas-neue/400.css';
import '@fontsource/nunito/400.css';
import '@fontsource/nunito/600.css';
import '@fontsource/nunito/700.css';
import '@fontsource/nunito/800.css';
import 'katex/dist/katex.min.css';
import './styles/app.css';
import './styles/android-polish.css';

import { createRoot } from 'react-dom/client';
import App from './App';
import { unlockAudio } from './audio/sfx';
import { isTauriRuntime } from './engine';
import { applyPaletteVars } from './theme/palette';

applyPaletteVars();

// Unlock Web Audio on the first real tap or key press (no prompt, no warning).
window.addEventListener('pointerdown', unlockAudio, { once: true, passive: true });
window.addEventListener('keydown', unlockAudio, { once: true });

// Offline PWA shell for the browser build. The Tauri desktop app does not register it.
if (import.meta.env.PROD && !isTauriRuntime() && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch(() => {
      /* Offline caching is an enhancement; the app still runs when registration is blocked. */
    });
  });
}

const container = document.getElementById('root');
if (!container) {
  throw new Error('Root container #root is missing from index.html');
}

createRoot(container).render(<App />);
