---
name: paper-cutout-2d-ui
description: Enforces the locked 9-color 2D Painted Paper Cut-Out look for Math Mastery — Night Teal desk, Warm Paper taped cards, Deep Ink outlines, hard offset shadows, Anton/Bebas Neue stamps, springy slams, and custom paper-cutout SVGs.
---

# Paper Cut-Out 2D UI (Math Mastery)

Use this skill before changing any component, stylesheet, icon, or diagram in `src/`.
It turns the visual brief in `2D Paper Cut-Out Design & Engineering Rules.md` into concrete rules.

## Locked 9-color palette (single source: `src/theme/palette.ts`)

| Token | Hex | Use |
|---|---|---|
| Night Teal | `#1F5F63` | Desk and session backdrop (primary dark BG). |
| Light Aqua | `#7EC6BD` | Correct glow, Part 0 accent, progress fills, correct stamp. |
| Moon Cream | `#F4E7B0` | Highlights, soft panels, masking tape. |
| Roof Rust | `#A8442C` | Part 1 accent and folder tab. |
| Burnt Orange | `#E8792B` | Primary action buttons, Part 2 accent. |
| Badge Red | `#CF432F` | MISS stamp, alerts, Part 3-step badges, red playing-card suits. |
| Gold | `#F2B63C` | Mastery stars/badges, Part 3 accent, answer highlight. |
| Deep Ink | `#1C1C18` | Outlines, text on paper, dark pills. |
| Warm Paper | `#F1EBDD` | Taped index cards and cut-out sticker edges. |

Hard rules:

- **No raw hex values outside `src/theme/palette.ts`.** `src/styles/app.css` uses only `var(--...)`, `color-mix()`, `transparent`, and `currentColor`. `index.html` / `public/favicon.svg` / `src-tauri/icons/*` may carry the same nine hex values only where CSS variables cannot reach.
- **No gradients, glows, glassmorphism, neon, purple/blue SaaS kits, or stock clipart.** Paper grain is one static SVG overlay at opacity `0.04–0.06` (`PaperGrain.tsx`).
- **Sticker silhouette:** cards, badges, tiles, and SVG diagrams get a crisp `3px` (or more) Deep Ink outline, a hard offset shadow (`4px 4px 0` ink, `6px 6px 0` for lifted cards), and a subtle warm-paper rim (`box-shadow: 0 0 0 4px color-mix(in srgb, var(--warm-paper) 24%, transparent), 6px 7px 0 var(--deep-ink)`) when layered on the teal desk.
- **Masking tape:** angled translucent Moon Cream strips with dashed ink ends sit on `.duel-poster`, `.game-card`, `.lap-intro`, `.receipt` (`.tape--tl/tr/br`) and every `.folder` (`::before`, alternating corners).
- **Typography:** `Anton` for headlines, stamps, counters, and buttons; `Bebas Neue` reserved as the stamp fallback; `Nunito` 600–800 for body. Fonts are bundled offline through `@fontsource/*` and imported once in `src/main.tsx`.
- **Math:** always KaTeX via `<Tex latex={...} />` (`src/components/Math.tsx`). Never show raw `$...$` or `\frac`. Math is Deep Ink on Warm Paper, never light-on-light.
- **Spring motion:** transforms and stamps use `cubic-bezier(0.34, 1.56, 0.64, 1)` (`--spring`). Slam keyframes (`stamp-slam`, `tile-snap`, `card-in`) overshoot; honour `prefers-reduced-motion`.
- **Tap targets and layout:** every button/input is at least `44×44px`; zero horizontal overflow at `1280×720` and `390×844`; no overlapping controls. Long formulas scroll inside their own frame (`.feedback-answer-math`, `.ref-latex`).
- **Custom diagrams only:** `src/components/Diagrams.tsx` draws transversals (X/Z/F/C), 2-polygon Venn highlights, regular polygons, cube/cuboid/cylinder/cone/sphere/hemisphere, right triangles, dice, playing cards, coordinate quadrants, and angles from SVG primitives in the same 9 colors.

## Checklist before calling a UI change done

1. Grep `src/styles` and `src/components` for hex colors: must be none (or only `palette.ts` imports).
2. Run `npm run build`, then `npm run qa:visual` (needs Playwright Chromium; see `QA_REPORT.md` for the VM note).
3. Open every PNG in `qa_screenshots/` and look for clipped formulas, overlapping buttons, low contrast, or generic-looking blocks.
4. Re-check 390px wide layout; rotated cards and tapes must not cause horizontal scrolling.

## Anti-patterns that must be rejected

- Tailwind-style identical rounded cards with soft `rgba(0,0,0,.1)` shadows.
- Emoji icons or emoji bullets anywhere in the UI (icons live in `src/components/Icons.tsx`).
- Adding a login screen, settings menu, leaderboard, chat box, or decorative hero section — the desk opens straight into the duel and folders.
