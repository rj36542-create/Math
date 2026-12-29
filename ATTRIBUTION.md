# Attribution and Licences

Math Mastery bundles the following third-party assets for offline use. All are permissively licensed.

## Fonts (bundled through `@fontsource/*`, imported in `src/main.tsx`)

| Font | Package | Licence |
|---|---|---|
| Anton | `@fontsource/anton` 6.0.1 | SIL Open Font License 1.1 (OFL-1.1) |
| Bebas Neue | `@fontsource/bebas-neue` 6.0.0 | SIL Open Font License 1.1 (OFL-1.1) |
| Nunito | `@fontsource/nunito` 6.0.1 | SIL Open Font License 1.1 (OFL-1.1) |

## Math rendering

| Asset | Package | Licence |
|---|---|---|
| KaTeX CSS, JavaScript, and bundled Computer Modern / AMS fonts | `katex` 0.16.47 | MIT |

## Runtime libraries

| Library | Version | Licence |
|---|---|---|
| FSRS-7 scheduler (`fsrs`) | 7.0.0 | MIT |
| SQLite via `rusqlite` (bundled SQLite, public domain) | 0.44.0 | MIT |
| `serde` / `serde_json` | 1.x | MIT or Apache-2.0 |
| Tauri (`tauri`, `tauri-build`) | 2.x | Apache-2.0 or MIT |
| React / React DOM | 18.3.1 | MIT |
| Vite, Vitest, Playwright, TypeScript, tsx | dev tooling | MIT / Apache-2.0 |

Exact versions and integrity hashes are pinned in `package-lock.json` and `src-tauri/Cargo.lock`.

## Original work

- All card content, diagrams (`src/components/Diagrams.tsx`), icons (`src/components/Icons.tsx`, `public/favicon.svg`, `src-tauri/icons/*`), paper grain (`src/components/PaperGrain.tsx`), and UI styling were created for this project and use only the locked 9-color palette.
- The app icon is a generated flat-colour rendering of the same paper-card motif, written to PNG/ICO by a one-off build step; no third-party icon artwork is included.
