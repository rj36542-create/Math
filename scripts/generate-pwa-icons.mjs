// Generates the 2D Paper Cut-Out PWA icons with Playwright's Chromium.
// Usage: node scripts/generate-pwa-icons.mjs
import { chromium } from 'playwright';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';

const OUT = path.resolve('public/icons');

/** Paper card with a multiplication cross, a gold star and a masking-tape strip. */
function motif(cx, cy, scale) {
  return `
    <g transform="translate(${cx} ${cy}) scale(${scale})">
      <rect x="-132" y="-124" width="264" height="248" rx="26" transform="rotate(-5)"
            fill="#F1EBDD" stroke="#1C1C18" stroke-width="16"/>
      <rect x="-70" y="-150" width="140" height="44" rx="4" transform="rotate(-5)"
            fill="#F4E7B0" fill-opacity="0.86" stroke="#1C1C18" stroke-width="6" stroke-dasharray="14 8"/>
      <path d="M-62 -30 L62 72 M62 -30 L-62 72" stroke="#1C1C18" stroke-width="28" stroke-linecap="round"/>
      <path d="M-116 100 C -60 62, -20 82, 34 70" stroke="#A8442C" stroke-width="12" stroke-linecap="round" fill="none" opacity="0.85"/>
      <circle cx="118" cy="-104" r="44" fill="#F2B63C" stroke="#1C1C18" stroke-width="12"/>
      <path d="M118 -128 L126 -110 L146 -108 L131 -94 L135 -74 L118 -84 L101 -74 L105 -94 L90 -108 L110 -110 Z"
            fill="#1C1C18"/>
    </g>`;
}

const page = (size, scale, maskable) => `<!doctype html><html><body style="margin:0;background:#1F5F63">
<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 512 512">
  <rect width="512" height="512" ${maskable ? '' : 'rx="92"'} fill="#1F5F63"/>
  <circle cx="88" cy="430" r="150" fill="#7EC6BD" opacity="0.18"/>
  <circle cx="448" cy="84" r="120" fill="#F4E7B0" opacity="0.14"/>
  ${motif(256, 256, scale)}
</svg></body></html>`;

const targets = [
  { name: 'pwa-192.png', size: 192, scale: 0.84, maskable: false },
  { name: 'pwa-512.png', size: 512, scale: 0.84, maskable: false },
  { name: 'pwa-512-maskable.png', size: 512, scale: 0.66, maskable: true },
  { name: 'apple-touch-icon.png', size: 180, scale: 0.8, maskable: true },
];

await mkdir(OUT, { recursive: true });
const browser = await chromium.launch({ args: ['--disable-gpu', '--disable-dev-shm-usage'] });
try {
  for (const target of targets) {
    const pageObj = await browser.newPage({ viewport: { width: target.size, height: target.size }, deviceScaleFactor: 1 });
    await pageObj.setContent(page(target.size, target.scale, target.maskable));
    await pageObj.screenshot({ path: path.join(OUT, target.name), omitBackground: false });
    await pageObj.close();
    console.log(`wrote public/icons/${target.name} (${target.size}x${target.size})`);
  }
} finally {
  await browser.close();
}
