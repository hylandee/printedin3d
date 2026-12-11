'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { FONT_OPTIONS, fontStack } from '@/lib/themes';

/** [family, category (s/r/d/h/m), weights as digits e.g. "47" = 400 and 700] */
type FontEntry = [string, string, string];

const CATEGORY: Record<string, string> = { s: 'Sans', r: 'Serif', d: 'Display', h: 'Handwriting', m: 'Mono' };
const PREVIEW_LINK_ID = 'pi3d-font-search-preview';

let fontListPromise: Promise<FontEntry[]> | null = null;
function loadFontList(): Promise<FontEntry[]> {
  fontListPromise ??= import('@/lib/googleFonts.json').then((m) => (m.default ?? m) as unknown as FontEntry[]);
  return fontListPromise;
}

/** "47" → "400;700" */
const weightsParam = (digits: string) => digits.split('').map((d) => `${d}00`).join(';');

interface Props {
  value: string;
  /** weights: e.g. "400;700" for Google Fonts, so the right weights get loaded. */
  onChange: (family: string, weights?: string) => void;
}

/** Quick picks plus a search of every Google Font, each previewed in its own font. */
export default function FontPicker({ value, onChange }: Props) {
  const [query, setQuery] = useState('');
  const [fonts, setFonts] = useState<FontEntry[] | null>(null);

  useEffect(() => {
    if (query && !fonts) loadFontList().then(setFonts);
  }, [query, fonts]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q || !fonts) return [];
    const starts = fonts.filter((f) => f[0].toLowerCase().startsWith(q));
    const contains = fonts.filter((f) => !f[0].toLowerCase().startsWith(q) && f[0].toLowerCase().includes(q));
    const byCategory = fonts.filter((f) => CATEGORY[f[1]]?.toLowerCase() === q);
    return [...starts, ...contains, ...byCategory].slice(0, 12);
  }, [query, fonts]);

  // Load just the letters of each result's name, to preview it in its own font.
  useEffect(() => {
    let link = document.getElementById(PREVIEW_LINK_ID) as HTMLLinkElement | null;
    if (!results.length) return;
    const text = encodeURIComponent(Array.from(new Set(results.map((r) => r[0]).join(''))).join(''));
    const href = `https://fonts.googleapis.com/css2?${results.map((r) => `family=${r[0].replace(/ /g, '+')}`).join('&')}&text=${text}&display=swap`;
    if (!link) {
      link = document.createElement('link');
      link.id = PREVIEW_LINK_ID;
      link.rel = 'stylesheet';
      document.head.appendChild(link);
    }
    link.href = href;
  }, [results]);
  useEffect(() => () => document.getElementById(PREVIEW_LINK_ID)?.remove(), []);

  const isQuickPick = FONT_OPTIONS.some((f) => f.name === value);

  return (
    <div className="flex flex-col gap-1.5">
      <select
        value={isQuickPick ? value : '__other'}
        onChange={(e) => e.target.value !== '__other' && onChange(e.target.value)}
        className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm text-gray-800 bg-white focus:outline-none focus:ring-2 focus:ring-purple-400"
      >
        {!isQuickPick && <option value="__other">{value || 'Original font'}</option>}
        {FONT_OPTIONS.map((f) => (
          <option key={f.name} value={f.name}>{f.name}</option>
        ))}
      </select>
      <input
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Search all Google Fonts (e.g. bubble, serif)"
        className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm text-gray-800 bg-white focus:outline-none focus:ring-2 focus:ring-purple-400"
      />
      {query.trim() && (
        <div className="flex flex-col gap-1 max-h-56 overflow-y-auto rounded-lg border border-gray-200 bg-white p-1">
          {!fonts && <p className="px-2 py-1 text-xs text-gray-400 italic">Loading fonts…</p>}
          {fonts && results.length === 0 && <p className="px-2 py-1 text-xs text-gray-400 italic">No fonts match.</p>}
          {results.map(([family, cat, weights]) => (
            <button
              key={family}
              type="button"
              onClick={() => {
                onChange(family, weightsParam(weights));
                setQuery('');
              }}
              className={`flex items-center justify-between gap-2 rounded-md px-2 py-1.5 text-left hover:bg-purple-50 ${family === value ? 'bg-purple-100' : ''}`}
            >
              <span className="text-lg leading-tight text-gray-900 truncate" style={{ fontFamily: `'${family}', sans-serif` }}>{family}</span>
              <span className="flex-shrink-0 text-[10px] uppercase tracking-wide text-gray-400">{CATEGORY[cat]}</span>
            </button>
          ))}
        </div>
      )}
      <span className="text-lg text-gray-800 leading-tight" style={{ fontFamily: fontStack(value) }}>
        Printed In 3D — hexagons 123
      </span>
    </div>
  );
}
