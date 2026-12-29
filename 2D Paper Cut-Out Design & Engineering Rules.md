# 02 — 2D PAINTED PAPER CUT-OUT RULES & ANTI-SLOP GUARDRAILS

## 1. Visual Identity: Painted Paper Cut-Out (Zero AI-Slop UI)
This app MUST look like a tactile, hand-crafted **2D Painted Paper Cut-Out** game (matching the aesthetic of our *Ant Wars* animated documentary)—**NOT** a generic SaaS dashboard, **NOT** dark-mode neon gradients, and **NOT** purple/blue Tailwind AI slop.

### Locked 9-Color Palette (`src/theme/palette.ts`)
Import all colors from this single constant file. **Zero random colors or unapproved gradients:**
- **Night Teal (Primary Desk / Dark BG):** `#1F5F63`
- **Light Aqua (Secondary Accent / Correct Glow):** `#7EC6BD`
- **Moon Cream (Highlights / Soft Glow):** `#F4E7B0`
- **Roof Rust (Warm Earth / Part 1 Accent):** `#A8442C`
- **Burnt Orange (Action / Streak / Part 2 Accent):** `#E8792B`
- **Badge Red (MISS Stamp / Alerts / Step Circles):** `#CF432F`
- **Gold (Mastery Stars / Badges / Part 3 Accent):** `#F2B63C`
- **Deep Ink (Outlines / Text / Dark UI Pills):** `#1C1C18`
- **Warm Paper (Taped Index Cards / Cut-Out Sticker Edge):** `#F1EBDD`

### Tactile Paper Cut-Out Craft
- **Sticker Silhouette:** Every foreground card, badge, tile, and SVG diagram must have a crisp `#1C1C18` ink outline, a subtle `#F1EBDD` cut-out paper edge where layered on dark backgrounds, and a hard offset paper drop shadow (`4px 4px 0 #1C1C18`).
- **Masking Tape Corners:** Major formula cards and topic folders use angled translucent cream masking-tape strips on corners.
- **Subtle Non-Flickering Paper Grain:** Apply one lightweight static SVG noise/paper-grain overlay (`opacity: 0.04–0.06`) over the Night Teal desk and Warm Paper cards.
- **Typography:**
  - Headlines, Stamps (`CORRECT!`, `MISS`, `FIXED!`), and Topic Badges: **`Anton`** or **`Bebas Neue`** (all-caps, bold, high contrast).
  - Math Formulas: **KaTeX** in crisp Deep Ink (`#1C1C18`) on Warm Paper (`#F1EBDD`)—never light text on light paper.
- **Snappy Spring Physics:** Card flips, tile snaps, and red `MISS` stamp slams must use springy overshoot easing (`cubic-bezier(0.34, 1.56, 0.64, 1)`), never sluggish linear fades.

---

## 2. Anti-Slop & Minimalism Bans (Automatic FAIL If Violated)
- **NO Feature Bloat:** No user login walls, no cloud accounts, no social leaderboards, no AI chatboxes, no 50-item settings menus. Open the app -> click a folder or **Daily Paper Duel** -> play immediately.
- **NO Generic Clipart or Emojis as Hero Art:** Use clean, custom 2D paper-cutout SVGs (triangles, parallel lines with transversal, Venn circles, 3D cubes/cylinders/cones, dice, playing cards) styled in the locked 9-color palette.
- **NO Clipped or Raw LaTeX:** Every math formula must render cleanly through KaTeX. Raw `$...$` or `\\frac` strings visible to the user is an automatic FAIL.
- **NO Unusable Mobile/Desktop Layouts:** Zero horizontal scrollbars, zero overlapping buttons, and every interactive tile must be at least `44×44px` tap-friendly.

---

## 3. Rust & TypeScript Code Discipline
- **Rust (`src-tauri/`):**
  - Zero `.unwrap()` or `.expect()` in production command handlers—return typed `Result<T, String>` errors cleanly.
  - Zero compiler warnings (`cargo clippy -- -D warnings` must pass).
  - Deterministic, unit-tested FSRS-7 scheduling and SQLite migrations.
- **TypeScript (`src/`):**
  - Strict mode (`strict: true`), zero `any` types, zero `TODO` or `PLACEHOLDER` stubs.
  - Every mathematical fact in `04_MATH_CURRICULUM_SPEC.md` must be verified by automated unit tests so the app never teaches a wrong answer.