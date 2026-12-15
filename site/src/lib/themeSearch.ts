// The theme editor's search box: finds parts, whole-site settings, decorations
// and words by what they're called or what they say.

import { PART_DEFS, PieceId, PIECES } from '@/lib/themeParts';
import { WORD_DEFS } from '@/lib/themeWords';

export type SearchTarget =
  | { kind: 'part'; id: string }
  | { kind: 'piece'; id: PieceId }
  | { kind: 'setting'; key: string; place: 'easy' | 'pieces' | 'Colors' | 'Fonts' | 'Effects' | 'Shape' | 'Icon' }
  | { kind: 'word'; id: string };

export interface SearchResult {
  target: SearchTarget;
  label: string;
  where: string;
}

interface Entry extends SearchResult {
  /** Extra words it can be found by. */
  also: string;
}

const site = (key: string, place: 'Colors' | 'Fonts' | 'Effects' | 'Shape' | 'Icon', label: string, also: string): Entry => ({
  target: { kind: 'setting', key, place },
  label,
  where: 'Whole site',
  also,
});

const SETTINGS: Entry[] = [
  site('background', 'Colors', 'Background color', 'page behind'),
  site('header', 'Colors', 'Header and footer color', 'top bar bottom bar menu'),
  site('surface', 'Colors', 'Box color', 'cards boxes popup panel'),
  site('text', 'Colors', 'Text color', 'writing words letters titles'),
  site('textDim', 'Colors', 'Faded text color', 'gray grey light writing small notes descriptions'),
  site('accent', 'Colors', 'Button color', 'buttons main'),
  site('accentText', 'Colors', 'Button text color', 'buttons words letters'),
  site('highlight', 'Colors', 'Highlight color', 'accent labels badges purple'),
  site('border', 'Colors', 'Border color', 'lines outline edges'),
  site('fontHeading', 'Fonts', 'Heading font', 'letters style titles big'),
  site('fontBody', 'Fonts', 'Text font', 'letters style writing'),
  site('fontMono', 'Fonts', 'Small label font', 'letters style tags'),
  site('textSize', 'Fonts', 'Text size', 'bigger smaller letters writing'),
  site('surfaceOpacity', 'Effects', 'See-through boxes', 'opacity glass transparent cards solid'),
  site('headerOpacity', 'Effects', 'See-through header and footer', 'opacity glass transparent top bar bottom bar solid'),
  site('borderOpacity', 'Effects', 'See-through borders', 'opacity lines faint strong'),
  site('blur', 'Effects', 'Frosted glass', 'blur blurry'),
  site('radius', 'Shape', 'Box corners', 'round square rounded cards'),
  site('buttonRadius', 'Shape', 'Button corners', 'round square rounded pill buttons'),
  site('borderWidth', 'Shape', 'Box borders', 'thick thin lines outline'),
  site('appIcon', 'Icon', 'App icon', 'home screen phone logo add to home screen favicon picture'),
  { target: { kind: 'setting', key: 'presets', place: 'easy' }, label: 'Ready-made colors', where: 'Easy', also: 'looks preset palette themes whole look' },
  { target: { kind: 'setting', key: 'oneColor', place: 'easy' }, label: 'Build from one color', where: 'Easy', also: 'make my colors palette dark light' },
  { target: { kind: 'setting', key: 'blobs', place: 'pieces' }, label: 'Floating color blobs', where: 'Pieces', also: 'spots bubbles background moving animation brightness speed' },
  { target: { kind: 'setting', key: 'grain', place: 'pieces' }, label: 'Grain', where: 'Pieces', also: 'texture speckled noise old photo' },
];

/** What people might look for that isn't in a part's own name. */
const PART_ALSO: Record<string, string> = {
  text: 'color font size letters words glow',
  box: 'color background border corners opacity',
  button: 'color font corners glow words',
  hexagon: 'color thickness fill movement spin float drift animation glass effects shape logo',
  icon: 'color thickness fill outline',
  stars: 'color rating',
};

const ENTRIES: Entry[] = [
  ...PART_DEFS.map((d): Entry => ({ target: { kind: 'part', id: d.id }, label: d.label, where: d.area, also: `${d.help} ${PART_ALSO[d.kind] ?? ''}` })),
  ...SETTINGS,
  ...PIECES.map((p): Entry => ({ target: { kind: 'piece', id: p.id }, label: p.name, where: 'Pieces', also: `${p.help} decoration` })),
];

const tidy = (s: string) => s.toLowerCase().replace(/colour/g, 'color').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

/** Best matches first. `words` are the theme's own changed words, so people can
 * search for what the page says now as well as what it said originally. */
export function searchSettings(query: string, words: Record<string, string> = {}, max = 12): SearchResult[] {
  const q = tidy(query);
  if (!q) return [];
  const terms = q.split(' ');
  const wordEntries = WORD_DEFS.map((d): Entry => ({
    target: { kind: 'word', id: d.id },
    label: `Words: “${words[d.id] ?? d.default}”`,
    where: d.area,
    also: `${d.label} ${d.default}`,
  }));
  // An "s" on the end shouldn't matter: "buttons" finds "button"
  const has = (text: string, term: string) => text.includes(term) || (term.length > 3 && term.endsWith('s') && text.includes(term.slice(0, -1)));
  return [...ENTRIES, ...wordEntries]
    .map((e, order) => {
      const label = tidy(e.label);
      const all = `${label} ${tidy(e.where)} ${tidy(e.also)}`;
      if (!terms.every((t) => has(all, t))) return null;
      const inLabel = terms.filter((t) => has(label, t)).length;
      const score = (label.startsWith(q) ? 4 : 0) + (inLabel === terms.length ? 3 : 0) + inLabel / terms.length;
      return { e, score, order };
    })
    .filter((x): x is { e: Entry; score: number; order: number } => !!x)
    .sort((a, b) => b.score - a.score || a.order - b.order)
    .slice(0, max)
    .map(({ e }) => ({ target: e.target, label: e.label, where: e.where }));
}
