// Helpers for the admin theme editor: ready-made looks, a palette built from
// one color, readability (contrast) checks, and which parts of the page each
// setting changes (for "where is this?" highlighting).

import { contrast, hexToHsl, hsl, mix, readableOn } from '@/lib/colorMath';
import { PART_DEFS } from '@/lib/themeParts';
import { ResolvedTokens, ThemeTokens, TokenKey } from '@/lib/themes';

export { readableOn };

// ── Ready-made looks ─────────────────────────────────────────────────────────

export interface ThemePreset {
  name: string;
  tokens: ThemeTokens;
}

function preset(name: string, c: {
  bg: string; bg2?: string; card: string; text: string; dim: string; button: string; buttonText?: string;
  accent2: string; border: string; borderOpacity: number;
}): ThemePreset {
  return {
    name,
    tokens: {
      background: c.bg, background2: c.bg2 ?? '', surface: c.card, header: c.bg, text: c.text, textDim: c.dim,
      accent: c.button, accentText: c.buttonText ?? readableOn(c.button), highlight: c.accent2,
      border: c.border, borderOpacity: c.borderOpacity,
      blob1: c.accent2, blob2: c.button, blob3: c.bg2 || c.card, blob4: c.accent2,
    },
  };
}

export const THEME_PRESETS: ThemePreset[] = [
  preset('Sunset', { bg: '#2B1B2F', bg2: '#5C2A3A', card: '#3D2640', text: '#FFF1E6', dim: '#E0B9A8', button: '#FF8A5B', accent2: '#FFC15E', border: '#FFB38A', borderOpacity: 25 }),
  preset('Ocean', { bg: '#06283D', bg2: '#0B4F6C', card: '#0E3A52', text: '#E8F6FF', dim: '#9CC9E0', button: '#3AE0C9', accent2: '#7FD1FF', border: '#7FD1FF', borderOpacity: 25 }),
  preset('Forest', { bg: '#14261C', card: '#1E3528', text: '#EEF5E9', dim: '#A9C2A6', button: '#9BD46A', accent2: '#E3C567', border: '#9BD46A', borderOpacity: 22 }),
  preset('Neon', { bg: '#0A0A12', bg2: '#1A0B2E', card: '#14142B', text: '#F5F5FF', dim: '#A0A0C8', button: '#39FF14', accent2: '#FF2BD6', border: '#39FF14', borderOpacity: 35 }),
  preset('Midnight', { bg: '#111111', card: '#1C1C1C', text: '#F2F2F2', dim: '#9A9A9A', button: '#FFFFFF', accent2: '#CCCCCC', border: '#FFFFFF', borderOpacity: 14 }),
  preset('Candy', { bg: '#FFF0F6', bg2: '#F3E8FF', card: '#FFFFFF', text: '#3A1F3D', dim: '#8C6B8F', button: '#FF5FA2', accent2: '#8B5CF6', border: '#F4C2DA', borderOpacity: 100 }),
  preset('Paper', { bg: '#FAFAF7', card: '#FFFFFF', text: '#111111', dim: '#6B6B6B', button: '#111111', accent2: '#2563EB', border: '#E5E5E0', borderOpacity: 100 }),
  preset('Lemonade', { bg: '#FFFBEA', card: '#FFF3C4', text: '#2D2A1F', dim: '#7A6F4E', button: '#F5C842', accent2: '#7B5EA7', border: '#E8D9A0', borderOpacity: 100 }),
];

/** A full set of colors built from one color, as a light or dark theme. */
export function paletteFromColor(color: string, mode: 'light' | 'dark'): ThemeTokens {
  const [h, s] = hexToHsl(color);
  const sat = Math.max(s, 25);
  if (mode === 'dark') {
    const bg = hsl(h, Math.min(sat, 40), 8);
    const bg2 = hsl(h, Math.min(sat, 45), 15);
    const button = hsl(h, Math.max(sat, 55), 62);
    const accent2 = hsl(h + 35, Math.max(sat, 50), 74);
    return {
      background: bg, background2: bg2, surface: hsl(h, Math.min(sat, 30), 14), header: bg,
      text: hsl(h, 20, 95), textDim: hsl(h, 14, 70), accent: button, accentText: readableOn(button),
      highlight: accent2, border: hsl(h, 30, 82), borderOpacity: 18,
      blob1: accent2, blob2: button, blob3: bg2, blob4: accent2,
    };
  }
  const bg = hsl(h, Math.min(sat, 55), 96);
  const bg2 = hsl(h, Math.min(sat, 45), 90);
  const button = hsl(h, Math.max(sat, 55), 52);
  const accent2 = hsl(h + 35, Math.max(sat, 45), 42);
  return {
    background: bg, background2: bg2, surface: mix(bg, '#FFFFFF', 0.7), header: bg,
    text: hsl(h, 30, 12), textDim: hsl(h, 12, 40), accent: button, accentText: readableOn(button),
    highlight: accent2, border: hsl(h, 25, 82), borderOpacity: 100,
    blob1: accent2, blob2: button, blob3: bg2, blob4: accent2,
  };
}

// ── Readability ──────────────────────────────────────────────────────────────

export interface ReadabilityIssue {
  message: string;
  /** The settings involved; only worth warning about once one of them is changed. */
  keys: TokenKey[];
  /** Settings that fix it. */
  fix: ThemeTokens;
}

/** Color pairs that are hard to read, with a suggested fix for each. */
export function readabilityIssues(t: ResolvedTokens): ReadabilityIssue[] {
  const issues: ReadabilityIssue[] = [];
  // With see-through cards the page background shows through, so text sits on that.
  const behindText = t.surfaceOpacity >= 60 ? t.surface : t.background;
  if (contrast(t.text, t.background) < 4.5 || contrast(t.text, behindText) < 4.5) {
    issues.push({ message: 'Text is hard to read on the background.', keys: ['text', 'background', 'surface', 'surfaceOpacity'], fix: { text: readableOn(t.background) } });
  }
  if (contrast(t.textDim, t.background) < 2.5) {
    issues.push({ message: 'Faded text almost disappears.', keys: ['textDim', 'background'], fix: { textDim: mix(readableOn(t.background), t.background, 0.4) } });
  }
  if (contrast(t.accentText, t.accent) < 3.5) {
    issues.push({ message: 'Button text is hard to read on the buttons.', keys: ['accent', 'accentText'], fix: { accentText: readableOn(t.accent) } });
  }
  return issues;
}

// ── "Where is this?" ─────────────────────────────────────────────────────────

const CARDS = '.card-hex, .review-card, .waitlist-item';
const BUTTONS = '.btn-yellow, .btn-ghost';

/** Page elements each setting changes. "@page" means the whole page. */
export const TOKEN_TARGETS: Partial<Record<TokenKey, string>> = {
  background: '@page', background2: '@page', grain: '@page', blobs: '@page', blobOpacity: '@page', blobSpeed: '@page',
  blob1: '@page', blob2: '@page', blob3: '@page', blob4: '@page',
  surface: `${CARDS}, .pi3d-popup`, surfaceOpacity: CARDS, blur: `${CARDS}, header`, radius: CARDS, borderWidth: CARDS,
  header: 'header, footer', headerOpacity: 'header, footer',
  text: 'h1, h2, h3, .text-hex-dark, .review-card p',
  textDim: '.text-hex-muted, .text-hex-mid',
  accent: '.btn-yellow', accentText: '.btn-yellow', buttonRadius: `${BUTTONS}, .price-badge, header nav`,
  highlight: '.bg-hex-purple, .text-hex-purple, .price-badge',
  border: `${CARDS}, header nav, .border-hex-border`, borderOpacity: `${CARDS}, header nav, .border-hex-border`,
  fontHeading: 'h1, h2, h3', fontBody: 'main p, main li', fontMono: '.h-mono, header nav a',
  textSize: 'main',
};

/** CSS that outlines the targets of the setting named in body[data-pi3d-hint]. */
export function hintCss(): string {
  const rules: string[] = [];
  for (const [key, sel] of Object.entries(TOKEN_TARGETS)) {
    if (!sel) continue;
    const scope = `body[data-pi3d-hint="${key}"]`;
    if (sel === '@page') {
      rules.push(`${scope} .grain-overlay { box-shadow: inset 0 0 0 6px #FF2BD6; }`);
    } else {
      const list = sel.split(',').map((s) => `${scope} .grain-overlay ${s.trim()}`).join(', ');
      rules.push(`${list} { outline: 3px dashed #FF2BD6 !important; outline-offset: 3px; animation: pi3d-hint-pulse 1s ease-in-out infinite; }`);
    }
  }
  // Parts: body[data-pi3d-hint-part="hero.title1"] outlines that part
  for (const { id } of PART_DEFS) {
    rules.push(`body[data-pi3d-hint-part="${id}"] .grain-overlay [data-part="${id}"] { outline: 3px dashed #FF2BD6 !important; outline-offset: 4px; animation: pi3d-hint-pulse 1s ease-in-out infinite; }`);
  }
  rules.push('@keyframes pi3d-hint-pulse { 50% { outline-color: rgba(255, 43, 214, 0.35); } }');
  return rules.join('\n');
}
