'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import {
  BANNED_WORDS_ROW_ID,
  BannedWord,
  findBannedWord,
  getBannedWords,
  loadBannedWords,
  normalizeBannedWord,
  setBannedWords,
} from '@/lib/badWords';

const inputCls = 'w-full border border-gray-300 rounded-lg px-3 py-2.5 text-base text-gray-800 bg-white focus:outline-none focus:ring-2 focus:ring-purple-400';

/** Admin only (enforced by RLS on product_states). Returns an error message, or null. */
async function saveList(list: BannedWord[]): Promise<string | null> {
  try {
    const { error } = await createClient().from('product_states').upsert({
      id: BANNED_WORDS_ROW_ID,
      values: [JSON.stringify(list)],
      updated_at: new Date().toISOString(),
    });
    return error ? error.message : null;
  } catch (e) {
    return e instanceof Error ? e.message : 'Could not save';
  }
}

export default function BannedWordsManager() {
  const [list, setList] = useState<BannedWord[] | null>(null);
  const [word, setWord] = useState('');
  const [anywhere, setAnywhere] = useState(false);
  const [search, setSearch] = useState('');
  const [testText, setTestText] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    loadBannedWords().then(() => setList(getBannedWords()));
  }, []);

  const update = async (next: BannedWord[]) => {
    const previous = list;
    setList(next);
    setSaving(true);
    setError('');
    const problem = await saveList(next);
    setSaving(false);
    if (problem) {
      setList(previous);
      setError(`Could not save: ${problem}. Check you are signed in.`);
      return false;
    }
    setBannedWords(next);
    return true;
  };

  const add = async () => {
    if (!list) return;
    const clean = word.trim().toLowerCase();
    if (!clean) return;
    if (!normalizeBannedWord(clean).length) {
      setError('That has no letters to match.');
      return;
    }
    if (list.some((b) => b.word === clean)) {
      setError(`"${clean}" is already on the list.`);
      return;
    }
    if (await update([{ word: clean, anywhere }, ...list])) {
      setWord('');
      setAnywhere(false);
    }
  };

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (list ?? []).filter((b) => !q || b.word.includes(q));
  }, [list, search]);

  const testResult = testText.trim() && list ? findBannedWord(testText, list) : null;

  if (!list) return <p className="p-3 text-sm text-gray-400 italic">Loading...</p>;

  return (
    <div className="p-3 flex flex-col gap-3">
      <p className="text-sm text-gray-600">
        Blocked in reviews, waiting list names and suggestions. Disguised spellings are caught too
        (f.u.c.k, sh1t, fück, stretched letters, lookalike letters).
      </p>

      <div className="flex flex-col gap-2 border border-gray-200 rounded-xl p-3 bg-gray-50">
        <p className="text-sm font-semibold text-gray-700">Add a word or phrase</p>
        <input value={word} maxLength={60} onChange={(e) => setWord(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') add(); }} placeholder="word to block" className={inputCls} />
        <label className="flex items-start gap-2 text-sm text-gray-700">
          <input type="checkbox" checked={anywhere} onChange={(e) => setAnywhere(e.target.checked)} className="accent-purple-600 h-4 w-4 mt-0.5" />
          <span>
            Also block it inside longer words
            <span className="block text-xs text-gray-500">Leave off for short words: &ldquo;ass&rdquo; would otherwise block &ldquo;class&rdquo;.</span>
          </span>
        </label>
        <button type="button" onClick={add} disabled={saving || !word.trim()} className="w-full bg-purple-600 hover:bg-purple-700 text-white rounded-lg py-2 text-sm font-bold disabled:opacity-50">
          Add
        </button>
      </div>

      <div className="flex flex-col gap-2 border border-gray-200 rounded-xl p-3 bg-gray-50">
        <p className="text-sm font-semibold text-gray-700">Test a message</p>
        <input value={testText} onChange={(e) => setTestText(e.target.value)} placeholder="Type something to check" className={inputCls} />
        {testText.trim() && (
          testResult
            ? <p className="text-sm font-bold text-red-600">Blocked (matches &ldquo;{testResult}&rdquo;)</p>
            : <p className="text-sm font-bold text-green-700">Allowed</p>
        )}
      </div>

      {error && <p className="text-sm font-semibold text-red-600">{error}</p>}

      <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder={`Search ${list.length} words...`} className={inputCls} />
      <p className="text-xs text-gray-500">Tap the grey label to switch between whole words only and inside longer words.</p>
      <div className="flex flex-col gap-1 max-h-72 overflow-y-auto">
        {visible.map((b) => (
          <div key={b.word} className="w-full px-3 py-2 text-sm rounded-lg border bg-white border-gray-200 text-gray-700 flex items-center gap-2">
            <span className="flex-1 min-w-0 font-semibold break-words">{b.word}</span>
            <button
              type="button"
              disabled={saving}
              onClick={() => update(list.map((x) => (x.word === b.word ? { ...x, anywhere: !x.anywhere } : x)))}
              className="flex-shrink-0 text-xs font-semibold rounded-full px-2 py-1 bg-gray-100 text-gray-700 hover:bg-gray-200"
            >
              {b.anywhere ? 'inside words too' : 'whole word'}
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => update(list.filter((x) => x.word !== b.word))}
              className="flex-shrink-0 text-sm font-bold bg-red-500 text-white rounded-lg px-3 py-1.5 hover:bg-red-600"
            >
              Remove
            </button>
          </div>
        ))}
        {visible.length === 0 && <p className="text-sm text-gray-400 italic">No matching words.</p>}
      </div>
    </div>
  );
}
