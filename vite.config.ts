import fs from 'node:fs';
import path from 'node:path';
import { defineConfig, type Plugin } from 'vitest/config';
import react from '@vitejs/plugin-react';

/**
 * Injects the list of built files (JS, CSS, KaTeX, fonts, icons, manifest) into
 * dist/sw.js so the service worker precaches the whole app for offline play.
 */
function offlineServiceWorker(): Plugin {
  let outDir = 'dist';
  return {
    name: 'math-mastery-offline-sw',
    apply: 'build',
    configResolved(config) {
      outDir = path.resolve(config.root, config.build.outDir);
    },
    closeBundle() {
      const swPath = path.join(outDir, 'sw.js');
      if (!fs.existsSync(swPath)) return;
      const files: string[] = [];
      const walk = (dir: string, prefix = '') => {
        for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
          const rel = prefix ? `${prefix}/${entry.name}` : entry.name;
          if (entry.isDirectory()) walk(path.join(dir, entry.name), rel);
          else if (entry.name !== 'sw.js') files.push(`./${rel}`);
        }
      };
      walk(outDir);
      files.sort();
      const assets = Array.from(new Set(['./', ...files]));
      let hash = 5381;
      for (const asset of assets) {
        for (let i = 0; i < asset.length; i += 1) hash = ((hash * 33) ^ asset.charCodeAt(i)) >>> 0;
      }
      const manifest = { version: hash.toString(36), assets };
      const marker = "/*__PRECACHE__*/{ version: 'dev', assets: ['./'] }";
      const template = fs.readFileSync(swPath, 'utf8');
      if (!template.includes(marker)) {
        throw new Error('dist/sw.js is missing the precache marker; cannot build the offline service worker list.');
      }
      fs.writeFileSync(swPath, template.replace(marker, JSON.stringify(manifest)));
    },
  };
}

// GitHub Pages serves from /Math/ (set BASE_PATH=/Math/ in the Pages workflow).
// Tauri desktop builds and local previews use relative './' paths.
export default defineConfig({
  base: process.env.BASE_PATH ?? './',
  plugins: [react(), offlineServiceWorker()],
  clearScreen: false,
  server: {
    port: 1420,
    strictPort: true,
    host: '0.0.0.0',
  },
  preview: {
    port: 4173,
    strictPort: true,
    host: '0.0.0.0',
  },
  build: {
    target: 'es2022',
    outDir: 'dist',
    emptyOutDir: true,
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
});
