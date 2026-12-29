import '@fontsource/anton/400.css';
import '@fontsource/bebas-neue/400.css';
import '@fontsource/nunito/400.css';
import '@fontsource/nunito/600.css';
import '@fontsource/nunito/700.css';
import '@fontsource/nunito/800.css';
import 'katex/dist/katex.min.css';
import './styles/app.css';

import { createRoot } from 'react-dom/client';
import App from './App';
import { applyPaletteVars } from './theme/palette';

applyPaletteVars();

const container = document.getElementById('root');
if (!container) {
  throw new Error('Root container #root is missing from index.html');
}

createRoot(container).render(<App />);
