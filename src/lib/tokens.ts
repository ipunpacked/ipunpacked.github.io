// Colour tokens as data, so the /styleguide/ page can list them and check their contrast.
// The real values the site uses live in src/styles/tokens.css. Keep the two in step.

export interface ColourToken {
  name: string;   // CSS variable name without the "--"
  light: string;
  dark: string;
  use: string;    // what it's for, in plain words
}

export const baseColours: ColourToken[] = [
  { name: 'paper', light: '#FAFAFF', dark: '#12122B', use: 'Page background' },
  { name: 'surface', light: '#FFFFFF', dark: '#1E1E42', use: 'Cards, filter bar' },
  { name: 'ink', light: '#1B1740', dark: '#F3F2FF', use: 'Main text' },
  { name: 'muted', light: '#5B5780', dark: '#B4B2D6', use: 'Meta text' },
  { name: 'rule', light: '#DDDAF0', dark: '#34345F', use: 'Borders, dividers' },
  { name: 'accent', light: '#4F35D2', dark: '#7DD3FC', use: 'Links, buttons, active filters' },
  { name: 'alert', light: '#B5371A', dark: '#FF9E7D', use: 'Stale-data warning, "new" dot' },
];

export const rightColours: ColourToken[] = [
  { name: 'patent', light: '#1D4ED8', dark: '#8AB4FF', use: 'Patent' },
  { name: 'trademark', light: '#7C3AED', dark: '#C4A7FF', use: 'Trade mark' },
  { name: 'copyright', light: '#047857', dark: '#5EE0A8', use: 'Copyright' },
  { name: 'design', light: '#BE185D', dark: '#FF94C6', use: 'Design' },
  { name: 'gi', light: '#B45309', dark: '#FFB77A', use: 'Geographical indication' },
  { name: 'plant', light: '#0F766E', dark: '#5FDDD0', use: 'Plant varieties' },
  { name: 'other', light: '#5B5780', dark: '#B4B2D6', use: 'Confidential information, domain names, other' },
];

// ---- Contrast checking (WCAG 2 formula) ----

function hexToRgb(hex: string): [number, number, number] {
  const n = parseInt(hex.replace('#', ''), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function luminance([r, g, b]: [number, number, number]): number {
  const lin = (c: number) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

/** Contrast ratio between two colours, e.g. 4.5 means 4.5:1. */
export function contrast(a: string, b: string): number {
  const la = luminance(hexToRgb(a));
  const lb = luminance(hexToRgb(b));
  const [hi, lo] = la > lb ? [la, lb] : [lb, la];
  return (hi + 0.05) / (lo + 0.05);
}

/** Mixes `pct`% of colour `a` into colour `b` (same as CSS color-mix in srgb). Used for badge backgrounds. */
export function mix(a: string, b: string, pct: number): string {
  const ca = hexToRgb(a);
  const cb = hexToRgb(b);
  const out = ca.map((v, i) => Math.round(v * (pct / 100) + cb[i] * (1 - pct / 100)));
  return '#' + out.map((v) => v.toString(16).padStart(2, '0')).join('').toUpperCase();
}

/** "Pass" if normal text meets WCAG AA (4.5:1), "Large only" if just 3:1, else "Fail". */
export function aaRating(ratio: number): 'Pass' | 'Large only' | 'Fail' {
  if (ratio >= 4.5) return 'Pass';
  if (ratio >= 3) return 'Large only';
  return 'Fail';
}
