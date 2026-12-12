// Theme CSS for panels that sit on top of the page: the order popup (view
// product, choose color, price, name), the review and suggestion forms, and
// the secret dot menu.
//
// These panels are written with fixed utility colors (bg-white, text-gray-500,
// bg-purple-600...), so this maps those classes to the theme's colors. Every
// text color is checked against the panel and nudged until it can be read, so
// the admin menu stays usable whatever a theme does.

import { contrast, legible, mix, readableOn } from '@/lib/colorMath';
import type { EditableBase, ResolvedTokens } from '@/lib/themes';

export interface PanelColors {
  panel: string;
  text: string;
  dim: string;
  highlight: string;
  /** Lines and edges. */
  line: string;
  /** Main buttons. */
  primary: string;
  primaryText: string;
}

/** The theme's colors as used on a solid panel. `panelChanged`: the background
 * or box color was changed; `accentChanged`: the button color was. */
export function panelColors(base: EditableBase, t: ResolvedTokens, panelChanged: boolean, accentChanged: boolean): PanelColors {
  // Boxes can be see-through, so a panel is the box color as it looks over the
  // page background. The original 1.0 popups are plain white.
  const panel = base === '1.0' && !panelChanged ? '#FFFFFF' : mix(t.background, t.surface, t.surfaceOpacity / 100);
  const text = legible(t.text, panel);
  // 1.2's own buttons are clear glass, which has no color to use here.
  const primary = base === '1.2' && !accentChanged ? t.highlight : t.accent;
  return {
    panel,
    text,
    dim: legible(t.textDim, panel, 3.5),
    highlight: legible(t.highlight, panel, 3.5),
    line: legible(mix(panel, t.border, Math.max(t.borderOpacity, 25) / 100), panel, 1.25),
    primary,
    primaryText: contrast(t.accentText, primary) >= 3.5 ? t.accentText : readableOn(primary),
  };
}

/** Rules for everything inside the panel matched by `root`. */
export function panelCss(root: string, c: PanelColors): string[] {
  const css: string[] = [];
  const rule = (selectors: string[], body: string) => css.push(`${selectors.map((s) => `${root} ${s}`).join(', ')} { ${body} }`);
  const color = (v: string) => `color: ${v} !important;`;
  const bg = (v: string) => `background: ${v} !important;`;
  const shade = (amount: number) => mix(c.panel, c.text, amount);
  const tile = shade(0.07);
  const tile2 = shade(0.14);
  const tint = mix(c.panel, c.highlight, 0.2);
  const red = legible('#EF4444', c.panel, 3.5);
  const green = legible('#22A55B', c.panel, 3.5);
  const amber = legible('#E08A00', c.panel, 3.5);
  const primaryDark = mix(c.primary, '#000000', 0.14);

  // Text with no color of its own follows the panel (the 1.2 base forces white)
  rule([':where(p, span, label, strong):where(:not([style*="color"]):not([class*="bg-"]))'], 'color: inherit !important;');
  rule(['h1', 'h2', 'h3'], `${color(c.text)} -webkit-text-fill-color: ${c.text} !important; background-image: none !important;`);

  // Surfaces (text classes further down override their text color)
  rule(['.bg-white', '.bg-white\\/60', '.bg-gray-50', '.bg-amber-50', '.bg-yellow-50', '.modal-spec-card', '.product-img-wrap'], `${bg(tile)} ${color(c.text)} border-color: ${c.line} !important;`);
  rule(['.bg-gray-100', '.bg-gray-200', '.bg-gray-300', '.bg-amber-100', '.bg-amber-200'], `${bg(tile2)} ${color(c.text)} border-color: ${c.line} !important;`);
  rule(['.bg-purple-50', '.bg-purple-100', '.bg-purple-200', '.bg-hex-dark\\/5'], `${bg(tint)}`);
  rule(['.bg-red-50'], bg(mix(c.panel, red, 0.16)));
  rule(['.bg-green-50', '.bg-green-100'], bg(mix(c.panel, green, 0.16)));
  rule(['.bg-black\\/10'], bg(tile2));

  // Lines
  rule(['.border-gray-100', '.border-gray-200', '.border-gray-300', '.border-purple-100', '.border-purple-200', '.border-purple-300', '.border-amber-200', '.border-amber-300'], `border-color: ${c.line} !important;`);
  rule(['.border-hex-dark', '.border-hex-purple', '.border-purple-400', '.border-purple-500', '.border-purple-600', '.border-amber-400', '.border-amber-500'], `border-color: ${c.highlight} !important;`);

  // Text
  rule(['.text-hex-dark', '.text-black', '.text-gray-900', '.text-gray-800', '.text-gray-700', '.text-gray-600', 'button[aria-label="Close"]', '.modal-spec-card p:last-child'], color(c.text));
  rule(['.text-hex-muted', '.text-hex-mid', '.text-gray-500', '.text-gray-400', '.text-gray-300', '.modal-spec-card p:first-child'], color(c.dim));
  rule(['.text-hex-purple', '.text-purple-500', '.text-purple-600', '.text-purple-700', '.text-purple-800'], color(c.highlight));
  rule(['.text-red-400', '.text-red-500', '.text-red-600'], color(red));
  rule(['.text-green-600', '.text-green-700', '.text-green-800'], color(green));
  rule(['.text-amber-400', '.text-amber-500', '.text-amber-600', '.text-amber-700', '.text-amber-800', '.text-amber-900', '.text-yellow-500'], color(amber));
  rule(['.text-white'], color('#FFFFFF'));
  // Product badges keep their own colors
  rule(['.rounded-full[class*="bg-"].text-hex-dark'], color('#1A1A1A'));
  rule(['nav[aria-label="Breadcrumb"] span'], color(c.text));
  rule(['nav[aria-label="Breadcrumb"] button'], color(c.highlight));

  // Pointing at things
  rule(['.hover\\:bg-purple-50:hover', '.hover\\:bg-purple-100:hover', '.hover\\:bg-purple-200:hover', '.hover\\:bg-amber-100:hover'], bg(tint));
  rule(['.hover\\:bg-white:hover', '.hover\\:bg-gray-50:hover', '.hover\\:bg-gray-200:hover', '.hover\\:bg-red-50:hover', '.hover\\:bg-green-50:hover'], bg(shade(0.2)));
  rule(['.hover\\:border-gray-200:hover', '.hover\\:border-purple-300:hover', '.hover\\:border-purple-400:hover', '.hover\\:border-amber-300:hover'], `border-color: ${c.highlight} !important;`);
  rule(['.hover\\:text-purple-700:hover', '.hover\\:text-purple-800:hover'], color(c.highlight));
  rule(['.hover\\:text-gray-600:hover', '.hover\\:text-gray-700:hover', '.hover\\:text-hex-dark:hover'], color(c.text));

  // Main buttons
  const primary = ['.bg-purple-600', 'button.bg-amber-500.text-white'];
  rule(primary, `${bg(c.primary)} ${color(c.primaryText)} border-color: ${c.primary} !important;`);
  rule(primary.map((s) => `${s} *`), color(c.primaryText));
  rule(primary.map((s) => `button${s.replace('button', '')}:hover`), bg(primaryDark));

  // Fields
  const field = ['input:where(:not([type="range"]):not([type="checkbox"]):not([type="radio"]):not([type="file"]):not([type="color"]))', 'textarea', 'select'];
  rule(field, `${bg(tile)} ${color(c.text)} -webkit-text-fill-color: ${c.text} !important; border-color: ${c.line} !important;`);
  rule(field.map((s) => `${s}:focus`), `border-color: ${c.highlight} !important;`);
  rule(field.slice(0, 2).map((s) => `${s}::placeholder`), `${color(c.dim)} -webkit-text-fill-color: ${c.dim} !important;`);
  rule(['select option'], `${bg(tile)} ${color(c.text)}`);
  rule(['.accent-purple-600'], `accent-color: ${c.highlight} !important;`);
  return css;
}
