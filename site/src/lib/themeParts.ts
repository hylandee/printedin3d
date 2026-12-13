// Per-element theme settings ("parts", e.g. the main hexagon or the "3D"
// title) and mix-in decorations ("pieces", e.g. the background grid or 1.1's
// dotted ring) that any theme can switch on.
//
// Parts are marked in the page with data-part="<id>". Their settings are only
// stored when changed; unchanged parts keep the base design's look.
// Pieces have per-base defaults that reproduce each design exactly, so a
// theme that doesn't touch them looks the same as its base.

import type { BaseVersion } from '@/lib/themes';

// ── Parts ────────────────────────────────────────────────────────────────────

export type FillStyle = 'solid' | 'outline' | 'glass' | 'gradient';
export type HexFill = 'none' | 'solid' | 'glass';
export type HexMotion = 'float' | 'drift' | 'spin' | 'still';

/** All settings a part can have; which ones apply depends on its kind. */
export interface PartStyle {
  // Text
  font?: string;
  weight?: number;
  italic?: boolean;
  caps?: boolean;
  color?: string;
  fill?: FillStyle;
  color2?: string;
  glow?: string;
  glowSize?: number; // px, 0 = no glow
  shadow?: number; // 0-100
  // Buttons and boxes
  background?: string;
  // Boxes
  bgOpacity?: number; // 0-100
  borderColor?: string;
  borderOpacity?: number; // 0-100
  borderWidth?: number;
  radius?: number;
  blur?: number;
  // Hexagon
  thickness?: number;
  hexFill?: HexFill;
  fillColor?: string;
  motion?: HexMotion;
  speed?: number; // % of normal
  clickSpin?: boolean;
}

/** text: words. button: words on a colored shape. hexagon: the big hero
 * hexagon. box: a card, row or bar. icon: a small hexagon logo. stars: the
 * rating stars. */
export type PartKind = 'text' | 'button' | 'hexagon' | 'box' | 'icon' | 'stars';

export interface PartDef {
  id: string;
  label: string;
  area: string;
  kind: PartKind;
  help: string;
}

export const PART_DEFS: PartDef[] = [
  { id: 'hero.hexagon', area: 'Homepage top', kind: 'hexagon', label: 'Big hexagon', help: 'The large hexagon on the right side of the homepage. The small ones in the top and bottom bars copy its color and thickness.' },
  { id: 'hero.title1', area: 'Homepage top', kind: 'text', label: '“3D”', help: 'The top word of the giant title on the homepage.' },
  { id: 'hero.title2', area: 'Homepage top', kind: 'text', label: '“Things”', help: 'The bottom word of the giant title, under “3D”.' },
  { id: 'hero.madeBy', area: 'Homepage top', kind: 'text', label: '“Made by Silas”', help: 'The short line next to the “Browse Products” button.' },
  { id: 'hero.button', area: 'Homepage top', kind: 'button', label: '“Browse Products” button', help: 'The big button under the title that takes people to the shop.' },

  { id: 'header.bar', area: 'Top bar', kind: 'box', label: 'Top bar background', help: 'The strip across the top of the page. Once you change it, it shows all the time, not just after scrolling.' },
  { id: 'header.logo', area: 'Top bar', kind: 'icon', label: 'Small hexagon logo', help: 'The little hexagon in the top left corner. It matches the big hexagon’s color and thickness unless you change it here.' },
  { id: 'header.name', area: 'Top bar', kind: 'text', label: '“Printed In 3D”', help: 'The site name in the top left corner.' },
  { id: 'header.links', area: 'Top bar', kind: 'box', label: 'Box around the page links', help: 'The rounded box that holds the page links (computer screens only).' },
  { id: 'header.link', area: 'Top bar', kind: 'text', label: '“Home” and “Products” links', help: 'The links to the other pages. This also changes them in the phone menu.' },
  { id: 'header.version', area: 'Top bar', kind: 'button', label: 'Version button', help: 'The small “v1.2” button that lets visitors switch between looks.' },
  { id: 'header.shop', area: 'Top bar', kind: 'button', label: '“Shop Now” button', help: 'The button in the top right corner (and at the bottom of the phone menu).' },

  { id: 'waitlist.label', area: 'Waiting list', kind: 'text', label: '“Live Queue”', help: 'The small words just above the “Waiting List” title.' },
  { id: 'waitlist.title', area: 'Waiting list', kind: 'text', label: '“Waiting List” title', help: 'The big title above the list of people waiting for orders.' },
  { id: 'waitlist.count', area: 'Waiting list', kind: 'text', label: '“5 people in queue…” line', help: 'The sentence that says how many people are waiting.' },
  { id: 'waitlist.row', area: 'Waiting list', kind: 'box', label: 'Each person’s row', help: 'The box each waiting person sits in. Favorite customers keep their special gold look.' },
  { id: 'waitlist.number', area: 'Waiting list', kind: 'text', label: 'Place numbers', help: 'The 1, 2, 3… on the left that show each person’s place in line.' },
  { id: 'waitlist.name', area: 'Waiting list', kind: 'text', label: 'Names', help: 'Each waiting person’s name.' },
  { id: 'waitlist.price', area: 'Waiting list', kind: 'text', label: 'Prices', help: 'The price shown next to each name, including “half off” deals.' },
  { id: 'waitlist.product', area: 'Waiting list', kind: 'text', label: 'What they ordered', help: 'The small product name under each person’s name.' },
  { id: 'waitlist.note', area: 'Waiting list', kind: 'text', label: '“To join the list…” line', help: 'The small note under the list explaining how to join.' },

  { id: 'reviews.card', area: 'Reviews', kind: 'box', label: 'Review cards', help: 'The boxes that slide across the screen, one per review.' },
  { id: 'reviews.stars', area: 'Reviews', kind: 'stars', label: 'Stars', help: 'The 1–5 star ratings at the top of each review card.' },
  { id: 'reviews.text', area: 'Reviews', kind: 'text', label: 'Review words', help: 'What the customer wrote, in the middle of each card.' },
  { id: 'reviews.name', area: 'Reviews', kind: 'text', label: 'Reviewer names', help: 'The “— Name” line and the item they bought, at the bottom of each card.' },
  { id: 'reviews.button', area: 'Reviews', kind: 'button', label: '“Leave a review” button', help: 'The button under the reviews that opens the review form.' },

  { id: 'products.crumbs', area: 'Products page', kind: 'text', label: '“Home / Products” trail', help: 'The small links at the very top of the products page that show where you are.' },
  { id: 'products.label', area: 'Products page', kind: 'text', label: '“All Products”', help: 'The small words just above the products page title.' },
  { id: 'products.title', area: 'Products page', kind: 'text', label: '“The Stuff” title', help: 'The big title at the top of the products page.' },
  { id: 'products.card', area: 'Products page', kind: 'box', label: 'Product cards', help: 'The box around each product. The seasonal card keeps its own holiday look.' },
  { id: 'products.name', area: 'Products page', kind: 'text', label: 'Product names', help: 'The name at the top of each product card, like “Large Hexagon”.' },
  { id: 'products.tagline', area: 'Products page', kind: 'text', label: 'Product descriptions', help: 'The short sentence under each product name.' },
  { id: 'products.wait', area: 'Products page', kind: 'button', label: 'Wait time tags', help: 'The small clock tag that says how long a product takes to make.' },
  { id: 'products.price', area: 'Products page', kind: 'button', label: 'Price tags', help: 'The price at the bottom left of each product card.' },
  { id: 'products.details', area: 'Products page', kind: 'text', label: '“Details” links', help: 'The small link next to the “View” button that opens more info.' },
  { id: 'products.view', area: 'Products page', kind: 'button', label: '“View” buttons', help: 'The button on each product card that opens it so people can order.' },
  { id: 'products.suggest', area: 'Products page', kind: 'button', label: '“Suggest a print” button', help: 'The outlined button under the products where people can suggest new items.' },

  { id: 'popup.panel', area: 'Ordering popup', kind: 'box', label: 'The popup itself', help: 'The window that opens when someone presses “View”. All the ordering steps happen inside it.' },
  { id: 'popup.title', area: 'Ordering popup', kind: 'text', label: 'Titles', help: 'The big words on each step, like the product name or “Choose Your Color”.' },
  { id: 'popup.text', area: 'Ordering popup', kind: 'text', label: 'Small writing', help: 'The sentence under each title, like “Special colors are +$2”.' },
  { id: 'popup.picture', area: 'Ordering popup', kind: 'box', label: 'Box behind the picture', help: 'The box the product photo sits in.' },
  { id: 'popup.info', area: 'Ordering popup', kind: 'box', label: 'Material and wait boxes', help: 'The two small boxes that show what it’s made of and how long it takes.' },
  { id: 'popup.price', area: 'Ordering popup', kind: 'button', label: 'Price tag', help: 'The price on the first screen, and the total above the order button.' },
  { id: 'popup.button', area: 'Ordering popup', kind: 'button', label: 'Main buttons', help: 'The big buttons, like “Buy” and “Add Me to the List”.' },
  { id: 'popup.back', area: 'Ordering popup', kind: 'text', label: '“← Back” link', help: 'The small link at the top of the order screen.' },
  { id: 'popup.choice', area: 'Ordering popup', kind: 'box', label: 'Color choices', help: 'The box around each color people can pick. The picked one gets an extra line around it.' },
  { id: 'popup.choiceName', area: 'Ordering popup', kind: 'text', label: 'Color names', help: 'The words “Red”, “Blue” and so on next to each color.' },
  { id: 'popup.extra', area: 'Ordering popup', kind: 'text', label: '“+$2” on special colors', help: 'The extra cost shown on special colors like Gold.' },
  { id: 'popup.field', area: 'Ordering popup', kind: 'box', label: 'Name box', help: 'The box where people type their name to join the waiting list.' },

  { id: 'footer.bar', area: 'Bottom bar', kind: 'box', label: 'Bottom bar background', help: 'The strip at the very bottom of every page.' },
  { id: 'footer.logo', area: 'Bottom bar', kind: 'icon', label: 'Small hexagon logo', help: 'The little hexagon in the bottom left corner. It matches the big hexagon’s color and thickness unless you change it here.' },
  { id: 'footer.name', area: 'Bottom bar', kind: 'text', label: '“Printed In 3D”', help: 'The site name in the bottom left corner.' },
  { id: 'footer.link', area: 'Bottom bar', kind: 'text', label: 'Links', help: 'The “Home” and “Products” links in the bottom bar.' },
  { id: 'footer.copy', area: 'Bottom bar', kind: 'text', label: '“© 2026…” line', help: 'The small copyright line in the bottom right corner.' },
];

export const PART_BY_ID = new Map(PART_DEFS.map((p) => [p.id, p]));

/** What each part kind's settings default to, for the editor's display. */
export const HEX_DEFAULTS: Record<'1.0' | '1.1' | '1.2', Required<Pick<PartStyle, 'color' | 'thickness' | 'hexFill' | 'fillColor' | 'motion' | 'speed' | 'clickSpin'>>> = {
  '1.0': { color: '#7B5EA7', thickness: 18, hexFill: 'none', fillColor: '#7B5EA7', motion: 'float', speed: 100, clickSpin: true },
  '1.1': { color: '#7B5EA7', thickness: 18, hexFill: 'none', fillColor: '#7B5EA7', motion: 'drift', speed: 100, clickSpin: true },
  '1.2': { color: '#FFFFFF', thickness: 16, hexFill: 'none', fillColor: '#FFFFFF', motion: 'drift', speed: 100, clickSpin: true },
};

/** Seconds per cycle of each motion at 100% speed. */
export const MOTION_SECONDS: Record<HexMotion, number> = { float: 4, drift: 9, spin: 20, still: 0 };

// ── Pieces ───────────────────────────────────────────────────────────────────

export type PieceId = 'grid' | 'ring' | 'cornerGlows' | 'hexGlow' | 'pulse' | 'zigzag';

export interface PieceSettings {
  on?: boolean;
  color?: string;
  color2?: string;
  color3?: string;
  opacity?: number; // 0-100
  strength?: number; // % of normal
  size?: number; // grid square size, px
  fade?: number; // where the grid fades out, %
  focus?: 'right' | 'center'; // where the grid is strongest
  dot?: number; // ring dot length
  spacing?: number; // ring gap between dots
  speed?: number; // ring: seconds per turn
  big?: boolean; // hexagon glow: big (1.1) or small (1.0)
}

/** The decorations as the theme editor lists them, and the versions they came from. */
export const PIECES: { id: PieceId; name: string; help: string; from: string }[] = [
  { id: 'grid', name: 'Background grid', help: 'Thin graph-paper lines behind the top of the homepage that fade away toward the edges.', from: '1.1, 1.2' },
  { id: 'ring', name: 'Dotted spinning ring', help: 'A circle of little dots that slowly turns around the big hexagon.', from: '1.1' },
  { id: 'hexGlow', name: 'Glow behind the hexagon', help: 'A soft, blurry patch of light glowing behind the big hexagon.', from: '1.0, 1.1, 1.2' },
  { id: 'cornerGlows', name: 'Corner glows', help: 'Faint patches of colored light in the corners of the top of the homepage.', from: '1.0' },
  { id: 'pulse', name: 'Pulsing buttons', help: 'The “Browse Products” and “Shop Now” buttons glow on and off to catch the eye.', from: '1.0' },
  { id: 'zigzag', name: 'Zigzag review cards', help: 'Every other review card sits a bit higher, so the row looks like a zigzag instead of a straight line.', from: '1.1, 1.2' },
];

export const PIECE_IDS: PieceId[] = ['grid', 'ring', 'cornerGlows', 'hexGlow', 'pulse', 'zigzag'];

export function pieceDefaults(base: BaseVersion): Record<PieceId, PieceSettings> {
  return {
    grid: base === '1.2'
      ? { on: true, color: '#FFFFFF', opacity: 4, size: 64, fade: 80, focus: 'center' }
      : { on: base === '1.1', color: base === '1.1' ? '#EDE6FF' : '#7B5EA7', opacity: 10, size: 64, fade: 75, focus: 'right' },
    // 0.9 beta used the 1.1 layout, so it keeps that ring and big glow
    ring: { on: base === '1.1' || base === '0.9', color: '#EDE8F7', opacity: 18, dot: 3, spacing: 9, speed: 80 },
    cornerGlows: { on: base === '1.0', color: '#7B5EA7', color2: '#4A90D9', color3: '#5BAD6F', strength: 100 },
    hexGlow: { on: true, color: '#7B5EA7', strength: 100, big: base !== '1.0' },
    pulse: { on: base === '1.0', color: '#F5C842' },
    zigzag: { on: base === '1.1' || base === '1.2', size: 8 },
  };
}

// ── Validation ───────────────────────────────────────────────────────────────

const isColor = (v: unknown): v is string => typeof v === 'string' && /^#[0-9a-fA-F]{6}$/.test(v);
/** Google Font family names: letters, digits and spaces. */
export const isFontName = (v: unknown): v is string => typeof v === 'string' && /^[A-Za-z0-9][A-Za-z0-9 ]{0,49}$/.test(v);
const num = (v: unknown, min: number, max: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : undefined);
const oneOf = <T extends string>(v: unknown, opts: readonly T[]) => (opts.includes(v as T) ? (v as T) : undefined);

function clean<T extends object>(o: T): T | null {
  const out = Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined)) as T;
  return Object.keys(out).length ? out : null;
}

export function sanitizePart(raw: unknown): PartStyle | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  return clean<PartStyle>({
    font: isFontName(r.font) ? r.font : undefined,
    weight: num(r.weight, 100, 900) !== undefined ? Math.round(num(r.weight, 100, 900)! / 100) * 100 : undefined,
    italic: typeof r.italic === 'boolean' ? r.italic : undefined,
    caps: typeof r.caps === 'boolean' ? r.caps : undefined,
    color: isColor(r.color) ? r.color.toUpperCase() : undefined,
    fill: oneOf(r.fill, ['solid', 'outline', 'glass', 'gradient'] as const),
    color2: isColor(r.color2) ? r.color2.toUpperCase() : undefined,
    glow: isColor(r.glow) ? r.glow.toUpperCase() : undefined,
    glowSize: num(r.glowSize, 0, 60),
    shadow: num(r.shadow, 0, 100),
    background: isColor(r.background) ? r.background.toUpperCase() : undefined,
    bgOpacity: num(r.bgOpacity, 0, 100),
    borderColor: isColor(r.borderColor) ? r.borderColor.toUpperCase() : undefined,
    borderOpacity: num(r.borderOpacity, 0, 100),
    borderWidth: num(r.borderWidth, 0, 8),
    radius: num(r.radius, 0, 60),
    blur: num(r.blur, 0, 40),
    thickness: num(r.thickness, 2, 40),
    hexFill: oneOf(r.hexFill, ['none', 'solid', 'glass'] as const),
    fillColor: isColor(r.fillColor) ? r.fillColor.toUpperCase() : undefined,
    motion: oneOf(r.motion, ['float', 'drift', 'spin', 'still'] as const),
    speed: num(r.speed, 10, 400),
    clickSpin: typeof r.clickSpin === 'boolean' ? r.clickSpin : undefined,
  });
}

export function sanitizeParts(raw: unknown): Record<string, PartStyle> | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const out: Record<string, PartStyle> = {};
  for (const [id, v] of Object.entries(raw as Record<string, unknown>)) {
    if (!PART_BY_ID.has(id)) continue;
    const p = sanitizePart(v);
    if (p) out[id] = p;
  }
  return Object.keys(out).length ? out : undefined;
}

export function sanitizePiece(raw: unknown): PieceSettings | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  return clean<PieceSettings>({
    on: typeof r.on === 'boolean' ? r.on : undefined,
    color: isColor(r.color) ? r.color.toUpperCase() : undefined,
    color2: isColor(r.color2) ? r.color2.toUpperCase() : undefined,
    color3: isColor(r.color3) ? r.color3.toUpperCase() : undefined,
    opacity: num(r.opacity, 0, 100),
    strength: num(r.strength, 0, 300),
    size: num(r.size, 0, 200),
    fade: num(r.fade, 30, 100),
    focus: oneOf(r.focus, ['right', 'center'] as const),
    dot: num(r.dot, 1, 20),
    spacing: num(r.spacing, 2, 40),
    speed: num(r.speed, 5, 400),
    big: typeof r.big === 'boolean' ? r.big : undefined,
  });
}

/** Keeps only piece settings that differ from the base's defaults. */
export function pieceOverrides(base: BaseVersion, raw: unknown): Partial<Record<PieceId, PieceSettings>> | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const defaults = pieceDefaults(base);
  const out: Partial<Record<PieceId, PieceSettings>> = {};
  for (const id of PIECE_IDS) {
    const p = sanitizePiece((raw as Record<string, unknown>)[id]);
    if (!p) continue;
    const diff = clean<PieceSettings>(
      Object.fromEntries(Object.entries(p).filter(([k, v]) => defaults[id][k as keyof PieceSettings] !== v)) as PieceSettings,
    );
    if (diff) out[id] = diff;
  }
  return Object.keys(out).length ? out : undefined;
}

export function resolvePieces(base: BaseVersion, overrides?: Partial<Record<PieceId, PieceSettings>>): Record<PieceId, PieceSettings> {
  const d = pieceDefaults(base);
  if (base === '0.9') return d; // the beta can't be edited
  return Object.fromEntries(PIECE_IDS.map((id) => [id, { ...d[id], ...(overrides?.[id] ?? {}) }])) as Record<PieceId, PieceSettings>;
}

/** Font weights to load per Google Font family, e.g. { "Lobster": "400" }. */
export function sanitizeFontWeights(raw: unknown): Record<string, string> | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const out: Record<string, string> = {};
  for (const [family, w] of Object.entries(raw as Record<string, unknown>)) {
    if (isFontName(family) && typeof w === 'string' && /^[1-9]00(;[1-9]00){0,8}$/.test(w)) out[family] = w;
  }
  return Object.keys(out).length ? out : undefined;
}

// ── CSS ──────────────────────────────────────────────────────────────────────

export function rgba(hex: string, percent: number): string {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${Math.round(Math.max(0, Math.min(100, percent))) / 100})`;
}

/** CSS for text-like parts (text and buttons). Hexagon settings are applied in
 * the hero itself. `buttonFill` gives a button's color when the part has none. */
export function partCss(scope: string, parts: Record<string, PartStyle> | undefined, fontStack: (name: string) => string, themeText: string, buttonFill: (id: string) => string): string {
  if (!parts) return '';
  const rules: string[] = [];
  for (const [id, p] of Object.entries(parts)) {
    const def = PART_BY_ID.get(id);
    if (!def || def.kind === 'hexagon') continue;
    const sel = `${scope} [data-part="${id}"]`;
    const d: string[] = [];
    const add = (prop: string, value: string) => d.push(`${prop}: ${value} !important;`);
    if (def.kind === 'icon') {
      if (p.color) add('stroke', p.color);
      if (p.thickness) add('stroke-width', String(p.thickness));
      if (p.hexFill) add('fill', p.hexFill === 'solid' ? p.fillColor ?? p.color ?? 'currentColor' : p.hexFill === 'glass' ? 'rgba(255, 255, 255, 0.2)' : 'none');
      if (d.length) rules.push(`${sel} polygon { ${d.join(' ')} }`);
      continue;
    }
    if (def.kind === 'stars') {
      if (p.color) rules.push(`${sel} .star-on { color: ${p.color} !important; }`);
      if (p.color2) rules.push(`${sel} .star-off { color: ${p.color2} !important; }`);
      continue;
    }
    if (def.kind === 'box') {
      if (p.background) {
        add('background', rgba(p.background, p.bgOpacity ?? 100));
      }
      if (p.borderColor) {
        add('border-color', rgba(p.borderColor, p.borderOpacity ?? 100));
        add('border-style', 'solid');
      }
      if (p.borderWidth !== undefined) add('border-width', `${p.borderWidth}px`);
      if (p.radius !== undefined) add('border-radius', `${p.radius}px`);
      if (p.blur !== undefined) {
        add('backdrop-filter', p.blur ? `blur(${p.blur}px)` : 'none');
        add('-webkit-backdrop-filter', p.blur ? `blur(${p.blur}px)` : 'none');
      }
      if (p.shadow !== undefined) add('box-shadow', p.shadow ? `0 ${Math.round(p.shadow / 6)}px ${Math.round(p.shadow / 2)}px rgba(0,0,0,${(p.shadow / 200).toFixed(2)})` : 'none');
      if (d.length) rules.push(`${sel} { ${d.join(' ')} }`);
      continue;
    }
    if (p.font) add('font-family', fontStack(p.font));
    if (p.weight) add('font-weight', String(p.weight));
    if (p.italic !== undefined) add('font-style', p.italic ? 'italic' : 'normal');
    if (p.caps !== undefined) add('text-transform', p.caps ? 'uppercase' : 'none');
    if (def.kind === 'button' && p.background) {
      add('background', p.background);
      add('backdrop-filter', 'none');
    }
    const fill = p.fill ?? (p.color ? 'solid' : undefined);
    const color = p.color ?? themeText;
    // Patterned letters are a background cut to the shape of the text. A button
    // needs a second, uncut layer under it, or its own color disappears.
    const patterned = (pattern: string) => {
      if (def.kind !== 'button') {
        add('background-image', pattern);
        add('-webkit-background-clip', 'text');
        add('background-clip', 'text');
        return;
      }
      const under = p.background ?? buttonFill(id);
      const layers = pattern.split(/, (?=linear-gradient)/).length;
      const clip = `${'text, '.repeat(layers)}border-box`;
      add('background', `${pattern}, linear-gradient(${under}, ${under})`);
      add('-webkit-background-clip', clip);
      add('background-clip', clip);
    };
    if (fill === 'solid') {
      add('color', color);
      add('-webkit-text-fill-color', color);
      add('-webkit-text-stroke', '0');
      if (def.kind === 'text') add('background', 'none');
    } else if (fill === 'outline') {
      add('color', 'transparent');
      add('-webkit-text-fill-color', 'transparent');
      add('-webkit-text-stroke', `2px ${color}`);
      if (def.kind === 'text') add('background', 'none');
    } else if (fill === 'glass') {
      add('color', 'transparent');
      add('-webkit-text-fill-color', 'transparent');
      add('-webkit-text-stroke', `1.5px ${rgba(color, 80)}`);
      patterned(`radial-gradient(80% 50% at 25% 8%, rgba(255,255,255,0.85) 0%, rgba(255,255,255,0) 60%), linear-gradient(175deg, ${rgba(color, 42)} 0%, ${rgba(color, 10)} 40%, ${rgba(color, 18)} 70%, ${rgba(color, 40)} 100%)`);
    } else if (fill === 'gradient') {
      add('color', 'transparent');
      add('-webkit-text-fill-color', 'transparent');
      add('-webkit-text-stroke', '0');
      patterned(`linear-gradient(135deg, ${color} 0%, ${p.color2 ?? color} 100%)`);
    }
    const filters: string[] = [];
    if (p.glow && (p.glowSize ?? 12) > 0) filters.push(`drop-shadow(0 0 ${p.glowSize ?? 12}px ${p.glow})`);
    if (p.shadow) filters.push(`drop-shadow(0 ${Math.round(p.shadow / 8)}px ${Math.round(p.shadow / 4)}px rgba(0,0,0,${(p.shadow / 100).toFixed(2)}))`);
    if (p.glow !== undefined || p.shadow !== undefined) add('filter', filters.length ? filters.join(' ') : 'none');
    if (d.length) rules.push(`${sel} { ${d.join(' ')} }`);
  }
  return rules.join('\n');
}
