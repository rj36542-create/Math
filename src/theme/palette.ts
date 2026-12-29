/**
 * Locked 9-color Painted Paper Cut-Out palette.
 * This is the single source of truth for every color in the app (CSS, SVG, inline).
 * Components must import from here; raw hex literals are banned outside this file.
 */
export const palette = {
  nightTeal: '#1F5F63',
  lightAqua: '#7EC6BD',
  moonCream: '#F4E7B0',
  roofRust: '#A8442C',
  burntOrange: '#E8792B',
  badgeRed: '#CF432F',
  gold: '#F2B63C',
  deepInk: '#1C1C18',
  warmPaper: '#F1EBDD',
} as const;

export type PaletteColor = keyof typeof palette;

/** CSS custom properties derived from the palette. Injected once at boot. */
export const paletteCssVars: Record<string, string> = {
  '--night-teal': palette.nightTeal,
  '--light-aqua': palette.lightAqua,
  '--moon-cream': palette.moonCream,
  '--roof-rust': palette.roofRust,
  '--burnt-orange': palette.burntOrange,
  '--badge-red': palette.badgeRed,
  '--gold': palette.gold,
  '--deep-ink': palette.deepInk,
  '--warm-paper': palette.warmPaper,
};

/** Accent color per Part folder. */
export const partAccents: Record<0 | 1 | 2 | 3, PaletteColor> = {
  0: 'lightAqua',
  1: 'roofRust',
  2: 'burntOrange',
  3: 'gold',
};

/** Apply the palette CSS variables to the document root. */
export function applyPaletteVars(root: HTMLElement = document.documentElement): void {
  for (const [name, value] of Object.entries(paletteCssVars)) {
    root.style.setProperty(name, value);
  }
}
