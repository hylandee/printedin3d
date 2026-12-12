// The filament colors customers can order, and how an order's colors are saved,
// shown and priced. Used by the shop, the waiting list and the admin menu.

export interface ColorOption {
  name: string;
  /** Any CSS background: a hex color or a gradient. */
  hex: string;
  upcharge: number;
}

export const COLOR_OPTIONS: ColorOption[] = [
  { name: 'Red', hex: '#E53E3E', upcharge: 0 },
  { name: 'Blue', hex: '#3182CE', upcharge: 0 },
  { name: 'Orange', hex: '#DD6B20', upcharge: 0 },
  { name: 'Green', hex: '#38A169', upcharge: 0 },
  { name: 'Purple', hex: '#805AD5', upcharge: 0 },
  { name: 'Pink', hex: '#F9A8D4', upcharge: 0 },
  { name: 'White', hex: '#E2E8F0', upcharge: 0 },
  { name: 'Black', hex: '#1A202C', upcharge: 0 },
  { name: 'Gray', hex: '#718096', upcharge: 0 },
  { name: 'Beige', hex: '#edd2bd', upcharge: 0 },
  { name: 'Purple Fade', hex: 'linear-gradient(135deg, #6366F1, #EC4899)', upcharge: 2 },
  { name: 'Gold', hex: '#D4AF37', upcharge: 2 },
  { name: 'Galactic', hex: '#0D9488', upcharge: 2 },
  { name: 'Glow', hex: '#CCFFCC', upcharge: 2 },
  { name: 'Clear', hex: '#E8F4FD', upcharge: 2 },
  { name: 'Green Fade', hex: 'linear-gradient(135deg, #4ab60fff, #964B00)', upcharge: 2 },
  { name: 'Gold Fade', hex: 'linear-gradient(135deg, #D4AF37, #EC4899)', upcharge: 2 },
  { name: 'Red Fade', hex: 'linear-gradient(135deg, #E53E3E, #000)', upcharge: 2 },
];

const BY_NAME = new Map(COLOR_OPTIONS.map((c) => [c.name, c]));

/** The waiting_list insert policy rejects color_hex values longer than this. */
const MAX_STORED_HEX = 20;

/** What to save in color_hex: the color itself, or for a gradient (too long for
 * the database rule) its first color. colorLook() restores the gradient from
 * the color's name when the order is shown. */
export function storedHex(hex: string): string {
  if (hex.length <= MAX_STORED_HEX) return hex;
  return hex.match(/#[0-9a-fA-F]{6}/)?.[0] ?? '#cccccc';
}

/** What to save for an item with several colors: one color per part, or just
 * the first when they don't all fit. The names are saved in full either way. */
export function storedHexes(hexes: string[]): string {
  const all = hexes.map(storedHex).join('|');
  return all.length <= MAX_STORED_HEX ? all : storedHex(hexes[0] ?? '');
}

/** The color names inside a saved color_name: "Gold", "Body: Gold" or
 * "Cone 1: Gold, Cone 2: Glow". */
function colorNames(saved: string | null | undefined): string[] {
  return (saved ?? '').split(', ').map((part) => part.slice(part.lastIndexOf(':') + 1).trim()).filter(Boolean);
}

/** How a saved color looks, by its name. Several colors together, and unknown
 * names, use the saved value. */
export function colorLook(savedName: string | null | undefined, savedHex: string): string {
  const names = colorNames(savedName);
  return (names.length === 1 && BY_NAME.get(names[0])?.hex) || savedHex;
}

/** Extra cost of an order's colors, from its saved color names. */
export function colorsUpcharge(...savedNames: (string | null | undefined)[]): number {
  return savedNames.flatMap(colorNames).reduce((sum, n) => sum + (BY_NAME.get(n)?.upcharge ?? 0), 0);
}
