'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BUILTIN_THEMES,
  FONT_OPTIONS,
  MAX_TITLE_LENGTH,
  NUMBER_RANGES,
  ThemeRecord,
  ThemeTokens,
  TokenKey,
  VERSION_PATTERN,
  compareVersions,
  fontStack,
  onlyOverrides,
  resolveTokens,
  themeLabel,
} from '@/lib/themes';
import { THEME_PRESETS, hintCss, paletteFromColor, readabilityIssues, readableOn } from '@/lib/themeTools';
import { saveThemes, setThemePreview, useThemeState } from '@/lib/themeStore';

type NumberKey = keyof typeof NUMBER_RANGES;
type Tab = 'easy' | 'all';

const inputCls = 'w-full border border-gray-300 rounded-lg px-3 py-2 text-sm text-gray-800 bg-white focus:outline-none focus:ring-2 focus:ring-purple-400';
const btnPrimary = 'flex-1 bg-purple-600 hover:bg-purple-700 text-white rounded-lg py-2.5 text-sm font-bold transition-colors disabled:opacity-50';
const btnSecondary = 'flex-1 bg-gray-100 hover:bg-gray-200 text-gray-800 rounded-lg py-2.5 text-sm font-semibold transition-colors';
const HINT_STYLE_ID = 'pi3d-theme-hints';

function nextVersion(themes: ThemeRecord[]): string {
  const highest = [...themes].sort((a, b) => compareVersions(b.version, a.version))[0]?.version ?? '1.2';
  const parts = highest.split('.');
  parts[parts.length - 1] = String(Number(parts[parts.length - 1]) + 1);
  return parts.join('.');
}

/** Four little color blocks: background, cards, buttons, text. */
function Swatch({ tokens, big }: { tokens: ThemeTokens | null; big?: boolean }) {
  const colors = tokens ? [tokens.background, tokens.surface, tokens.accent, tokens.text] : ['#F1EADB', '#E4DBC6', '#F0C030', '#1A1A1A'];
  return (
    <span className={`inline-flex flex-shrink-0 overflow-hidden rounded-md border border-gray-300 ${big ? 'h-8' : 'h-6'}`} aria-hidden="true">
      {colors.map((c, i) => (
        <span key={i} className={big ? 'w-5' : 'w-3.5'} style={{ background: c }} />
      ))}
    </span>
  );
}

/** Hold to fade the admin panel and see the page behind it. */
function PeekButton() {
  const on = () => document.body.classList.add('pi3d-peek');
  const off = () => document.body.classList.remove('pi3d-peek');
  useEffect(() => off, []);
  return (
    <button
      type="button"
      onPointerDown={on}
      onPointerUp={off}
      onPointerLeave={off}
      onPointerCancel={off}
      onContextMenu={(e) => e.preventDefault()}
      className="flex-1 bg-gray-800 text-white rounded-lg py-2 text-xs font-bold tracking-wide select-none"
    >
      👁 HOLD TO PEEK
    </button>
  );
}

function Section({ title, hint, open, onToggle, children }: { title: string; hint: string; open: boolean; onToggle: () => void; children: React.ReactNode }) {
  return (
    <div className="border border-gray-200 rounded-xl overflow-hidden">
      <button
        type="button"
        aria-expanded={open}
        onClick={onToggle}
        className={`w-full flex justify-between items-center gap-2 px-3 py-2 text-left ${open ? 'bg-purple-600 text-white' : 'bg-white text-purple-800'}`}
      >
        <span>
          <span className="block text-xs font-bold uppercase tracking-wide">{title}</span>
          <span className={`block text-xs ${open ? 'text-purple-100' : 'text-gray-500'}`}>{hint}</span>
        </span>
        <span aria-hidden="true">{open ? '▲' : '▼'}</span>
      </button>
      {open && <div className="p-3 flex flex-col gap-3 bg-gray-50">{children}</div>}
    </div>
  );
}

export default function ThemeManager() {
  const { themes } = useThemeState();
  const [mode, setMode] = useState<'list' | 'add' | 'edit'>('list');
  const [tab, setTab] = useState<Tab>('easy');
  const [openSection, setOpenSection] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [confirmDiscard, setConfirmDiscard] = useState(false);

  // Editing: undo history of drafts, and the theme as it was when editing started.
  const [history, setHistory] = useState<ThemeRecord[]>([]);
  const [step, setStep] = useState(0);
  const [original, setOriginal] = useState<ThemeRecord | null>(null);
  /** Version of the theme being edited before any rename; null for a new theme. */
  const [editingVersion, setEditingVersion] = useState<string | null>(null);
  const lastChange = useRef<{ key: string; at: number }>({ key: '', at: 0 });
  const draft: ThemeRecord | null = history[step] ?? null;

  // "Build from one color"
  const [oneColor, setOneColor] = useState('#7B5EA7');
  const [oneMode, setOneMode] = useState<'dark' | 'light'>('dark');

  // New theme form
  const editable = useMemo(() => themes.filter((t) => t.base !== '0.9'), [themes]);
  const [sourceVersion, setSourceVersion] = useState('1.2');
  const [newTitle, setNewTitle] = useState('');
  const [newVersion, setNewVersion] = useState('');

  // Show the theme being edited on the page, live; stop when leaving.
  useEffect(() => {
    setThemePreview(mode === 'edit' ? draft : null);
  }, [mode, draft]);
  useEffect(() => () => setThemePreview(null), []);

  // Dock the admin panel to the side without dimming the page, and load the
  // "where is this?" highlight styles, while the theme manager is open.
  useEffect(() => {
    document.body.classList.add('pi3d-theme-editing');
    const style = document.createElement('style');
    style.id = HINT_STYLE_ID;
    style.textContent = hintCss();
    document.head.appendChild(style);
    return () => {
      document.body.classList.remove('pi3d-theme-editing');
      delete document.body.dataset.pi3dHint;
      style.remove();
    };
  }, []);

  const resolved = draft ? resolveTokens(draft) : null;
  const builtinOriginal = BUILTIN_THEMES.find((t) => t.version === editingVersion);
  const unsaved = !!draft && !!original && JSON.stringify(draft) !== JSON.stringify(original);
  // Only warn about colors that were changed (1.2's glass buttons, for
  // example, are "white on white" in token terms but read fine).
  const issues = resolved && draft ? readabilityIssues(resolved).filter((i) => i.keys.some((k) => draft.tokens[k] !== undefined)) : [];

  // ── Changing the draft ────────────────────────────────────────────────────

  /** Records a change. Rapid changes to the same control (dragging a slider
   * or color picker) count as one step for undo. */
  const commit = (next: ThemeRecord, key: string) => {
    const now = Date.now();
    const merge = key === lastChange.current.key && now - lastChange.current.at < 800;
    lastChange.current = { key, at: now };
    setHistory((h) => [...h.slice(0, merge ? step : step + 1), next]);
    if (!merge) setStep((s) => s + 1);
  };
  const setTokens = (patch: ThemeTokens, key: string) => {
    if (!draft) return;
    commit({ ...draft, tokens: onlyOverrides(draft.base, { ...draft.tokens, ...patch }) }, key);
  };
  const resetTokens = (...keys: TokenKey[]) => {
    if (!draft) return;
    const tokens = { ...draft.tokens };
    keys.forEach((k) => delete tokens[k]);
    commit({ ...draft, tokens }, `reset-${keys.join()}`);
  };
  const isSet = (...keys: TokenKey[]) => !!draft && keys.some((k) => draft.tokens[k] !== undefined);
  const undo = () => { lastChange.current.key = ''; setStep((s) => Math.max(0, s - 1)); };
  const redo = () => { lastChange.current.key = ''; setStep((s) => Math.min(history.length - 1, s + 1)); };

  /** Hovering or focusing a control outlines what it changes on the page. */
  const hint = (key: TokenKey) => ({
    onMouseEnter: () => { document.body.dataset.pi3dHint = key; },
    onMouseLeave: () => { delete document.body.dataset.pi3dHint; },
    onFocus: () => { document.body.dataset.pi3dHint = key; },
    onBlur: () => { delete document.body.dataset.pi3dHint; },
  });

  // ── Screens: moving between them ──────────────────────────────────────────

  const openEditor = (theme: ThemeRecord, version: string | null) => {
    setHistory([theme]);
    setStep(0);
    setOriginal(version === null ? null : theme);
    setEditingVersion(version);
    lastChange.current = { key: '', at: 0 };
    setTab('easy');
    setOpenSection(null);
    setConfirmDelete(false);
    setConfirmDiscard(false);
    setError('');
    setNotice('');
    setMode('edit');
  };

  const startAdd = () => {
    setError('');
    setNotice('');
    setSourceVersion(editable.some((t) => t.version === '1.2') ? '1.2' : editable[0]?.version ?? '1.2');
    setNewTitle('');
    setNewVersion(nextVersion(themes));
    setMode('add');
  };

  const validate = (version: string, title: string, ignoreVersion: string | null): string => {
    if (!title.trim()) return 'Give the theme a name.';
    if (!VERSION_PATTERN.test(version)) return 'The version should be numbers with dots, like 1.3 or 2.0.';
    if (version !== ignoreVersion && themes.some((t) => t.version === version)) return `There is already a v${version}. Pick another number.`;
    return '';
  };

  const createDraft = () => {
    const source = editable.find((t) => t.version === sourceVersion);
    if (!source) return;
    const problem = validate(newVersion.trim(), newTitle, null);
    if (problem) {
      setError(problem);
      return;
    }
    openEditor({ version: newVersion.trim(), title: newTitle.trim(), base: source.base, hidden: false, tokens: { ...source.tokens } }, null);
  };

  const leaveEditor = () => {
    if ((unsaved || editingVersion === null) && !confirmDiscard) {
      setConfirmDiscard(true);
      return;
    }
    setConfirmDiscard(false);
    setHistory([]);
    setStep(0);
    setError('');
    setMode('list');
  };

  const persist = async (list: ThemeRecord[], message: string) => {
    setSaving(true);
    setError('');
    const problem = await saveThemes(list);
    setSaving(false);
    if (problem) {
      setError(`Could not save: ${problem}. Check you are signed in.`);
      return;
    }
    setNotice(message);
    setHistory([]);
    setStep(0);
    setMode('list');
  };

  const save = () => {
    if (!draft) return;
    const version = draft.version.trim();
    const problem = validate(version, draft.title, editingVersion);
    if (problem) {
      setError(problem);
      return;
    }
    const finished = { ...draft, version, title: draft.title.trim() };
    const list = editingVersion === null ? [...themes, finished] : themes.map((t) => (t.version === editingVersion ? finished : t));
    persist(list, `Saved “${themeLabel(finished)}”. Visitors can pick it from the version menu${finished.hidden ? ' once you unhide it' : ''}.`);
  };

  const remove = () => {
    if (!draft || editingVersion === null || draft.builtin) return;
    persist(themes.filter((t) => t.version !== editingVersion), `Deleted v${editingVersion}.`);
  };

  // ── Controls (plain functions, not components, so pickers aren't rebuilt mid-drag) ──

  const resetLink = (...keys: TokenKey[]) =>
    isSet(...keys) ? (
      <button type="button" onClick={() => resetTokens(...keys)} title="Back to how the original design had it" className="text-xs font-semibold text-purple-700 hover:underline">
        undo change
      </button>
    ) : null;

  const colorRow = (label: string, k: TokenKey, help: string, extra?: (v: string) => ThemeTokens) => (
    <label key={k} className="flex items-center gap-3 text-sm text-gray-800" {...hint(k)}>
      <input
        type="color"
        value={(resolved?.[k] as string) || '#000000'}
        onChange={(e) => {
          const v = e.target.value.toUpperCase();
          setTokens({ [k]: v, ...(extra ? extra(v) : {}) }, k);
        }}
        className="h-10 w-12 flex-shrink-0 cursor-pointer rounded-lg border border-gray-300 bg-white p-0.5"
      />
      <span className="flex-1 min-w-0">
        <span className="block font-semibold">{label}</span>
        <span className="block text-xs text-gray-500">{help}</span>
      </span>
      {resetLink(k)}
    </label>
  );

  const sliderRow = (label: string, k: NumberKey, help: string, ends?: [string, string]) => {
    const r = NUMBER_RANGES[k];
    const value = (resolved?.[k] as number) ?? r.min;
    const isButton = k === 'buttonRadius';
    return (
      <div key={k} className="flex flex-col gap-1 text-sm text-gray-800" {...hint(k)}>
        <div className="flex items-center gap-2">
          <span className="flex-1 min-w-0">
            <span className="block font-semibold">{label}</span>
            <span className="block text-xs text-gray-500">{help}</span>
          </span>
          {resetLink(k)}
        </div>
        <input
          type="range"
          min={r.min}
          max={isButton ? 40 : r.max}
          step={r.step}
          value={isButton ? Math.min(value, 40) : value}
          onChange={(e) => {
            const n = Number(e.target.value);
            setTokens({ [k]: isButton && n >= 40 ? 999 : n }, k);
          }}
          className="w-full accent-purple-600"
        />
        {ends && (
          <div className="flex justify-between text-[11px] text-gray-500">
            <span>{ends[0]}</span>
            <span>{ends[1]}</span>
          </div>
        )}
      </div>
    );
  };

  const fontRow = (label: string, keys: ('fontHeading' | 'fontBody' | 'fontMono')[], help: string) => {
    const value = resolved?.[keys[0]] ?? '';
    const mixed = keys.some((k) => resolved?.[k] !== value);
    return (
      <div key={keys.join()} className="flex flex-col gap-1 text-sm text-gray-800" {...hint(keys[0])}>
        <div className="flex items-center gap-2">
          <span className="flex-1 min-w-0">
            <span className="block font-semibold">{label}</span>
            <span className="block text-xs text-gray-500">{mixed ? 'Headings and text use different fonts; picking one sets both.' : help}</span>
          </span>
          {resetLink(...keys)}
        </div>
        <select
          value={value}
          onChange={(e) => setTokens(Object.fromEntries(keys.map((k) => [k, e.target.value])), keys.join())}
          className={inputCls}
          {...hint(keys[0])}
        >
          {FONT_OPTIONS.map((f) => (
            <option key={f.name} value={f.name}>{f.name}</option>
          ))}
        </select>
        <span className="text-lg text-gray-800 leading-tight" style={{ fontFamily: fontStack(value) }}>
          Printed In 3D — hexagons 123
        </span>
      </div>
    );
  };

  const toggleRow = (label: string, k: 'blobs', help: string) => (
    <label key={k} className="flex items-center gap-3 text-sm text-gray-800" {...hint(k)}>
      <input type="checkbox" checked={!!resolved?.[k]} onChange={(e) => setTokens({ [k]: e.target.checked }, k)} className="accent-purple-600 h-5 w-5 flex-shrink-0" />
      <span className="flex-1 min-w-0">
        <span className="block font-semibold">{label}</span>
        <span className="block text-xs text-gray-500">{help}</span>
      </span>
      {resetLink(k)}
    </label>
  );

  // ── Screens ───────────────────────────────────────────────────────────────

  if (mode === 'add') {
    return (
      <div className="p-3 flex flex-col gap-3">
        <div>
          <p className="text-base font-bold text-gray-800">New theme</p>
          <p className="text-xs text-gray-500">It starts as a copy of the one you pick. You can change everything after.</p>
        </div>
        <div className="flex flex-col gap-1.5" role="radiogroup" aria-label="Start from">
          <p className="text-sm font-semibold text-gray-700">1. Start from</p>
          {editable.map((t) => (
            <button
              key={t.version}
              type="button"
              role="radio"
              aria-checked={sourceVersion === t.version}
              onClick={() => setSourceVersion(t.version)}
              className={`flex items-center gap-3 px-3 py-2 rounded-lg border text-left text-sm ${sourceVersion === t.version ? 'border-purple-600 bg-purple-50 ring-2 ring-purple-300' : 'border-gray-200 bg-white hover:bg-gray-50'}`}
            >
              <Swatch tokens={resolveTokens(t)} />
              <span className="font-semibold text-gray-800">v{themeLabel(t)}</span>
            </button>
          ))}
        </div>
        <label className="flex flex-col gap-1 text-sm font-semibold text-gray-700">
          2. Name it
          <input value={newTitle} maxLength={MAX_TITLE_LENGTH} onChange={(e) => setNewTitle(e.target.value)} placeholder="e.g. rereredesign" className={inputCls} />
        </label>
        <label className="flex flex-col gap-1 text-sm font-semibold text-gray-700">
          3. Version number
          <div className="flex items-center gap-1">
            <span className="text-gray-500">v</span>
            <input value={newVersion} onChange={(e) => setNewVersion(e.target.value)} placeholder="1.3" className={inputCls} />
          </div>
          <span className="text-xs font-normal text-gray-500">
            Shown in the version menu as &ldquo;{newVersion || '1.3'} {newTitle || 'rereredesign'}&rdquo;.
          </span>
        </label>
        {error && <p className="text-sm font-semibold text-red-600">{error}</p>}
        <div className="flex gap-2">
          <button type="button" onClick={() => { setError(''); setMode('list'); }} className={btnSecondary}>Back</button>
          <button type="button" onClick={createDraft} className={btnPrimary}>Start designing →</button>
        </div>
      </div>
    );
  }

  if (mode === 'edit' && draft && resolved) {
    const toggleSection = (name: string) => setOpenSection(openSection === name ? null : name);
    const cornersValue = Math.round(Math.min(100, resolved.radius / 0.48));
    const glassValue = Math.round(Math.min(100, Math.max(0, (100 - resolved.surfaceOpacity) / 0.92)));

    return (
      <div className="p-3 flex flex-col gap-3">
        {/* Name, version, undo */}
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-2">
            <input
              value={draft.title}
              maxLength={MAX_TITLE_LENGTH}
              onChange={(e) => commit({ ...draft, title: e.target.value }, 'title')}
              aria-label="Theme name"
              className="flex-1 min-w-0 border border-gray-300 rounded-lg px-2 py-1.5 text-base font-bold text-gray-800 focus:outline-none focus:ring-2 focus:ring-purple-400"
            />
            <span className="flex items-center text-sm text-gray-500">
              v
              <input
                value={draft.version}
                disabled={!!draft.builtin}
                onChange={(e) => commit({ ...draft, version: e.target.value }, 'version')}
                aria-label="Version number"
                title={draft.builtin ? 'Built-in versions keep their number (app icons use it)' : 'Version number'}
                className="w-14 border border-gray-300 rounded-lg px-1.5 py-1.5 text-sm text-gray-800 disabled:bg-gray-100 disabled:text-gray-500"
              />
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button type="button" onClick={undo} disabled={step === 0} className="px-3 py-1.5 rounded-lg bg-gray-100 text-sm font-semibold text-gray-800 disabled:opacity-40">↶ Undo</button>
            <button type="button" onClick={redo} disabled={step >= history.length - 1} className="px-3 py-1.5 rounded-lg bg-gray-100 text-sm font-semibold text-gray-800 disabled:opacity-40">↷ Redo</button>
            <span className={`ml-auto text-xs font-semibold ${unsaved || editingVersion === null ? 'text-amber-600' : 'text-gray-400'}`}>
              {editingVersion === null ? '● New, not saved' : unsaved ? '● Unsaved changes' : 'No changes'}
            </span>
          </div>
          <div className="flex gap-2">
            <PeekButton />
          </div>
          <p className="text-xs text-gray-500">
            The page updates as you go. Point at or tap a setting to see what it changes (pink outline). Visitors see nothing until you save.
          </p>
        </div>

        {/* Readability warnings */}
        {issues.map((issue) => (
          <div key={issue.message} className="flex items-center gap-2 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-900">
            <span className="flex-1">⚠ {issue.message}</span>
            <button type="button" onClick={() => setTokens(issue.fix, 'fix')} className="flex-shrink-0 rounded-md bg-amber-500 px-2 py-1 text-xs font-bold text-white hover:bg-amber-600">
              Fix it
            </button>
          </div>
        ))}

        {/* Tabs */}
        <div className="grid grid-cols-2 gap-1 rounded-lg bg-gray-100 p-1" role="tablist">
          {(['easy', 'all'] as Tab[]).map((t) => (
            <button
              key={t}
              type="button"
              role="tab"
              aria-selected={tab === t}
              onClick={() => setTab(t)}
              className={`rounded-md py-1.5 text-sm font-bold ${tab === t ? 'bg-white text-purple-700 shadow-sm' : 'text-gray-600'}`}
            >
              {t === 'easy' ? 'Easy' : 'All settings'}
            </button>
          ))}
        </div>

        {tab === 'easy' ? (
          <>
            <div className="flex flex-col gap-2">
              <p className="text-sm font-bold text-gray-800">Pick a look</p>
              <p className="text-xs text-gray-500 -mt-1">Changes all the colors at once. Fonts and shapes stay.</p>
              <div className="grid grid-cols-2 gap-1.5">
                {THEME_PRESETS.map((p) => (
                  <button
                    key={p.name}
                    type="button"
                    onClick={() => setTokens(p.tokens, `preset-${p.name}`)}
                    className="flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-2 py-2 text-left text-sm font-semibold text-gray-800 hover:border-purple-400 hover:bg-purple-50"
                  >
                    <Swatch tokens={p.tokens} />
                    {p.name}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-col gap-2 rounded-xl border border-gray-200 bg-gray-50 p-3">
              <p className="text-sm font-bold text-gray-800">Or make one from your favorite color</p>
              <div className="flex items-center gap-2">
                <input type="color" value={oneColor} onChange={(e) => setOneColor(e.target.value.toUpperCase())} className="h-10 w-12 flex-shrink-0 cursor-pointer rounded-lg border border-gray-300 bg-white p-0.5" aria-label="Your color" />
                <div className="grid flex-1 grid-cols-2 gap-1 rounded-lg bg-white p-1 border border-gray-200">
                  {(['dark', 'light'] as const).map((m) => (
                    <button key={m} type="button" onClick={() => setOneMode(m)} className={`rounded-md py-1 text-xs font-bold ${oneMode === m ? 'bg-purple-600 text-white' : 'text-gray-600'}`}>
                      {m === 'dark' ? '🌙 Dark' : '☀️ Light'}
                    </button>
                  ))}
                </div>
              </div>
              <button type="button" onClick={() => setTokens(paletteFromColor(oneColor, oneMode), `one-${Date.now()}`)} className="w-full rounded-lg bg-purple-600 py-2 text-sm font-bold text-white hover:bg-purple-700">
                Make my colors
              </button>
            </div>

            <div className="flex flex-col gap-3">
              <p className="text-sm font-bold text-gray-800">Fine-tune</p>
              {colorRow('Background', 'background', 'The page behind everything')}
              {colorRow('Boxes', 'surface', 'Behind products, reviews and names')}
              {colorRow('Text', 'text', 'Headings and main writing')}
              {colorRow('Buttons', 'accent', 'Main buttons. Button text adjusts itself.', (v) => ({ accentText: readableOn(v) }))}
              {fontRow('Font', ['fontHeading', 'fontBody'], 'Used for headings and text')}
              <div className="flex flex-col gap-1 text-sm text-gray-800" {...hint('radius')}>
                <div className="flex items-center gap-2">
                  <span className="flex-1">
                    <span className="block font-semibold">Corners</span>
                    <span className="block text-xs text-gray-500">How round boxes and buttons are</span>
                  </span>
                  {resetLink('radius', 'buttonRadius')}
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={cornersValue}
                  onChange={(e) => {
                    const v = Number(e.target.value);
                    setTokens({ radius: Math.round(v * 0.48), buttonRadius: v >= 95 ? 999 : Math.round(v * 0.4) }, 'corners');
                  }}
                  className="w-full accent-purple-600"
                />
                <div className="flex justify-between text-[11px] text-gray-500"><span>▢ Square</span><span>Round ◯</span></div>
              </div>
              <div className="flex flex-col gap-1 text-sm text-gray-800" {...hint('surfaceOpacity')}>
                <div className="flex items-center gap-2">
                  <span className="flex-1">
                    <span className="block font-semibold">Glass</span>
                    <span className="block text-xs text-gray-500">Solid boxes, or frosted glass you can see through</span>
                  </span>
                  {resetLink('surfaceOpacity', 'blur')}
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={glassValue}
                  onChange={(e) => {
                    const v = Number(e.target.value);
                    setTokens({ surfaceOpacity: Math.round(100 - v * 0.92), blur: Math.round(v * 0.24) }, 'glass');
                  }}
                  className="w-full accent-purple-600"
                />
                <div className="flex justify-between text-[11px] text-gray-500"><span>Solid</span><span>See-through</span></div>
              </div>
              {toggleRow('Floating color blobs', 'blobs', 'Soft moving lights in the background')}
            </div>
          </>
        ) : (
          <div className="flex flex-col gap-2">
            <Section title="Colors" hint="Every color on the page" open={openSection === 'Colors'} onToggle={() => toggleSection('Colors')}>
              {colorRow('Background', 'background', 'The page behind everything')}
              <label className="flex items-center gap-3 text-sm text-gray-800" {...hint('background2')}>
                <input
                  type="checkbox"
                  checked={!!resolved.background2}
                  onChange={(e) => setTokens({ background2: e.target.checked ? resolved.background : '' }, 'background2-on')}
                  className="accent-purple-600 h-5 w-5 flex-shrink-0"
                />
                <span className="flex-1">
                  <span className="block font-semibold">Fade to a second color</span>
                  <span className="block text-xs text-gray-500">Background blends from top to bottom</span>
                </span>
                {resetLink('background2')}
              </label>
              {!!resolved.background2 && colorRow('Second background color', 'background2', 'Bottom of the fade')}
              {colorRow('Header and footer', 'header', 'Bar at the top (once you scroll) and bottom')}
              {colorRow('Boxes', 'surface', 'Behind products, reviews and names')}
              {colorRow('Text', 'text', 'Headings and main writing')}
              {colorRow('Faded text', 'textDim', 'Less important writing, like dates')}
              {colorRow('Buttons', 'accent', 'Main buttons')}
              {colorRow('Button text', 'accentText', 'Writing on the main buttons')}
              {colorRow('Highlights', 'highlight', 'Price tags, badges and links')}
              {colorRow('Borders', 'border', 'Lines around boxes and the menu')}
            </Section>
            <Section title="Fonts" hint="Letter styles and size" open={openSection === 'Fonts'} onToggle={() => toggleSection('Fonts')}>
              {fontRow('Headings', ['fontHeading'], 'Big titles')}
              {fontRow('Text', ['fontBody'], 'Everything else')}
              {fontRow('Small labels', ['fontMono'], 'Tiny tags like names and the menu')}
              {sliderRow('Size', 'textSize', 'Makes text and spacing bigger or smaller', ['Smaller', 'Bigger'])}
            </Section>
            <Section title="See-through & effects" hint="Glass, grain and background blobs" open={openSection === 'Effects'} onToggle={() => toggleSection('Effects')}>
              {sliderRow('Boxes', 'surfaceOpacity', 'How solid the boxes are', ['See-through', 'Solid'])}
              {sliderRow('Header and footer', 'headerOpacity', 'How solid the top and bottom bars are', ['See-through', 'Solid'])}
              {sliderRow('Borders', 'borderOpacity', 'How strong the lines around boxes are', ['Invisible', 'Strong'])}
              {sliderRow('Frosted glass', 'blur', 'Blurs what shows through boxes and the header', ['Clear', 'Very frosted'])}
              {sliderRow('Grain', 'grain', 'A light film-grain texture over the page', ['None', 'Heavy'])}
              {toggleRow('Floating color blobs', 'blobs', 'Soft moving lights in the background')}
              {resolved.blobs && (
                <>
                  {sliderRow('Blob brightness', 'blobOpacity', 'How bright the blobs glow', ['Faint', 'Bright'])}
                  {sliderRow('Blob speed', 'blobSpeed', 'How fast they drift', ['Still', 'Fast'])}
                  {colorRow('Blob 1', 'blob1', 'Color of the first blob')}
                  {colorRow('Blob 2', 'blob2', 'Color of the second blob')}
                  {colorRow('Blob 3', 'blob3', 'Color of the third blob')}
                  {colorRow('Blob 4', 'blob4', 'Color of the fourth blob')}
                </>
              )}
            </Section>
            <Section title="Shape" hint="Corners and borders" open={openSection === 'Shape'} onToggle={() => toggleSection('Shape')}>
              {sliderRow('Box corners', 'radius', 'How round the boxes are', ['Square', 'Round'])}
              {sliderRow('Button corners', 'buttonRadius', 'How round buttons and tags are (far right = pill)', ['Square', 'Pill'])}
              {sliderRow('Box borders', 'borderWidth', 'How thick the line around boxes is', ['None', 'Thick'])}
            </Section>
            {!draft.builtin && (
              <label className="flex items-center gap-3 rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm text-gray-800">
                <input type="checkbox" checked={!!draft.hidden} onChange={(e) => commit({ ...draft, hidden: e.target.checked }, 'hidden')} className="accent-purple-600 h-5 w-5" />
                <span>
                  <span className="block font-semibold">Hide from visitors</span>
                  <span className="block text-xs text-gray-500">Keep it out of the version menu while you work on it</span>
                </span>
              </label>
            )}
          </div>
        )}

        {error && <p className="text-sm font-semibold text-red-600">{error}</p>}

        {confirmDiscard ? (
          <div className="flex flex-col gap-2 rounded-xl border border-amber-300 bg-amber-50 p-3">
            <p className="text-sm font-semibold text-amber-900">Throw away your changes?</p>
            <div className="flex gap-2">
              <button type="button" onClick={() => setConfirmDiscard(false)} className={btnSecondary}>Keep editing</button>
              <button type="button" onClick={leaveEditor} className="flex-1 bg-amber-500 hover:bg-amber-600 text-white rounded-lg py-2.5 text-sm font-bold">Throw away</button>
            </div>
          </div>
        ) : (
          <div className="flex gap-2 sticky bottom-0 bg-white pt-1">
            <button type="button" onClick={leaveEditor} className={btnSecondary}>{unsaved || editingVersion === null ? 'Cancel' : 'Back'}</button>
            <button type="button" onClick={save} disabled={saving} className={btnPrimary}>{saving ? 'Saving…' : 'Save'}</button>
          </div>
        )}

        {builtinOriginal && (Object.keys(draft.tokens).length > 0 || draft.title !== builtinOriginal.title) && (
          <button
            type="button"
            onClick={() => commit({ ...draft, title: builtinOriginal.title, tokens: {} }, 'reset-all')}
            className="w-full border border-gray-300 text-gray-700 rounded-lg py-2 text-sm font-semibold hover:bg-gray-50"
          >
            Put back the original {draft.version} look
          </button>
        )}
        {!draft.builtin && editingVersion !== null && (
          confirmDelete ? (
            <div className="flex gap-2">
              <button type="button" onClick={() => setConfirmDelete(false)} className={btnSecondary}>Keep it</button>
              <button type="button" onClick={remove} disabled={saving} className="flex-1 bg-red-600 hover:bg-red-700 text-white rounded-lg py-2.5 text-sm font-bold disabled:opacity-50">
                Yes, delete
              </button>
            </div>
          ) : (
            <button type="button" onClick={() => setConfirmDelete(true)} className="w-full text-sm font-semibold text-red-600 hover:underline">
              Delete this theme
            </button>
          )
        )}
      </div>
    );
  }

  return (
    <div className="p-3 flex flex-col gap-2">
      <div>
        <p className="text-base font-bold text-gray-800">Themes</p>
        <p className="text-xs text-gray-500">The looks visitors can pick from the version menu at the top of the site.</p>
      </div>
      {notice && <p className="rounded-lg bg-green-50 border border-green-200 px-3 py-2 text-sm font-semibold text-green-800">{notice}</p>}
      <button type="button" onClick={startAdd} className="w-full bg-purple-600 hover:bg-purple-700 text-white rounded-lg py-2.5 text-sm font-bold">
        + Make a new theme
      </button>
      <div className="flex flex-col gap-1">
        {themes.map((t) => {
          const edited = t.builtin && Object.keys(t.tokens).length > 0;
          const status = t.base === '0.9' ? "can't be edited" : t.builtin ? (edited ? 'original, changed' : 'original') : `your theme · built on ${t.base}`;
          return (
            <div key={t.version} className="w-full px-3 py-2 text-sm rounded-lg border bg-white border-gray-200 text-gray-700 flex items-center gap-3">
              <Swatch tokens={resolveTokens(t)} />
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-gray-800 break-words">v{themeLabel(t)}</p>
                <p className="text-xs text-gray-500">{status}{t.hidden ? ' · hidden' : ''}</p>
              </div>
              {t.base !== '0.9' && (
                <button type="button" onClick={() => openEditor({ ...t, tokens: { ...t.tokens } }, t.version)} className="flex-shrink-0 text-sm font-bold bg-purple-600 text-white rounded-lg px-3 py-2 hover:bg-purple-700">
                  Edit
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
