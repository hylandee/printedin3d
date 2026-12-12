// Fixed site words a theme can change, e.g. "3D" → "4D" or "The Stuff" →
// "The Shop". Only changed words are stored, and they're shown as plain text.

export interface WordDef {
  id: string;
  area: string;
  label: string;
  default: string;
  /** The part (see themeParts) these words belong to, to edit them together. */
  part?: string;
  help?: string;
}

export const WORD_DEFS: WordDef[] = [
  { id: 'hero.title1', area: 'Homepage top', label: 'Big title, top word', default: '3D', part: 'hero.title1' },
  { id: 'hero.title2', area: 'Homepage top', label: 'Big title, bottom word', default: 'Things', part: 'hero.title2' },
  { id: 'hero.madeBy', area: 'Homepage top', label: 'Line next to the button', default: 'Made by Silas', part: 'hero.madeBy' },
  { id: 'hero.button', area: 'Homepage top', label: 'Main button', default: 'Browse Products', part: 'hero.button' },

  { id: 'header.name', area: 'Top bar', label: 'Site name', default: 'Printed In 3D', part: 'header.name' },
  { id: 'nav.home', area: 'Top bar', label: '“Home” link', default: 'Home', part: 'header.link', help: 'Also changes it in the bottom bar and on the products page.' },
  { id: 'nav.products', area: 'Top bar', label: '“Products” link', default: 'Products', part: 'header.link', help: 'Also changes it in the bottom bar and on the products page.' },
  { id: 'header.shop', area: 'Top bar', label: 'Top right button', default: 'Shop Now', part: 'header.shop' },

  { id: 'waitlist.label', area: 'Waiting list', label: 'Small line above the title', default: 'Live Queue', part: 'waitlist.label' },
  { id: 'waitlist.title', area: 'Waiting list', label: 'Title', default: 'Waiting List', part: 'waitlist.title' },
  { id: 'waitlist.count', area: 'Waiting list', label: 'How many people line', default: '{count} currently in queue. View a product and pick your color to join.', part: 'waitlist.count', help: 'Write {count} where the number of people should go (like “5 people”).' },
  { id: 'waitlist.loading', area: 'Waiting list', label: 'While the list loads', default: 'Loading waiting list…' },
  { id: 'waitlist.empty', area: 'Waiting list', label: 'When nobody is waiting', default: 'The waiting list is empty. View a product to reserve your spot.' },
  { id: 'waitlist.note', area: 'Waiting list', label: 'Note under the list', default: 'To join the list, view a product, pick your color, and confirm your order.', part: 'waitlist.note' },

  { id: 'reviews.button', area: 'Reviews', label: 'Review button', default: 'Leave a review', part: 'reviews.button' },
  { id: 'reviews.unverified', area: 'Reviews', label: 'Tag on unchecked reviews', default: 'unverified purchase', part: 'reviews.name', help: 'Shown on reviews from people who didn’t buy that item.' },

  { id: 'footer.name', area: 'Bottom bar', label: 'Site name', default: 'Printed In 3D', part: 'footer.name' },
  { id: 'footer.waitlist', area: 'Bottom bar', label: '“Waiting List” link', default: 'Waiting List', part: 'footer.link', help: '“Home” and “Products” are changed in the top bar.' },
  { id: 'footer.copy', area: 'Bottom bar', label: 'Copyright line', default: '© 2026 Printed In 3D · Privacy · Terms', part: 'footer.copy' },

  { id: 'products.label', area: 'Products page', label: 'Small line above the title', default: 'All Products', part: 'products.label' },
  { id: 'products.title', area: 'Products page', label: 'Title', default: 'The Stuff', part: 'products.title' },
  { id: 'products.details', area: 'Products page', label: '“Details” link on each product', default: 'Details', part: 'products.details' },
  { id: 'products.view', area: 'Products page', label: 'Button on each product', default: 'View', part: 'products.view' },
  { id: 'products.outOfStock', area: 'Products page', label: 'Sold-out message', default: 'Out of Stock', part: 'products.tagline' },
  { id: 'products.suggest', area: 'Products page', label: 'Suggestion button', default: 'Suggest a print', part: 'products.suggest' },

  { id: 'popup.buy', area: 'Ordering popup', label: 'Button on the first step', default: 'Buy', part: 'popup.button' },
  { id: 'popup.back', area: 'Ordering popup', label: 'Back link', default: '← Back', part: 'popup.back' },
  { id: 'popup.colorTitle', area: 'Ordering popup', label: 'Color step title', default: 'Choose Your Color', part: 'popup.title' },
  { id: 'popup.colorNote', area: 'Ordering popup', label: 'Color step note', default: 'Special colors are +$2', part: 'popup.text', help: 'This only changes the words. The real extra cost stays $2.' },
  { id: 'popup.next', area: 'Ordering popup', label: 'Next button', default: 'Next →', part: 'popup.button' },
  { id: 'popup.priceTitle', area: 'Ordering popup', label: 'Price step title', default: 'Are you willing to pay?', part: 'popup.title' },
  { id: 'popup.yes', area: 'Ordering popup', label: 'Yes button', default: 'Yes', part: 'popup.button' },
  { id: 'popup.no', area: 'Ordering popup', label: 'No button', default: 'No', part: 'popup.no' },
  { id: 'popup.nameTitle', area: 'Ordering popup', label: 'Name step title', default: 'Join the Waiting List', part: 'popup.title' },
  { id: 'popup.nameNote', area: 'Ordering popup', label: 'Name step note', default: 'Enter your name to reserve your spot.', part: 'popup.text' },
  { id: 'popup.add', area: 'Ordering popup', label: 'Button that joins the list', default: 'Add Me to the List', part: 'popup.button' },
  { id: 'popup.doneTitle', area: 'Ordering popup', label: 'Finished title', default: 'You’re on the list!', part: 'popup.title' },
  { id: 'popup.doneButton', area: 'Ordering popup', label: 'Finished button', default: 'Back to Shop', part: 'popup.button' },
  { id: 'popup.noTitle', area: 'Ordering popup', label: 'Title after saying no', default: 'Come back when you’re ready', part: 'popup.title' },
  { id: 'popup.noButton', area: 'Ordering popup', label: 'Button after saying no', default: 'Back to Main Menu', part: 'popup.button' },
];

export const WORD_BY_ID = new Map(WORD_DEFS.map((w) => [w.id, w]));
export const WORD_MAX = 200;

/** Keeps known words that differ from the default; strips control characters. */
export function sanitizeWords(raw: unknown, keepEmpty = false): Record<string, string> | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const out: Record<string, string> = {};
  for (const [id, v] of Object.entries(raw as Record<string, unknown>)) {
    const def = WORD_BY_ID.get(id);
    if (!def || typeof v !== 'string') continue;
    // eslint-disable-next-line no-control-regex
    const text = v.replace(/[\u0000-\u001F\u007F]/g, ' ').slice(0, WORD_MAX);
    // Empty words only stay while someone is typing (they show the original).
    if ((keepEmpty || text.trim()) && text !== def.default) out[id] = text;
  }
  return Object.keys(out).length ? out : undefined;
}

/** The words to show for an id: the theme's version, or the original. */
export function wordFor(words: Record<string, string> | undefined, id: string): string {
  return words?.[id]?.trim() ? words[id] : WORD_BY_ID.get(id)?.default ?? '';
}
