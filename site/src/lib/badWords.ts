// Bad-word filter for public forms (reviews, waiting list, suggestions, ...).
//
// Text is normalized before checking, so disguised words are caught:
//   fancy Unicode letters (𝐟𝐮𝐜𝐤, ｆｕｃｋ, ⓕⓤⓒⓚ)  → plain letters
//   accents and "squiggly" marks (fück, z̴a̷l̶g̸o)  → removed
//   lookalikes from other alphabets (Cyrillic fսck) → Latin letters
//   leetspeak (sh1t, b!tch, @ss, $hit)            → letters
//   separators and spacing (f.u.c.k, f u c k)     → joined
//   stretched letters (fuuuuck)                   → matched
//
// Each banned word is matched either as a whole word (so "ass" doesn't block
// "class") or anywhere inside words (so "fuck" also blocks "fucking").
// The list is stored in product_states row "banned_words" and edited from the
// admin menu; DEFAULT_BANNED_WORDS is used until (or if) that row exists.
//
// This runs in the browser only, so it stops normal visitors, not someone
// calling the database directly.

export interface BannedWord {
  word: string;
  /** true: also block inside longer words. false: whole words only. */
  anywhere: boolean;
}

const w = (word: string, anywhere: boolean): BannedWord => ({ word, anywhere });

export const DEFAULT_BANNED_WORDS: BannedWord[] = [
  w('fuck', true), w('shit', true), w('bitch', true), w('cunt', true), w('nigger', true),
  w('nigga', true), w('faggot', true), w('whore', true), w('slut', true), w('pussy', true),
  w('bastard', true), w('motherfucker', true), w('asshole', true), w('dumbass', true),
  w('jackass', true), w('dipshit', true), w('bullshit', true), w('horseshit', true),
  w('shithead', true), w('fuckhead', true), w('retard', true), w('bollocks', true),
  w('clitoris', true), w('blowjob', true), w('handjob', true), w('blow job', true),
  w('hand job', true), w('epstein', true), w('lgbt', true), w('diddy', true), w('baby oil', true),
  w('ass', false), w('dick', false), w('cock', false), w('damn', false), w('hell', false),
  w('crap', false), w('piss', false), w('twat', false), w('wank', false), w('arse', false),
  w('prick', false), w('clit', false), w('chink', false), w('anus', false), w('anal', false),
  w('gay', false), w('fag', false), w('big back', false), w('trump', false),
];

// ── Normalization ────────────────────────────────────────────────────────────

/** Lookalike letters from other alphabets and styles, mapped to Latin. */
const CONFUSABLES: Record<string, string> = {
  // Cyrillic
  'а': 'a', 'в': 'b', 'г': 'r', 'д': 'd', 'е': 'e', 'ё': 'e', 'к': 'k', 'м': 'm', 'н': 'h',
  'о': 'o', 'п': 'n', 'р': 'p', 'с': 'c', 'т': 't', 'у': 'y', 'х': 'x', 'ь': 'b', 'ѕ': 's',
  'і': 'i', 'ї': 'i', 'ј': 'j', 'ԁ': 'd', 'ԛ': 'q', 'ԝ': 'w', 'ү': 'y', 'һ': 'h', 'ӏ': 'l',
  // Greek
  'α': 'a', 'β': 'b', 'γ': 'y', 'δ': 'd', 'ε': 'e', 'η': 'n', 'ι': 'i', 'κ': 'k', 'μ': 'u',
  'ν': 'v', 'ο': 'o', 'ρ': 'p', 'σ': 'o', 'ς': 'c', 'τ': 't', 'υ': 'u', 'χ': 'x', 'ω': 'w',
  // Armenian
  'ս': 'u', 'ո': 'n', 'օ': 'o', 'ց': 'g', 'հ': 'h', 'զ': 'q',
  // Latin variants and small capitals
  'ı': 'i', 'ł': 'l', 'ø': 'o', 'đ': 'd', 'ħ': 'h', 'ŧ': 't', 'ƒ': 'f', 'ß': 'ss', 'æ': 'ae',
  'œ': 'oe', 'þ': 'p', 'ɑ': 'a', 'ɡ': 'g', 'ɩ': 'i', 'ʋ': 'u', 'ɢ': 'g', 'ɴ': 'n', 'ʀ': 'r',
  'ᴀ': 'a', 'ʙ': 'b', 'ᴄ': 'c', 'ᴅ': 'd', 'ᴇ': 'e', 'ꜰ': 'f', 'ʜ': 'h', 'ɪ': 'i', 'ᴊ': 'j',
  'ᴋ': 'k', 'ʟ': 'l', 'ᴍ': 'm', 'ᴏ': 'o', 'ᴘ': 'p', 'ǫ': 'q', 'ꜱ': 's', 'ᴛ': 't', 'ᴜ': 'u',
  'ᴠ': 'v', 'ᴡ': 'w', 'ʏ': 'y', 'ᴢ': 'z',
  // Symbols that read as letters
  '€': 'e', '¢': 'c', '¡': 'i',
};

/** Leetspeak. 1, ! and | can stand for i or l, so both readings are checked. */
const LEET: Record<string, string> = {
  '0': 'o', '3': 'e', '4': 'a', '@': 'a', '5': 's', '$': 's', '7': 't', '+': 't', '8': 'b', '9': 'g',
};

/** Reads 1, ! and | as `letter` only between letters ("b!tch", "sh1t"), so
 * ordinary punctuation ("ass!") is still punctuation. */
function readAmbiguousAs(s: string, letter: 'i' | 'l'): string {
  return s.replace(/([a-z])([1!|]+)(?=[a-z])/g, (_m, before: string, run: string) => before + letter.repeat(run.length));
}

/** Lowercase text with fancy letters, accents, lookalikes and invisible characters undone. */
function baseNormalize(text: string): string {
  let s = text.normalize('NFKC').toLowerCase();
  // Regional indicator letters (🇦-🇿) → a-z
  s = s.replace(/[\u{1F1E6}-\u{1F1FF}]/gu, (c) => String.fromCharCode(97 + (c.codePointAt(0)! - 0x1f1e6)));
  // Accents and stacked "zalgo" marks
  s = s.normalize('NFD').replace(/\p{M}/gu, '');
  // Zero-width and other invisible characters
  s = s.replace(/[\p{Cf}]/gu, '');
  return Array.from(s, (c) => CONFUSABLES[c] ?? LEET[c] ?? c).join('');
}

/** Words of letters only. Runs of 1-2 letter pieces ("f u c k", "fu ck") are
 * also joined, to catch words spelled out with spaces. */
function tokens(normalized: string): string[] {
  // Contractions aren't words of their own: "he'll" is "he", not "hell".
  const raw = normalized.replace(/[a-z]['’‘`](ll|re|ve|d|s|t|m)(?![a-z])/g, (m) => m[0]).split(/\s+/);
  const words = raw.map((t) => t.replace(/[^a-z]/g, '')).filter(Boolean);
  const out = [...words];
  // Also the letter pieces of words with numbers or symbols stuck on ("trump2024", "my-ass")
  for (const t of raw) {
    const pieces = t.split(/[^a-z]+/).filter(Boolean);
    if (pieces.length > 1) out.push(...pieces.filter((piece) => piece.length > 2));
  }
  let run: string[] = [];
  const flush = () => {
    if (run.length > 1) out.push(run.join(''));
    run = [];
  };
  for (const t of words) {
    if (t.length <= 2) run.push(t);
    else flush();
  }
  flush();
  return out;
}

/** The token lists to check: one with 1/!/| read as "i", one as "l". */
function textVariants(text: string): string[][] {
  const base = baseNormalize(text);
  const variants = [tokens(readAmbiguousAs(base, 'i')), tokens(readAmbiguousAs(base, 'l'))];
  // A star between letters hides a vowel ("f*ck", "tr*mp")
  if (/[a-z]\*+(?=[a-z])/.test(base)) {
    for (const vowel of 'aeiou') variants.push(tokens(readAmbiguousAs(base.replace(/([a-z])\*+(?=[a-z])/g, `$1${vowel}`), 'i')));
  }
  return variants;
}

/** A banned word in comparable form: its letters, per word of a phrase. */
export function normalizeBannedWord(word: string): string[] {
  return readAmbiguousAs(baseNormalize(word), 'i')
    .split(/[\s-]+/)
    .map((p) => p.replace(/[^a-z]/g, ''))
    .filter(Boolean);
}

/** Pattern where each letter may be stretched: "ass" → a+s{2,} ("assss" yes, "as" no). */
function stretchPattern(letters: string): string {
  return (letters.match(/(.)\1*/g) ?? []).map((run) => `${run[0]}{${run.length},}`).join('');
}

interface Matcher {
  word: string;
  test: (tokenLists: string[][]) => boolean;
}

function buildMatcher(entry: BannedWord): Matcher | null {
  const parts = normalizeBannedWord(entry.word);
  if (!parts.length) return null;
  const joined = parts.join('');
  const single = entry.anywhere
    ? new RegExp(stretchPattern(joined))
    : new RegExp(`^${stretchPattern(joined)}(?:e?s)?$`);
  const partPatterns = parts.map((p, i) => new RegExp(`^${stretchPattern(p)}${i === parts.length - 1 ? '(?:e?s)?' : ''}$`));
  return {
    word: entry.word,
    test: (lists) =>
      lists.some((toks) => {
        // The whole word or phrase written as one token ("bigback", "big-back")
        if (toks.some((t) => single.test(t))) return true;
        // A phrase written as separate words ("big back")
        if (parts.length > 1) {
          for (let i = 0; i + parts.length <= toks.length; i++) {
            if (partPatterns.every((re, j) => re.test(toks[i + j]))) return true;
          }
        }
        return false;
      }),
  };
}

// ── The list in use ──────────────────────────────────────────────────────────

let current: BannedWord[] = DEFAULT_BANNED_WORDS;
let matchers: Matcher[] = DEFAULT_BANNED_WORDS.map(buildMatcher).filter((m): m is Matcher => !!m);

export const BANNED_WORDS_ROW_ID = 'banned_words';

/** Turns stored data into a clean list; null if it isn't a list at all. */
export function parseBannedWords(raw: unknown): BannedWord[] | null {
  if (!Array.isArray(raw)) return null;
  const seen = new Set<string>();
  const out: BannedWord[] = [];
  for (const item of raw) {
    const word = typeof item?.word === 'string' ? item.word.trim().toLowerCase().slice(0, 60) : '';
    if (!word || !normalizeBannedWord(word).length || seen.has(word)) continue;
    seen.add(word);
    out.push({ word, anywhere: item.anywhere === true });
  }
  return out;
}

export function setBannedWords(list: BannedWord[]) {
  current = list;
  matchers = list.map(buildMatcher).filter((m): m is Matcher => !!m);
}

export function getBannedWords(): BannedWord[] {
  return current;
}

let loadStarted = false;

/** Fetches the admin-edited list once per page. Until it arrives, the default list is used. */
export function loadBannedWords(): Promise<void> {
  if (typeof window === 'undefined') return Promise.resolve();
  if (loadStarted) return loadPromise;
  loadStarted = true;
  loadPromise = import('@/lib/supabase/client')
    .then(async ({ createClient }) => {
      const { data, error } = await createClient()
        .from('product_states')
        .select('values')
        .eq('id', BANNED_WORDS_ROW_ID)
        .maybeSingle();
      if (error || !data?.values?.[0]) return;
      const list = parseBannedWords(JSON.parse(data.values[0]));
      if (list) setBannedWords(list);
    })
    .catch(() => {});
  return loadPromise;
}
let loadPromise: Promise<void> = Promise.resolve();

/** The banned word found in the text (as written in the list), or null. */
export function findBannedWord(text: string, list?: BannedWord[]): string | null {
  if (!text) return null;
  if (!list) loadBannedWords();
  const use = list ? list.map(buildMatcher).filter((m): m is Matcher => !!m) : matchers;
  const variants = textVariants(text);
  return use.find((m) => m.test(variants))?.word ?? null;
}

export function containsNaughtyWord(text: string): boolean {
  return findBannedWord(text) !== null;
}
