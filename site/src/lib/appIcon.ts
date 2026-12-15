// A theme's app icon (on a phone's home screen): made from the theme's colors, designed with
// colors, or a picture. The site's own versions keep the icons made when the
// site is built. Any other icon is drawn in the admin's browser when the theme
// is saved and stored as PNGs, since the site has no server to draw them.

import { legible } from '@/lib/colorMath';
import type { ResolvedTokens, ThemeRecord, ThemeTokens } from '@/lib/themes';

export type IconStyle = 'auto' | 'design' | 'picture';
export const ICON_SIZES = [180, 192, 512] as const;

/** The design settings, beyond the colors. Every one has a default. */
export interface IconShape {
  /** How much of the icon the hexagon covers, in %. */
  size?: number;
  /** Outline thickness, in 64ths of the hexagon. */
  thickness?: number;
  /** Turn, in degrees: 0 has a point at the top, 30 a flat top. */
  rotate?: number;
  /** Inside the hexagon. */
  fill?: 'none' | 'solid' | 'glass';
  fillColor?: string;
  /** A second hexagon just behind it, offset like 1.1's logo. */
  shadow?: string;
  /** A short word along the bottom, like 0.9's "BETA". */
  label?: string;
  labelColor?: string;
  labelBg?: string;
  /** Picture: zoom in %. 100 fills the square; less shows the background around it. */
  zoom?: number;
}

export interface AppIcon extends IconShape {
  style: IconStyle;
  /** Design: background, optional fade, hexagon, optional second hexagon color. */
  bg?: string;
  bg2?: string;
  color?: string;
  color2?: string;
  /** Picture: the uploaded square picture. */
  picture?: string;
  /** The saved PNGs, by size, once the theme is saved. */
  urls?: Record<string, string>;
}

/** What the icon looks like, before it's drawn. */
export interface IconLook extends IconShape {
  bg: string;
  bg2?: string;
  color: string;
  color2?: string;
  picture?: string;
  /** The font for the word, from the theme. */
  font?: string;
}

export const ICON_RANGES = {
  size: { min: 25, max: 95, default: 56 },
  thickness: { min: 1, max: 14, default: 4 },
  rotate: { min: 0, max: 60, default: 0 },
  zoom: { min: 50, max: 300, default: 100 },
} as const;
export const LABEL_MAX = 6;

const isColor = (v: unknown): v is string => typeof v === 'string' && /^#[0-9a-fA-F]{6}$/.test(v);
const isIconUrl = (v: unknown): v is string =>
  typeof v === 'string' && v.length < 300 && /^https:\/\/[\w.-]+\/storage\/v1\/object\/public\/half-off-images\/theme-icons\/[\w.-]+\.png$/.test(v);

export function sanitizeAppIcon(raw: unknown): AppIcon | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const r = raw as Record<string, unknown>;
  if (r.style !== 'auto' && r.style !== 'design' && r.style !== 'picture') return undefined;
  const out: AppIcon = { style: r.style };
  for (const k of ['bg', 'bg2', 'color', 'color2', 'fillColor', 'shadow', 'labelColor', 'labelBg'] as const) if (isColor(r[k])) out[k] = (r[k] as string).toUpperCase();
  for (const [k, range] of Object.entries(ICON_RANGES) as [keyof typeof ICON_RANGES, { min: number; max: number }][]) {
    const v = r[k];
    if (typeof v === 'number' && Number.isFinite(v)) out[k] = Math.min(range.max, Math.max(range.min, v));
  }
  if (r.fill === 'none' || r.fill === 'solid' || r.fill === 'glass') out.fill = r.fill;
  if (typeof r.label === 'string') {
    const label = r.label.replace(/[^\p{L}\p{N} !?.&'-]/gu, '').slice(0, LABEL_MAX);
    if (label.trim()) out.label = label;
  }
  if (isIconUrl(r.picture)) out.picture = r.picture;
  if (r.urls && typeof r.urls === 'object') {
    const urls: Record<string, string> = {};
    for (const s of ICON_SIZES) {
      const u = (r.urls as Record<string, unknown>)[s];
      if (isIconUrl(u)) urls[s] = u;
    }
    if (Object.keys(urls).length === ICON_SIZES.length) out.urls = urls;
  }
  return out;
}

/** The icon made from the theme's own colors: its background and big hexagon. */
export function autoLook(t: ResolvedTokens, tokens: ThemeTokens, base: '1.0' | '1.1' | '1.2'): IconLook {
  const hex = tokens.parts?.['hero.hexagon'];
  const fallback = base === '1.2' ? '#FFFFFF' : t.highlight;
  const color = legible(hex?.color ?? fallback, t.background, 3);
  return { bg: t.background, bg2: t.background2 || undefined, color, color2: hex?.color2 };
}

/** How a theme's icon looks, or null when it keeps the built-in icon. */
export function iconLook(theme: ThemeRecord, t: ResolvedTokens | null): IconLook | null {
  const icon = theme.tokens.appIcon;
  if (!t || theme.base === '0.9') return null;
  if (!icon) return theme.builtin ? null : autoLook(t, theme.tokens, theme.base);
  if (icon.style === 'picture') return icon.picture ? { bg: icon.bg ?? t.background, color: t.text, picture: icon.picture, zoom: icon.zoom } : null;
  if (icon.style === 'design') {
    const { style: _style, urls: _urls, ...design } = icon;
    const auto = autoLook(t, theme.tokens, theme.base);
    return { ...design, bg: icon.bg ?? auto.bg, color: icon.color ?? auto.color, font: t.fontHeading };
  }
  return autoLook(t, theme.tokens, theme.base);
}
