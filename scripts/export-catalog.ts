/**
 * Exports the card catalog metadata (id, part, game, topic) from the TypeScript
 * curriculum into `src-tauri/src/catalog.json` for the Rust FSRS session builder.
 *
 * Run: npm run export:catalog
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildCatalogJson } from '../src/curriculum/index';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '..');
const target = resolve(root, 'src-tauri/src/catalog.json');

const json = buildCatalogJson();
mkdirSync(dirname(target), { recursive: true });
const existing = (() => {
  try {
    return readFileSync(target, 'utf8');
  } catch {
    return '';
  }
})();
if (existing !== json) {
  writeFileSync(target, json, 'utf8');
  console.log(`Wrote ${target} (${JSON.parse(json).length} cards)`);
} else {
  console.log(`Catalog is up to date (${JSON.parse(json).length} cards)`);
}
