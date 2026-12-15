// Site themes ("design versions"): the built-in ones, admin-made ones, and the
// CSS that turns a theme's settings into styles.
//
// A theme is a base design (1.0, 1.1 or 1.2, each a hand-written block of CSS
// in src/styles/tailwind.css) plus a set of overridden settings (tokens). Only
// settings that differ from the base are stored, and only those generate CSS,
// so a theme with no overrides looks exactly like its base.

import { AppIcon, sanitizeAppIcon } from '@/lib/appIcon';
import {
  PartStyle,
  PieceId,
  PieceSettings,
  isFontName,
  partCss,
  pieceOverrides,
  sanitizeFontWeights,
  sanitizeParts,
  sanitizePiece,
  PIECE_IDS,
} from '@/lib/themeParts';
import { legible, mix, readableOn } from '@/lib/colorMath';
import { PanelColors, panelColors, panelCss } from '@/lib/themePanels';
import { sanitizeWords } from '@/lib/themeWords';

export type BaseVersion = '0.9' | '1.0' | '1.1' | '1.2';
export type EditableBase = '1.0' | '1.1' | '1.2';
export const EDITABLE_BASES: EditableBase[] = ['1.0', '1.1', '1.2'];

export interface ThemeTokens {
  // Colors (#rrggbb). background2 '' = no gradient.
  background?: string;
  background2?: string;
  surface?: string;
  header?: string;
  text?: string;
  textDim?: string;
  accent?: string;
  accentText?: string;
  highlight?: string;
  border?: string;
  blob1?: string;
  blob2?: string;
  blob3?: string;
  blob4?: string;
  // Fonts (names from FONT_OPTIONS) and text size (% of normal)
  fontHeading?: string;
  fontBody?: string;
  fontMono?: string;
  textSize?: number;
  // Opacity and effects
  surfaceOpacity?: number; // 0-100
  headerOpacity?: number; // 0-100
  borderOpacity?: number; // 0-100
  blur?: number; // px
  grain?: number; // 0-100
  blobs?: boolean;
  blobOpacity?: number; // % of normal brightness
  blobSpeed?: number; // % of normal speed
  // Shape (px)
  radius?: number;
  buttonRadius?: number;
  borderWidth?: number;
  // Per-element settings, mix-in decorations, and weights to load for Google Fonts
  parts?: Record<string, PartStyle>;
  pieces?: Partial<Record<PieceId, PieceSettings>>;
  fontWeights?: Record<string, string>;
  /** Changed site words, by id (see themeWords). */
  words?: Record<string, string>;
  /** Home screen icon (see appIcon). */
  appIcon?: AppIcon;
}

type NestedKey = 'parts' | 'pieces' | 'fontWeights' | 'words' | 'appIcon';
/** The simple (single-value) settings. */
export type TokenKey = Exclude<keyof ThemeTokens, NestedKey>;
export type ResolvedTokens = Required<Omit<ThemeTokens, NestedKey>>;

export interface ThemeRecord {
  version: string; // shown as "v1.3"; unique
  title: string; // shown as "1.3 rereredesign"
  base: BaseVersion;
  builtin?: boolean;
  hidden?: boolean;
  tokens: ThemeTokens;
}

export const BUILTIN_THEMES: ThemeRecord[] = [
  { version: '0.9', title: 'beta', base: '0.9', builtin: true, tokens: {} },
  { version: '1.0', title: 'original', base: '1.0', builtin: true, tokens: {} },
  { version: '1.1', title: 'redesign', base: '1.1', builtin: true, tokens: {} },
  { version: '1.2', title: 'reredesign', base: '1.2', builtin: true, tokens: {} },
];

export const DEFAULT_VERSION = '1.2';

const BLOB_DEFAULTS = { blob1: '#7B5EA7', blob2: '#5696BE', blob3: '#3C5A8C', blob4: '#7B5EA7' };

/** What each base design looks like, in token form (approximations of the
 * hand-written CSS). The editor starts from these; generated CSS only covers
 * tokens that differ from them. */
export const BASE_DEFAULTS: Record<EditableBase, ResolvedTokens> = {
  '1.0': {
    background: '#F5F0E8', background2: '', surface: '#EDE8DC', header: '#F5F0E8',
    text: '#1A1A1A', textDim: '#8A8078', accent: '#F5C842', accentText: '#1A1A1A',
    highlight: '#7B5EA7', border: '#D8D0C4', ...BLOB_DEFAULTS,
    fontHeading: 'Glacial Indifference', fontBody: 'Glacial Indifference', fontMono: 'Glacial Indifference',
    textSize: 100, surfaceOpacity: 100, headerOpacity: 85, borderOpacity: 100, blur: 16, grain: 25,
    blobs: false, blobOpacity: 100, blobSpeed: 100, radius: 32, buttonRadius: 999, borderWidth: 0,
  },
  '1.1': {
    background: '#0E0B14', background2: '', surface: '#15111E', header: '#0E0B14',
    text: '#EDE8F7', textDim: '#8F8A99', accent: '#D6F26B', accentText: '#0E0B14',
    highlight: '#A98BD6', border: '#EDE6FF', ...BLOB_DEFAULTS,
    fontHeading: 'Bricolage Grotesque', fontBody: 'Bricolage Grotesque', fontMono: 'JetBrains Mono',
    textSize: 100, surfaceOpacity: 100, headerOpacity: 78, borderOpacity: 10, blur: 0, grain: 25,
    blobs: false, blobOpacity: 100, blobSpeed: 100, radius: 12, buttonRadius: 8, borderWidth: 1,
  },
  '1.2': {
    background: '#0B1F2E', background2: '#10293C', surface: '#FFFFFF', header: '#0B1F2E',
    text: '#F4F8FB', textDim: '#C3CCD3', accent: '#FFFFFF', accentText: '#FFFFFF',
    highlight: '#C9B6E8', border: '#FFFFFF', ...BLOB_DEFAULTS,
    fontHeading: 'Bricolage Grotesque', fontBody: 'Bricolage Grotesque', fontMono: 'JetBrains Mono',
    textSize: 100, surfaceOpacity: 10, headerOpacity: 55, borderOpacity: 24, blur: 20, grain: 25,
    blobs: true, blobOpacity: 100, blobSpeed: 100, radius: 20, buttonRadius: 999, borderWidth: 1,
  },
};

export interface FontOption {
  name: string;
  stack: string;
  /** Google Fonts css2 "family=" value; absent for fonts the site already loads. */
  google?: string;
}

export const FONT_OPTIONS: FontOption[] = [
  // Already loaded by the site
  { name: 'Glacial Indifference', stack: "'Glacial Indifference', sans-serif" },
  { name: 'Clother', stack: "'Clother', sans-serif" },
  { name: 'Bricolage Grotesque', stack: "'Bricolage Grotesque', sans-serif" },
  { name: 'JetBrains Mono', stack: "'JetBrains Mono', monospace" },
  { name: 'Fraunces', stack: "'Fraunces', serif" },
  { name: 'DM Sans', stack: "'DM Sans', sans-serif" },
  { name: 'Outfit', stack: "'Outfit', sans-serif" },
  { name: 'Figtree', stack: "'Figtree', sans-serif" },
  // Built into most devices
  { name: 'Trebuchet MS', stack: "'Trebuchet MS', Verdana, sans-serif" },
  { name: 'Georgia', stack: 'Georgia, serif' },
  { name: 'Courier New', stack: "'Courier New', monospace" },
  // Loaded from Google Fonts when a theme uses them
  { name: 'Inter', stack: "'Inter', sans-serif", google: 'Inter:wght@400;500;600;700;800' },
  { name: 'Poppins', stack: "'Poppins', sans-serif", google: 'Poppins:wght@400;500;600;700;800' },
  { name: 'Montserrat', stack: "'Montserrat', sans-serif", google: 'Montserrat:wght@400;500;600;700;800' },
  { name: 'Space Grotesk', stack: "'Space Grotesk', sans-serif", google: 'Space+Grotesk:wght@400;500;600;700' },
  { name: 'Nunito', stack: "'Nunito', sans-serif", google: 'Nunito:wght@400;600;700;800' },
  { name: 'Rubik', stack: "'Rubik', sans-serif", google: 'Rubik:wght@400;500;600;700;800' },
  { name: 'Quicksand', stack: "'Quicksand', sans-serif", google: 'Quicksand:wght@400;500;600;700' },
  { name: 'Oswald', stack: "'Oswald', sans-serif", google: 'Oswald:wght@400;500;600;700' },
  { name: 'Bebas Neue', stack: "'Bebas Neue', sans-serif", google: 'Bebas+Neue' },
  { name: 'Orbitron', stack: "'Orbitron', sans-serif", google: 'Orbitron:wght@400;600;800' },
  { name: 'Comic Neue', stack: "'Comic Neue', cursive", google: 'Comic+Neue:wght@400;700' },
  { name: 'Playfair Display', stack: "'Playfair Display', serif", google: 'Playfair+Display:wght@400;600;700;800' },
  { name: 'Lora', stack: "'Lora', serif", google: 'Lora:wght@400;600;700' },
  { name: 'Merriweather', stack: "'Merriweather', serif", google: 'Merriweather:wght@400;700;900' },
  { name: 'Pacifico', stack: "'Pacifico', cursive", google: 'Pacifico' },
  { name: 'Lobster', stack: "'Lobster', cursive", google: 'Lobster' },
  { name: 'Press Start 2P', stack: "'Press Start 2P', monospace", google: 'Press+Start+2P' },
  { name: 'VT323', stack: "'VT323', monospace", google: 'VT323' },
  { name: 'Space Mono', stack: "'Space Mono', monospace", google: 'Space+Mono:wght@400;700' },
  { name: 'IBM Plex Mono', stack: "'IBM Plex Mono', monospace", google: 'IBM+Plex+Mono:wght@400;600' },
  { name: 'Fira Code', stack: "'Fira Code', monospace", google: 'Fira+Code:wght@400;600' },
];

const FONT_BY_NAME = new Map(FONT_OPTIONS.map((f) => [f.name, f]));

// ── Validation ───────────────────────────────────────────────────────────────

/** Any version with a dot in it, like 1.3, 2.0 or summer.2: up to
 * MAX_VERSION_LENGTH characters, no spaces at the ends. */
export const MAX_VERSION_LENGTH = 12;
export const VERSION_PATTERN = /^(?=.*\.)(?!\s)(?!.*\s$)[^\p{Cc}]{1,12}$/u;
export const MAX_TITLE_LENGTH = 30;

const COLOR_KEYS = [
  'background', 'background2', 'surface', 'header', 'text', 'textDim', 'accent', 'accentText',
  'highlight', 'border', 'blob1', 'blob2', 'blob3', 'blob4',
] as const;
const FONT_KEYS = ['fontHeading', 'fontBody', 'fontMono'] as const;

/** Numeric tokens and their allowed ranges (also used by the editor's sliders). */
export const NUMBER_RANGES: Record<
  'textSize' | 'surfaceOpacity' | 'headerOpacity' | 'borderOpacity' | 'blur' | 'grain' | 'blobOpacity' | 'blobSpeed' | 'radius' | 'buttonRadius' | 'borderWidth',
  { min: number; max: number; step: number; unit: string }
> = {
  textSize: { min: 75, max: 150, step: 5, unit: '%' },
  surfaceOpacity: { min: 0, max: 100, step: 1, unit: '%' },
  headerOpacity: { min: 0, max: 100, step: 1, unit: '%' },
  borderOpacity: { min: 0, max: 100, step: 1, unit: '%' },
  blur: { min: 0, max: 40, step: 1, unit: 'px' },
  grain: { min: 0, max: 100, step: 1, unit: '%' },
  blobOpacity: { min: 0, max: 250, step: 5, unit: '%' },
  blobSpeed: { min: 0, max: 400, step: 10, unit: '%' },
  radius: { min: 0, max: 48, step: 1, unit: 'px' },
  buttonRadius: { min: 0, max: 999, step: 1, unit: 'px' },
  borderWidth: { min: 0, max: 6, step: 1, unit: 'px' },
};

const isColor = (v: unknown): v is string => typeof v === 'string' && /^#[0-9a-fA-F]{6}$/.test(v);

/** Keeps only well-formed tokens. Theme data ends up inside a <style> tag, so
 * anything that isn't a known color, font or in-range number is dropped. */
export function sanitizeTokens(raw: unknown): ThemeTokens {
  const out: ThemeTokens = {};
  if (!raw || typeof raw !== 'object') return out;
  const r = raw as Record<string, unknown>;
  for (const k of COLOR_KEYS) {
    if (isColor(r[k])) out[k] = (r[k] as string).toUpperCase();
    else if (k === 'background2' && r[k] === '') out[k] = '';
  }
  for (const k of FONT_KEYS) {
    if (isFontName(r[k])) out[k] = r[k] as string;
  }
  for (const [k, range] of Object.entries(NUMBER_RANGES) as [keyof typeof NUMBER_RANGES, { min: number; max: number }][]) {
    const v = r[k];
    if (typeof v === 'number' && Number.isFinite(v)) out[k] = Math.min(range.max, Math.max(range.min, v));
  }
  if (typeof r.blobs === 'boolean') out.blobs = r.blobs;
  const parts = sanitizeParts(r.parts);
  if (parts) out.parts = parts;
  if (r.pieces && typeof r.pieces === 'object') {
    const pieces: Partial<Record<PieceId, PieceSettings>> = {};
    for (const id of PIECE_IDS) {
      const piece = sanitizePiece((r.pieces as Record<string, unknown>)[id]);
      if (piece) pieces[id] = piece;
    }
    if (Object.keys(pieces).length) out.pieces = pieces;
  }
  const weights = sanitizeFontWeights(r.fontWeights);
  if (weights) out.fontWeights = weights;
  const words = sanitizeWords(r.words);
  if (words) out.words = words;
  const appIcon = sanitizeAppIcon(r.appIcon);
  if (appIcon) out.appIcon = appIcon;
  return out;
}

/** Drops tokens that equal the base's default, so only real changes are stored. */
export function onlyOverrides(base: BaseVersion, tokens: ThemeTokens): ThemeTokens {
  if (base === '0.9') return {};
  const defaults = BASE_DEFAULTS[base];
  const out: ThemeTokens = {};
  (Object.keys(tokens) as (keyof ThemeTokens)[]).forEach((k) => {
    if (k === 'parts' || k === 'pieces' || k === 'fontWeights' || k === 'words' || k === 'appIcon') return;
    const v = tokens[k];
    if (v !== undefined && v !== defaults[k]) (out as Record<string, unknown>)[k] = v;
  });
  if (tokens.parts && Object.keys(tokens.parts).length) out.parts = tokens.parts;
  const pieces = pieceOverrides(base, tokens.pieces);
  if (pieces) out.pieces = pieces;
  if (tokens.fontWeights && Object.keys(tokens.fontWeights).length) out.fontWeights = tokens.fontWeights;
  const words = sanitizeWords(tokens.words, true);
  if (words) out.words = words;
  if (tokens.appIcon) out.appIcon = tokens.appIcon;
  return out;
}

export function resolveTokens(theme: ThemeRecord): ResolvedTokens | null {
  if (theme.base === '0.9') return null;
  const { parts: _parts, pieces: _pieces, fontWeights: _weights, words: _words, appIcon: _icon, ...simple } = theme.tokens;
  return { ...BASE_DEFAULTS[theme.base], ...simple };
}

export function compareVersions(a: string, b: string): number {
  // Number parts in number order (1.10 after 1.9); anything else by letters,
  // after the numbers
  const pa = a.split('.');
  const pb = b.split('.');
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const x = pa[i] ?? '0';
    const y = pb[i] ?? '0';
    const nx = /^\d+$/.test(x);
    const ny = /^\d+$/.test(y);
    const d = nx && ny ? Number(x) - Number(y) : nx ? -1 : ny ? 1 : x.localeCompare(y);
    if (d !== 0) return d;
  }
  return 0;
}

/** Combines the built-in themes with what's stored in the database: edits to
 * built-ins (title and settings; never 0.9) plus admin-made themes. */
export function mergeThemes(stored: unknown): ThemeRecord[] {
  const list = Array.isArray((stored as { themes?: unknown })?.themes)
    ? ((stored as { themes: unknown[] }).themes)
    : [];
  const byVersion = new Map<string, ThemeRecord>(BUILTIN_THEMES.map((t) => [t.version, { ...t, tokens: {} }]));
  for (const item of list) {
    if (!item || typeof item !== 'object') continue;
    const it = item as Record<string, unknown>;
    const version = typeof it.version === 'string' ? it.version : '';
    if (!VERSION_PATTERN.test(version) || version === '0.9') continue;
    const title = typeof it.title === 'string' ? it.title.slice(0, MAX_TITLE_LENGTH).trim() : '';
    const existing = byVersion.get(version);
    if (existing?.builtin) {
      existing.title = title || existing.title;
      existing.tokens = onlyOverrides(existing.base, sanitizeTokens(it.tokens));
      continue;
    }
    const base = it.base as EditableBase;
    if (!EDITABLE_BASES.includes(base)) continue;
    byVersion.set(version, {
      version,
      title: title || 'untitled',
      base,
      hidden: it.hidden === true,
      tokens: onlyOverrides(base, sanitizeTokens(it.tokens)),
    });
  }
  return Array.from(byVersion.values()).sort((a, b) => compareVersions(a.version, b.version));
}

/** Deleted themes, kept so phones that added one as an app still open it. */
export function mergeDeleted(stored: unknown): ThemeRecord[] {
  const list = (stored as { deleted?: unknown } | null)?.deleted;
  return Array.isArray(list) ? mergeThemes({ themes: list }).filter((t) => !t.builtin) : [];
}

/** Whether the site can open on this theme. Hidden themes can't be shown, and
 * the beta is broken on purpose (it flashes and ignores clicks). */
export function canStart(theme: ThemeRecord): boolean {
  return !theme.hidden && theme.base !== '0.9';
}

/** The version people see before they pick one themselves. */
export function startVersion(stored: unknown, themes: ThemeRecord[]): string {
  const start = (stored as { start?: unknown } | null)?.start;
  return themes.some((t) => t.version === start && canStart(t)) ? (start as string) : DEFAULT_VERSION;
}

/** What gets written to the database: admin-made themes, and built-ins only
 * where they differ from the original. */
export function toStored(themes: ThemeRecord[]): { themes: ThemeRecord[] } {
  const original = new Map(BUILTIN_THEMES.map((t) => [t.version, t]));
  return {
    themes: themes
      .filter((t) => {
        const o = original.get(t.version);
        if (!o) return true;
        return o.base !== '0.9' && (t.title !== o.title || Object.keys(t.tokens).length > 0);
      })
      .map((t) => {
        const o = original.get(t.version);
        return o
          ? { version: t.version, title: t.title, base: t.base, tokens: t.tokens }
          : { version: t.version, title: t.title, base: t.base, hidden: !!t.hidden, tokens: t.tokens };
      }),
  };
}

export const themeLabel = (t: ThemeRecord) => `${t.version} ${t.title}`;

// ── Classes and CSS ──────────────────────────────────────────────────────────

/** Marks elements that the generated theme CSS applies to. */
export const CUSTOM_CLASS = 'pi3d-custom';

export function baseClasses(base: BaseVersion): string {
  return base === '0.9' ? 'retro80s'
    : base === '1.0' ? 'bg-hex-bg'
      : base === '1.2' ? 'home-dark home-glass' : 'home-dark';
}

function rgba(hex: string, percent: number): string {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${Math.round(percent) / 100})`;
}

export function fontStack(name: string): string {
  return FONT_BY_NAME.get(name)?.stack ?? (isFontName(name) ? `'${name}', sans-serif` : 'sans-serif');
}

/** Google Fonts "family=" value for a font: from the quick-pick list, or any
 * Google Font with the weights the editor recorded. '' for fonts the site
 * already has. */
export function googleFamilyParam(name: string, weights?: string): string {
  const known = FONT_BY_NAME.get(name);
  if (known) return known.google ?? '';
  if (!isFontName(name)) return '';
  const family = name.replace(/ /g, '+');
  return weights && weights !== '400' ? `${family}:wght@${weights}` : family;
}

/** Google Fonts stylesheet URL for the theme's fonts, or '' if none are needed. */
export function googleFontsHref(theme: ThemeRecord): string {
  const t = resolveTokens(theme);
  if (!t) return '';
  const names = [t.fontHeading, t.fontBody, t.fontMono, ...Object.values(theme.tokens.parts ?? {}).map((p) => p.font ?? '')].filter(Boolean);
  const families = Array.from(new Set(names))
    .map((n) => googleFamilyParam(n, theme.tokens.fontWeights?.[n]))
    .filter(Boolean);
  return families.length ? `https://fonts.googleapis.com/css2?${families.map((f) => `family=${f}`).join('&')}&display=swap` : '';
}

/** Elements that should keep their special look whatever the theme. */
const KEEP = ':not(.seasonal-card *):not(.seasonal-popup *)';

/** Settings that recolor panels on top of the page (popups and the admin menu). */
const PANEL_KEYS: TokenKey[] = ['background', 'background2', 'surface', 'surfaceOpacity', 'text', 'textDim', 'highlight', 'border', 'borderOpacity', 'accent', 'accentText'];

/** The theme's panel colors, or null when it doesn't change any colors. */
function themePanel(theme: ThemeRecord): PanelColors | null {
  const t = resolveTokens(theme);
  if (!t || theme.base === '0.9') return null;
  const d = BASE_DEFAULTS[theme.base];
  const changed = (...keys: TokenKey[]) => keys.some((k) => t[k] !== d[k]);
  if (!changed(...PANEL_KEYS)) return null;
  return panelColors(theme.base, t, changed('background', 'background2', 'surface', 'surfaceOpacity'), changed('accent'));
}

/** Marks the secret dot menu, which the CSS from buildAdminCss applies to. */
export const ADMIN_CLASS = 'pi3d-admin';

/** CSS that gives the secret dot menu the theme's colors, fonts and corners,
 * or '' when the theme changes none of them. */
export function buildAdminCss(theme: ThemeRecord): string {
  const t = resolveTokens(theme);
  if (!t || theme.base === '0.9') return '';
  const d = BASE_DEFAULTS[theme.base];
  // Repeated to outrank the 1.2 admin styles, which are very specific.
  const root = `${`.${ADMIN_CLASS}`.repeat(8)} .fixed.inset-0 > .bg-white`;
  const css: string[] = [];
  const c = themePanel(theme);
  if (c) {
    css.push(`${root} { background: ${c.panel} !important; border: 1px solid ${c.line} !important; color: ${c.text} !important; }`);
    css.push(`${root} > div[style*="linear-gradient"] { background: transparent !important; }`);
    css.push(...panelCss(root, c));
  }
  if (t.fontBody !== d.fontBody) css.push(`${root} { font-family: ${fontStack(t.fontBody)} !important; }`);
  if (t.fontHeading !== d.fontHeading) css.push(`${root} :is(h1, h2, h3) { font-family: ${fontStack(t.fontHeading)} !important; }`);
  if (t.radius !== d.radius) {
    css.push(`${root} { border-radius: ${Math.min(t.radius, 24)}px !important; }`);
    css.push(`${root} :is(.rounded-xl, .rounded-lg) { border-radius: ${Math.min(Math.round(t.radius * 0.6), 14)}px !important; }`);
  }
  if (t.buttonRadius !== d.buttonRadius) {
    css.push(`${root} button:is(.rounded-xl, .rounded-lg) { border-radius: ${Math.min(t.buttonRadius, 22)}px !important; }`);
  }
  return css.join('\n');
}

/** CSS for a theme's overridden settings, or '' when it has none. Every rule is
 * scoped to CUSTOM_CLASS. */
export function buildThemeCss(theme: ThemeRecord): string {
  if (theme.base === '0.9') return '';
  const base = theme.base;
  const d = BASE_DEFAULTS[base];
  const o = theme.tokens;
  const t = { ...d, ...o };
  const changed = (...keys: TokenKey[]) => keys.some((k) => o[k] !== undefined && o[k] !== d[k]);
  const simpleKeys = (Object.keys(o) as (keyof ThemeTokens)[]).filter((k): k is TokenKey => k !== 'parts' && k !== 'pieces' && k !== 'fontWeights' && k !== 'words' && k !== 'appIcon');
  const hasParts = !!o.parts && Object.keys(o.parts).length > 0;
  if (!simpleKeys.some((k) => changed(k)) && !hasParts) return '';

  const P = `.${CUSTOM_CLASS}`;
  const PP = `${P}${P}${P}`; // beats the base designs' own variable blocks
  const sel = (...s: string[]) => s.map((x) => `${P} ${x}`).join(', ');
  const css: string[] = [];
  const vars: string[] = [];
  const v = (name: string, value: string) => vars.push(`${name}: ${value} !important;`);

  const surface = rgba(t.surface, t.surfaceOpacity);
  const surface2 = rgba(t.surface, Math.min(100, t.surfaceOpacity + 6));
  const border = rgba(t.border, t.borderOpacity);
  const cards = [
    `.card-hex:not(.seasonal-card)`,
    `.review-card`,
    `.fixed.inset-0 .mystery-card:not(.seasonal-popup)`,
    ...(base === '1.1' ? [] : ['.waitlist-item:not(.wl-favorite)']),
  ];

  if (changed('background', 'background2')) {
    v('--bg-primary', t.background);
    v('--h-ink', t.background);
    const bg = t.background2 ? `linear-gradient(180deg, ${t.background} 0%, ${t.background2} 100%)` : t.background;
    css.push(`${P} { background: ${bg} !important; background-attachment: fixed !important; }`);
    css.push(`${sel('.bg-hex-bg')} { background: ${t.background2 ? 'transparent' : t.background} !important; }`);
  }
  if (changed('surface', 'surfaceOpacity')) {
    v('--bg-card', surface);
    v('--bg-card-hover', surface2);
    v('--h-ink-2', surface);
    v('--h-ink-3', surface2);
    css.push(`${sel(...cards)} { background: ${surface} !important; }`);
    css.push(`${sel('.product-img-wrap', '.fixed.inset-0 .modal-spec-card')} { background: ${surface2} !important; }`);
    // Box around the page links, and the phone menu button
    css.push(`${sel('header nav', 'header .bg-hex-card')} { background: ${surface2} !important; }`);
  }
  if (changed('header', 'headerOpacity')) {
    const h = rgba(t.header, t.headerOpacity);
    css.push(`${sel('.nav-glass', '.mobile-menu', 'footer')} { background: ${h} !important; }`);
  }
  if (changed('blur')) {
    const f = t.blur > 0 ? `blur(${t.blur}px) saturate(160%)` : 'none';
    css.push(`${sel('.nav-glass', 'header nav', ...cards)} { backdrop-filter: ${f} !important; -webkit-backdrop-filter: ${f} !important; }`);
  }
  if (changed('text')) {
    v('--color-dark', t.text);
    v('--h-text', t.text);
    css.push(`${P}, ${sel(`.text-hex-dark${KEEP}`, `h1${KEEP}`, `h2${KEEP}`, `h3${KEEP}`, `.review-card p`)} { color: ${t.text} !important; }`);
    // The page you're on, in the top bar, and the phone menu button's lines
    css.push(`${sel('header nav a.bg-hex-dark')} { background: ${t.text} !important; color: ${readableOn(t.text)} !important; }`);
    css.push(`${sel('header button .bg-hex-dark')} { background: ${t.text} !important; }`);
    if (base === '1.0') css.push(`${sel(`.wait-badge${KEEP}`)} { background: ${rgba(t.text, 9)} !important; }`);
    if (base === '1.2') {
      // 1.2 paints its big titles as white glass instead of using the text color
      css.push(`${sel('h1.font-display', 'h2.font-display.text-5xl', 'h2.font-display.text-6xl', '.hero-title', '.hero-title .outline')} { background-image: radial-gradient(80% 50% at 25% 8%, ${rgba(t.text, 85)} 0%, ${rgba(t.text, 0)} 60%), linear-gradient(175deg, ${rgba(t.text, 42)} 0%, ${rgba(t.text, 12)} 40%, ${rgba(t.text, 20)} 70%, ${rgba(t.text, 40)} 100%) !important; -webkit-text-stroke-color: ${rgba(t.text, 80)} !important; }`);
    }
  }
  if (changed('textDim')) {
    v('--color-mid', t.textDim);
    v('--color-muted', t.textDim);
    v('--h-dim', t.textDim);
    css.push(`${sel(`.text-hex-muted${KEEP}`, `.text-hex-mid${KEEP}`, `.wait-badge${KEEP}`)} { color: ${t.textDim} !important; }`);
  }
  if (changed('accent', 'accentText')) {
    v('--color-yellow', t.accent);
    v('--color-yellow-hover', `color-mix(in srgb, ${t.accent} 88%, black)`);
    v('--h-lime', t.accent);
    css.push(`${sel(`.btn-yellow${KEEP}`)} { background: ${t.accent} !important; color: ${t.accentText} !important; text-shadow: none !important; }`);
    css.push(`${sel(`.btn-yellow${KEEP}:hover`)} { background: color-mix(in srgb, ${t.accent} 88%, black) !important; }`);
  }
  if (changed('highlight')) {
    v('--color-purple', t.highlight);
    v('--color-purple-light', t.highlight);
    v('--h-violet', t.highlight);
    v('--h-violet-hi', t.highlight);
    css.push(`${sel(`.bg-hex-purple${KEEP}`)} { background-color: ${t.highlight} !important; }`);
    css.push(`${sel(`.text-hex-purple${KEEP}`)} { color: ${t.highlight} !important; }`);
    if (base === '1.0') css.push(`${sel(`.price-badge${KEEP}`)} { color: ${readableOn(t.highlight)} !important; }`);
  }
  if (changed('border', 'borderOpacity')) {
    v('--color-border', border);
    v('--h-line', border);
    css.push(`${sel('.border-hex-border', 'header nav', '.design-toggle', 'footer', '.design-menu', ...cards)} { border-color: ${border} !important; }`);
  }
  if (changed('borderWidth')) {
    css.push(`${sel(...cards)} { border: ${t.borderWidth}px solid ${border} !important; }`);
  }
  if (changed('radius')) {
    css.push(`${sel(...cards)} { border-radius: ${t.radius}px !important; }`);
    css.push(`${sel('.product-img-wrap', '.fixed.inset-0 .modal-spec-card')} { border-radius: ${Math.round(t.radius * 0.7)}px !important; }`);
  }
  if (changed('buttonRadius')) {
    css.push(`${sel('.btn-yellow', '.btn-ghost', '.price-badge', '.wait-badge', 'header nav', 'header nav a', '.design-toggle')} { border-radius: ${t.buttonRadius}px !important; }`);
  }
  if (changed('fontHeading')) {
    css.push(`${sel('h1', 'h2', 'h3', '.font-display', '.text-hero', '.hero-title')} { font-family: ${fontStack(t.fontHeading)} !important; }`);
  }
  if (changed('fontBody')) {
    v('--font-body', fontStack(t.fontBody));
    css.push(`${PP} { font-family: ${fontStack(t.fontBody)} !important; }`);
  }
  if (changed('fontMono')) {
    const mono = ['.h-mono'];
    if (base !== '1.0') mono.push('header nav a', '.design-toggle');
    if (base === '1.2') mono.push('.price-badge', '.wait-badge');
    css.push(`${sel(...mono)} { font-family: ${fontStack(t.fontMono)} !important; }`);
  }
  if (changed('textSize')) {
    css.push(`html:has(${P}) { font-size: ${t.textSize}%; }`);
  }
  if (changed('grain')) {
    css.push(`${P}.grain-overlay::after { opacity: ${t.grain / 1000} !important; }`);
  }

  // Popups: view product, choose color, price, name; review and suggestion forms
  const popup = '.fixed.inset-0 > .pi3d-popup:not(.seasonal-popup)';
  const c = themePanel(theme);
  if (c) {
    // Version dropdown: solid, and every row readable, whichever colors changed
    css.push(`${sel('.design-toggle')} { color: ${legible(t.text, t.background)} !important; }`);
    css.push(`${sel('.design-menu')} { background: ${c.panel} !important; border-color: ${c.line} !important; }`);
    css.push(`${sel('.design-menu-item')} { background: transparent !important; color: ${c.text} !important; }`);
    css.push(`${sel('.design-menu-item:hover')} { background: ${mix(c.panel, c.text, 0.12)} !important; }`);
    css.push(`${sel('.design-menu-item.is-active')} { background: ${c.text} !important; color: ${c.panel} !important; }`);

    const root = `${P} ${popup}`;
    const alpha = Math.min(100, Math.max(t.surfaceOpacity, 95));
    css.push(`${root} { background: ${rgba(c.panel, alpha)} !important; color: ${c.text} !important; border: ${t.borderWidth}px solid ${c.line} !important; }`);
    css.push(...panelCss(root, c));
    css.push(`${root} .btn-yellow { background: ${c.primary} !important; color: ${c.primaryText} !important; border-color: ${c.primary} !important; text-shadow: none !important; }`);
    css.push(`${root} .btn-ghost { color: ${c.text} !important; border-color: ${c.line} !important; }`);
    css.push(base === '1.0'
      ? `${root} .price-badge { background: ${t.highlight} !important; color: ${readableOn(t.highlight)} !important; }`
      : `${root} .price-badge { background: transparent !important; color: ${base === '1.1' ? legible(t.accent, c.panel, 3.5) : c.text} !important; border-color: currentColor !important; }`);
  }
  if (changed('radius')) {
    css.push(`${sel(popup)} { border-radius: ${t.radius}px !important; }`);
    css.push(`${sel(`${popup} :is(.rounded-2xl, .rounded-xl)`, `${popup} :is(input, textarea, select)`)} { border-radius: ${Math.round(t.radius * 0.7)}px !important; }`);
  }
  if (changed('borderWidth')) {
    css.push(`${sel(popup)} { border-width: ${t.borderWidth}px !important; }`);
  }
  // 1.2's price tags and outlined buttons are fixed white, which vanishes on light themes
  if (base === '1.2' && changed('text')) {
    css.push(`${sel(`.price-badge${KEEP}`, `.btn-ghost${KEEP}`)} { color: ${t.text}; border-color: ${rgba(t.text, 45)}; }`);
  }

  // Repeated so a part's own look always beats the whole-site settings above
  const buttonFill = (id: string) => {
    if (id.endsWith('.price')) return base === '1.0' ? t.highlight : 'transparent';
    if (!['hero.button', 'header.shop', 'reviews.button', 'products.view', 'popup.button'].includes(id)) return 'transparent';
    // 1.2's own buttons are clear glass
    return base === '1.2' && !changed('accent') ? 'rgba(255, 255, 255, 0.2)' : t.accent;
  };
  const parts = partCss(P.repeat(12), o.parts, fontStack, t.text, buttonFill);
  if (parts) css.push(parts);

  if (vars.length) css.unshift(`${PP} { ${vars.join(' ')} }`);
  return css.join('\n');
}

/** Settings for the moving background blobs, or null when they're off. */
export function blobSettings(theme: ThemeRecord): { colors: string[]; opacity: number; speed: number } | null {
  const t = resolveTokens(theme);
  if (!t || !t.blobs) return null;
  return { colors: [t.blob1, t.blob2, t.blob3, t.blob4], opacity: t.blobOpacity / 100, speed: t.blobSpeed / 100 };
}
