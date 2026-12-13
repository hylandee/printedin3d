'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import {
  BUILTIN_THEMES,
  DEFAULT_VERSION,
  MAX_TITLE_LENGTH,
  NUMBER_RANGES,
  ThemeRecord,
  ThemeTokens,
  TokenKey,
  VERSION_PATTERN,
  canStart,
  compareVersions,
  onlyOverrides,
  resolveTokens,
  themeLabel,
} from '@/lib/themes';
import { THEME_PRESETS, hintCss, paletteFromColor, readabilityIssues, readableOn } from '@/lib/themeTools';
import {
  FillStyle,
  HEX_DEFAULTS,
  HexFill,
  HexMotion,
  PART_BY_ID,
  PART_DEFS,
  PartStyle,
  PieceId,
  PieceSettings,
  PIECES,
  resolvePieces,
} from '@/lib/themeParts';
import { PopupStep, previewPopup } from '@/lib/popupPreview';
import FontPicker from '@/components/FontPicker';
import { SearchTarget, searchSettings } from '@/lib/themeSearch';
import { WORD_DEFS, WORD_MAX, WordDef } from '@/lib/themeWords';
import { saveThemes, setThemePreview, useThemeState } from '@/lib/themeStore';

type NumberKey = keyof typeof NUMBER_RANGES;
type Tab = 'easy' | 'parts' | 'pieces';

/** "rgb(1, 2, 3)" → "#010203"; null for transparent or unreadable colors. */
function cssColorToHex(c: string): string | null {
  const m = c.match(/rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)(?:,\s*([\d.]+))?/);
  if (!m || (m[4] !== undefined && parseFloat(m[4]) === 0)) return null;
  return `#${[m[1], m[2], m[3]].map((v) => Math.round(Number(v)).toString(16).padStart(2, '0')).join('')}`.toUpperCase();
}

const POPUP_AREA = 'Ordering popup';
const POPUP_STEPS: [PopupStep, string][] = [['detail', 'Product'], ['order', 'Order'], ['done', 'Finished']];

/** How a part looks right now on the page, to show as its starting values. */
interface PageLook {
  color: string | null;
  font: string;
  weight: number;
  italic: boolean;
  caps: boolean;
  background: string | null;
  border: string | null;
  radius: number;
  thickness: number;
}

function readPartFromPage(id: string): PageLook {
  const el = document.querySelector(`.grain-overlay [data-part="${id}"]`);
  const none: PageLook = { color: null, font: '', weight: 400, italic: false, caps: false, background: null, border: null, radius: 0, thickness: 2 };
  if (!el) return none;
  const kind = PART_BY_ID.get(id)?.kind;
  const target = kind === 'hexagon' || kind === 'icon' ? el.querySelector('svg > polygon, polygon') ?? el : kind === 'stars' ? el.querySelector('.star-on') ?? el : el;
  const cs = getComputedStyle(target);
  const color = kind === 'hexagon' || kind === 'icon'
    ? cssColorToHex(cs.stroke)
    : kind === 'stars'
      ? cssColorToHex(cs.color)
      : cssColorToHex(cs.webkitTextFillColor) ?? cssColorToHex(cs.color) ?? cssColorToHex(cs.webkitTextStrokeColor);
  const box = getComputedStyle(el);
  return {
    color,
    font: cs.fontFamily.split(',')[0].replace(/["']/g, '').trim(),
    weight: Number(cs.fontWeight) || 400,
    italic: cs.fontStyle === 'italic',
    caps: cs.textTransform === 'uppercase',
    background: cssColorToHex(box.backgroundColor),
    border: cssColorToHex(box.borderBottomColor),
    radius: parseFloat(box.borderTopLeftRadius) || 0,
    thickness: parseFloat(cs.strokeWidth) || 2,
  };
}

const WEIGHT_NAMES: Record<number, string> = { 100: 'Hairline', 200: 'Extra light', 300: 'Light', 400: 'Normal', 500: 'Medium', 600: 'Semi-bold', 700: 'Bold', 800: 'Extra bold', 900: 'Black' };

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
  const { themes, start } = useThemeState();
  const [mode, setMode] = useState<'list' | 'add' | 'edit'>('list');
  const [tab, setTab] = useState<Tab>('easy');
  const [openSection, setOpenSection] = useState<string | null>(null);
  const [selectedPart, setSelectedPart] = useState<string | null>(null);
  const [picking, setPicking] = useState(false);
  const [search, setSearch] = useState('');
  /** The setting picked from the search results, to scroll to and point out. */
  const [found, setFound] = useState<{ key: string } | null>(null);
  const [openPiece, setOpenPiece] = useState<string | null>(null);
  const [openArea, setOpenArea] = useState<string | null>(PART_DEFS[0].area);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const router = useRouter();
  const pathname = usePathname();
  const [popupStep, setPopupStep] = useState<PopupStep | null>(null);
  const [, reread] = useState(0);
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
      delete document.body.dataset.pi3dHintPart;
      style.remove();
    };
  }, []);

  // Close the example popup when leaving the editor.
  useEffect(() => {
    if (mode !== 'edit') return;
    return () => {
      previewPopup(null);
      setPopupStep(null);
    };
  }, [mode]);

  const showPopup = (step: PopupStep | null) => {
    previewPopup(step);
    setPopupStep(step);
    if (step && !pathname?.startsWith('/products')) router.push('/products');
    // Once it's open, read the part's current look from it
    setTimeout(() => reread((n) => n + 1), 200);
  };

  useEffect(() => {
    if (!found) return;
    const row = document.querySelector<HTMLElement>(`.secret-panel [data-setting="${found.key}"]`);
    if (!row) return;
    row.scrollIntoView({ block: 'center', behavior: 'smooth' });
    row.classList.add('pi3d-found');
    const timer = setTimeout(() => row.classList.remove('pi3d-found'), 2500);
    return () => {
      clearTimeout(timer);
      row.classList.remove('pi3d-found');
    };
  }, [found]);

  // Pick mode: click any marked part of the page to edit it.
  useEffect(() => {
    if (!picking) return;
    document.body.classList.add('pi3d-picking');
    let hovered: Element | null = null;
    const partAt = (t: EventTarget | null) => {
      const el = t instanceof Element ? t.closest('[data-part]') : null;
      return el && !el.closest('.secret-panel') && el.closest('.grain-overlay') ? el : null;
    };
    const over = (e: MouseEvent) => {
      const el = partAt(e.target);
      if (hovered && hovered !== el) hovered.classList.remove('pi3d-pick-hover');
      if (el) el.classList.add('pi3d-pick-hover');
      hovered = el;
    };
    const click = (e: MouseEvent) => {
      if (e.target instanceof Element && e.target.closest('.secret-panel')) return;
      e.preventDefault();
      e.stopPropagation();
      const el = partAt(e.target);
      const id = el?.getAttribute('data-part');
      if (id && PART_BY_ID.has(id)) {
        setSelectedPart(id);
        setOpenArea(PART_BY_ID.get(id)!.area);
        setPicking(false);
      }
    };
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') setPicking(false); };
    document.addEventListener('mouseover', over, true);
    document.addEventListener('click', click, true);
    document.addEventListener('keydown', key);
    return () => {
      document.body.classList.remove('pi3d-picking');
      hovered?.classList.remove('pi3d-pick-hover');
      document.removeEventListener('mouseover', over, true);
      document.removeEventListener('click', click, true);
      document.removeEventListener('keydown', key);
    };
  }, [picking]);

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

  /** Changes one part's settings; undefined values go back to the original. */
  const setPart = (id: string, patch: PartStyle, key: string) => {
    if (!draft) return;
    const parts = { ...(draft.tokens.parts ?? {}) };
    const merged = Object.fromEntries(Object.entries({ ...parts[id], ...patch }).filter(([, v]) => v !== undefined)) as PartStyle;
    if (Object.keys(merged).length) parts[id] = merged;
    else delete parts[id];
    setTokens({ parts }, key);
  };
  const setPiece = (id: PieceId, patch: PieceSettings, key: string) => {
    if (!draft) return;
    const pieces = { ...(draft.tokens.pieces ?? {}) };
    pieces[id] = { ...pieces[id], ...patch };
    setTokens({ pieces }, key);
  };
  const setWord = (id: string, text: string | undefined) => {
    if (!draft) return;
    const words = { ...(draft.tokens.words ?? {}) };
    if (text === undefined) delete words[id];
    else words[id] = text.slice(0, WORD_MAX);
    setTokens({ words }, `word-${id}`);
  };

  /** Remembers which weights a chosen Google Font has, so they get loaded. */
  const withWeights = (family: string, weights?: string): ThemeTokens =>
    weights && draft ? { fontWeights: { ...(draft.tokens.fontWeights ?? {}), [family]: weights } } : {};
  const undo = () => { lastChange.current.key = ''; setStep((s) => Math.max(0, s - 1)); };
  const redo = () => { lastChange.current.key = ''; setStep((s) => Math.min(history.length - 1, s + 1)); };

  /** Hovering or focusing a control outlines what it changes on the page. */
  const hint = (key: TokenKey) => ({
    'data-setting': key,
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
    setSelectedPart(null);
    setPicking(false);
    setSearch('');
    setFound(null);
    setOpenPiece(null);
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

  const persist = async (list: ThemeRecord[], message: string, opensWith = start) => {
    setSaving(true);
    setError('');
    const problem = await saveThemes(list, opensWith);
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
    let message = `Saved “${themeLabel(finished)}”. Visitors can pick it from the version menu${finished.hidden ? ' once you unhide it' : ''}.`;
    let opensWith = start;
    if (editingVersion === start) {
      opensWith = canStart(finished) ? version : DEFAULT_VERSION;
      if (opensWith !== version) message += ` Because it’s hidden, the site opens on v${DEFAULT_VERSION} again.`;
    }
    persist(list, message, opensWith);
  };

  const chooseStart = (version: string) => {
    const theme = themes.find((t) => t.version === version);
    if (theme) persist(themes, `The site now opens on “${themeLabel(theme)}”.`, version);
  };

  const remove = () => {
    if (!draft || editingVersion === null || draft.builtin) return;
    const wasStart = editingVersion === start;
    persist(
      themes.filter((t) => t.version !== editingVersion),
      `Deleted v${editingVersion}.${wasStart ? ` The site opens on v${DEFAULT_VERSION} again.` : ''}`,
      wasStart ? DEFAULT_VERSION : start,
    );
  };

  /** Opens whatever was picked from the search results. */
  const goTo = (target: SearchTarget) => {
    setSearch('');
    setPicking(false);
    const openPart = (id: string) => {
      setTab('parts');
      setSelectedPart(id);
      setOpenArea(PART_BY_ID.get(id)?.area ?? null);
    };
    if (target.kind === 'part') {
      openPart(target.id);
      setFound({ key: 'part' });
    } else if (target.kind === 'word') {
      const part = WORD_DEFS.find((d) => d.id === target.id)?.part;
      if (part) openPart(part);
      else {
        setTab('parts');
        setSelectedPart(null);
        setOpenSection('Words');
      }
      setFound({ key: `word-${target.id}` });
    } else if (target.kind === 'piece') {
      setTab('pieces');
      setOpenPiece(target.id);
      setFound({ key: `piece-${target.id}` });
    } else {
      if (target.place === 'easy' || target.place === 'pieces') setTab(target.place);
      else {
        setTab('parts');
        setSelectedPart(null);
        setOpenSection(target.place);
      }
      setFound({ key: target.key });
    }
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
        <FontPicker
          value={value}
          onChange={(family, weights) => setTokens({ ...Object.fromEntries(keys.map((k) => [k, family])), ...withWeights(family, weights) }, keys.join())}
        />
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


  // ── Parts and pieces ──────────────────────────────────────────────────────

  const hintPart = (id: string) => { document.body.dataset.pi3dHintPart = id; };
  const clearPartHint = () => { delete document.body.dataset.pi3dHintPart; };

  const segmented = <T extends string>(options: [T, string][], value: T | undefined, onPick: (v: T) => void) => (
    <div className="grid gap-1 rounded-lg bg-gray-100 p-1" style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}>
      {options.map(([v, label]) => (
        <button key={v} type="button" onClick={() => onPick(v)} className={`rounded-md py-1.5 text-xs font-bold ${value === v ? 'bg-white text-purple-700 shadow-sm' : 'text-gray-600'}`}>
          {label}
        </button>
      ))}
    </div>
  );

  const field = (label: string, help: string | null, control: React.ReactNode, reset?: () => void, changed?: boolean) => (
    <div className="flex flex-col gap-1 text-sm text-gray-800">
      <div className="flex items-center gap-2">
        <span className="flex-1 min-w-0">
          <span className="block font-semibold">{label}</span>
          {help && <span className="block text-xs text-gray-500">{help}</span>}
        </span>
        {changed && reset && (
          <button type="button" onClick={reset} className="text-xs font-semibold text-purple-700 hover:underline">put back</button>
        )}
      </div>
      {control}
    </div>
  );

  const colorInput = (value: string, onPick: (v: string) => void, label: string) => (
    <input type="color" aria-label={label} value={value} onChange={(e) => onPick(e.target.value.toUpperCase())} className="h-10 w-full cursor-pointer rounded-lg border border-gray-300 bg-white p-0.5" />
  );

  const range = (value: number, min: number, max: number, stepSize: number, onPick: (n: number) => void, ends?: [string, string]) => (
    <>
      <input type="range" min={min} max={max} step={stepSize} value={value} onChange={(e) => onPick(Number(e.target.value))} className="w-full accent-purple-600" />
      {ends && (
        <div className="flex justify-between text-[11px] text-gray-500">
          <span>{ends[0]}</span>
          <span>{ends[1]}</span>
        </div>
      )}
    </>
  );

  const checkbox = (label: string, checked: boolean, onPick: (v: boolean) => void) => (
    <label className="flex items-center gap-2 text-sm font-semibold text-gray-800">
      <input type="checkbox" checked={checked} onChange={(e) => onPick(e.target.checked)} className="accent-purple-600 h-5 w-5" />
      {label}
    </label>
  );

  const wordInput = (def: WordDef) => {
    const value = draft?.tokens.words?.[def.id] ?? def.default;
    const changed = draft?.tokens.words?.[def.id] !== undefined;
    const long = def.default.length > 40;
    const cls = `${inputCls} ${changed ? 'border-purple-400' : ''}`;
    return (
      <div key={def.id} data-setting={`word-${def.id}`} className="flex flex-col gap-1 rounded-lg text-sm text-gray-800">
        <div className="flex items-center gap-2">
          <span className="flex-1 min-w-0 font-semibold">{def.label}</span>
          {changed && (
            <button type="button" onClick={() => setWord(def.id, undefined)} className="text-xs font-semibold text-purple-700 hover:underline">put back</button>
          )}
        </div>
        {long ? (
          <textarea value={value} rows={2} maxLength={WORD_MAX} onChange={(e) => setWord(def.id, e.target.value)} className={`${cls} resize-none`} />
        ) : (
          <input type="text" value={value} maxLength={WORD_MAX} onChange={(e) => setWord(def.id, e.target.value)} className={cls} />
        )}
        {def.help && <span className="text-xs text-gray-500">{def.help}</span>}
        {changed && !value.trim() && <span className="text-xs text-amber-600">Empty, so the original words “{def.default}” will show.</span>}
      </div>
    );
  };

  const partWords = (id: string) => {
    const defs = WORD_DEFS.filter((d) => d.part === id);
    if (!defs.length) return null;
    return (
      <div className="flex flex-col gap-2 rounded-xl border border-gray-200 bg-gray-50 p-3">
        <p className="text-xs text-gray-500">Change what it says. Clear the box or tap “put back” to use the original words.</p>
        {defs.map(wordInput)}
      </div>
    );
  };

  const popupButtons = () => (
    <div className="flex flex-col gap-2 rounded-xl border border-gray-200 bg-gray-50 p-3">
      <p className="text-xs text-gray-500">Open an example of the popup to see your changes. Pick which step to look at. Nothing you do in the example is saved as an order.</p>
      <div className="flex flex-wrap gap-1.5">
        {POPUP_STEPS.map(([step, label]) => (
          <button key={step} type="button" onClick={() => showPopup(step)} className={`rounded-lg px-3 py-1.5 text-xs font-bold ${popupStep === step ? 'bg-purple-600 text-white' : 'bg-gray-100 text-gray-800 hover:bg-gray-200'}`}>
            {label}
          </button>
        ))}
        {popupStep && (
          <button type="button" onClick={() => showPopup(null)} className="rounded-lg px-3 py-1.5 text-xs font-bold text-purple-700 hover:underline">Close it</button>
        )}
      </div>
    </div>
  );

  const partEditor = (id: string) => {
    const def = PART_BY_ID.get(id);
    if (!def || !draft) return null;
    const p: PartStyle = draft.tokens.parts?.[id] ?? {};
    const page = readPartFromPage(id);
    const set = (patch: PartStyle, key: string) => setPart(id, patch, `${id}-${key}`);
    const highlight = resolved?.highlight ?? '#7B5EA7';
    const changed = Object.keys(p).length > 0;

    const header = (
      <div data-setting="part" className="flex items-center gap-2 rounded-lg">
        <button type="button" onClick={() => setSelectedPart(null)} className="flex-shrink-0 px-2 py-1.5 rounded-lg bg-gray-100 text-sm font-semibold text-gray-800">← Parts</button>
        <div className="flex-1 min-w-0">
          <p className="font-bold text-gray-800 truncate">{def.label}</p>
          <p className="text-xs text-gray-500">{def.help}</p>
          {def.area === POPUP_AREA && <div className="mt-2">{popupButtons()}</div>}
        </div>
      </div>
    );
    const followTheme = changed && (
      <button
        type="button"
        onClick={() => {
          const parts = { ...(draft.tokens.parts ?? {}) };
          delete parts[id];
          setTokens({ parts }, `${id}-reset`);
        }}
        className="w-full border border-gray-300 text-gray-700 rounded-lg py-2 text-sm font-semibold hover:bg-gray-50"
      >
        ↺ Put this part back to how it was
      </button>
    );

    if (def.kind === 'icon') {
      const color = p.color ?? page.color ?? draft.tokens.parts?.['hero.hexagon']?.color ?? '#7B5EA7';
      return (
        <div className="flex flex-col gap-3" onMouseEnter={() => hintPart(id)} onMouseLeave={clearPartHint}>
          {header}
          {field('Color', 'The color of the hexagon’s outline.', colorInput(color, (v) => set({ color: v }, 'color'), 'Logo color'), () => set({ color: undefined }, 'color'), p.color !== undefined)}
          {field('Thickness', 'How thick the hexagon’s outline is.', range(p.thickness ?? page.thickness, 1, 6, 0.5, (n) => set({ thickness: n }, 'thickness'), ['Thin', 'Thick']), () => set({ thickness: undefined }, 'thickness'), p.thickness !== undefined)}
          {field('Inside', 'Hollow shows only the outline. Filled colors in the middle. Glass makes the middle look like frosted glass.', segmented<HexFill>([['none', 'Hollow'], ['solid', 'Filled'], ['glass', 'Glass']], p.hexFill ?? 'none', (v) => set({ hexFill: v }, 'fill')), () => set({ hexFill: undefined, fillColor: undefined }, 'fill'), p.hexFill !== undefined)}
          {p.hexFill === 'solid' && field('Fill color', 'The color inside the hexagon.', colorInput(p.fillColor ?? color, (v) => set({ fillColor: v }, 'fillColor'), 'Fill color'))}
          {followTheme}
        </div>
      );
    }

    if (def.kind === 'stars') {
      return (
        <div className="flex flex-col gap-3" onMouseEnter={() => hintPart(id)} onMouseLeave={clearPartHint}>
          {header}
          {field('Filled stars', 'The color of the stars a reviewer gave.', colorInput(p.color ?? page.color ?? '#FACC15', (v) => set({ color: v }, 'color'), 'Filled star color'), () => set({ color: undefined }, 'color'), p.color !== undefined)}
          {field('Empty stars', 'The leftover gray stars on reviews with fewer than 5 stars.', colorInput(p.color2 ?? '#D1D5DB', (v) => set({ color2: v }, 'color2'), 'Empty star color'), () => set({ color2: undefined }, 'color2'), p.color2 !== undefined)}
          {followTheme}
        </div>
      );
    }

    if (def.kind === 'box') {
      const bg = p.background ?? page.background ?? resolved?.surface ?? '#FFFFFF';
      const border = p.borderColor ?? page.border ?? resolved?.border ?? '#FFFFFF';
      return (
        <div className="flex flex-col gap-3" onMouseEnter={() => hintPart(id)} onMouseLeave={clearPartHint}>
          {header}
          {field('Background color', 'The color that fills the box.', colorInput(bg, (v) => set({ background: v }, 'bg'), 'Background color'), () => set({ background: undefined, bgOpacity: undefined }, 'bg'), p.background !== undefined)}
          {field('See-through', 'Slide left to let the page behind show through the box. All the way right makes it a solid color.', range(p.bgOpacity ?? 100, 0, 100, 1, (n) => set({ bgOpacity: n, background: bg }, 'bgOpacity'), ['See-through', 'Solid']))}
          {field('Frosted blur', 'Blurs whatever shows through the box, like frosted glass. Only noticeable when the box is see-through.', range(p.blur ?? 0, 0, 40, 1, (n) => set({ blur: n }, 'blur'), ['None', 'Very frosted']), () => set({ blur: undefined }, 'blur'), p.blur !== undefined)}
          {field('Outline color', 'The color of the line around the edge of the box.', colorInput(border, (v) => set({ borderColor: v, borderWidth: p.borderWidth ?? 1 }, 'border'), 'Edge color'), () => set({ borderColor: undefined, borderOpacity: undefined, borderWidth: undefined }, 'border'), p.borderColor !== undefined || p.borderWidth !== undefined)}
          {field('Outline thickness', 'How thick the line around the box is. All the way left removes it.', range(p.borderWidth ?? 1, 0, 8, 1, (n) => set({ borderWidth: n, borderColor: border }, 'borderWidth'), ['None', 'Thick']))}
          {field('Outline strength', 'How strong or faint the outline color is.', range(p.borderOpacity ?? 100, 0, 100, 1, (n) => set({ borderOpacity: n, borderColor: border }, 'borderOpacity'), ['Faint', 'Solid']))}
          {field('Corners', 'Slide right for rounder corners, left for sharp square ones.', range(p.radius ?? page.radius, 0, 60, 1, (n) => set({ radius: n }, 'radius'), ['Square', 'Round']), () => set({ radius: undefined }, 'radius'), p.radius !== undefined)}
          {field('Shadow', 'A soft shadow under the box that makes it look like it’s floating.', range(p.shadow ?? 0, 0, 100, 5, (n) => set({ shadow: n }, 'shadow'), ['None', 'Strong']), () => set({ shadow: undefined }, 'shadow'), p.shadow !== undefined)}
          {followTheme}
        </div>
      );
    }

    if (def.kind === 'hexagon') {
      const hd = HEX_DEFAULTS[draft.base === '0.9' ? '1.1' : draft.base];
      const color = p.color ?? page.color ?? hd.color;
      const motion = p.motion ?? hd.motion;
      return (
        <div className="flex flex-col gap-3" onMouseEnter={() => hintPart(id)} onMouseLeave={clearPartHint}>
          {header}
          {field('Color', 'The color of the hexagon’s thick outline.', colorInput(color, (v) => set({ color: v }, 'color'), 'Hexagon color'), () => set({ color: undefined, color2: undefined }, 'color'), p.color !== undefined || p.color2 !== undefined)}
          {checkbox('Blend into a second color (corner to corner)', !!p.color2, (on) => set({ color: on ? color : p.color, color2: on ? highlight : undefined }, 'color2-on'))}
          {p.color2 && field('Second color', 'The outline blends from the first color in the top left into this one in the bottom right.', colorInput(p.color2, (v) => set({ color2: v }, 'color2'), 'Second hexagon color'))}
          {field('Thickness', 'How thick the hexagon’s outline is.', range(p.thickness ?? hd.thickness, 2, 40, 1, (n) => set({ thickness: n }, 'thickness'), ['Thin', 'Thick']), () => set({ thickness: undefined }, 'thickness'), p.thickness !== undefined)}
          {field('Inside', 'Hollow shows only the outline. Filled colors in the middle. Glass makes the middle look like frosted glass.', segmented<HexFill>([['none', 'Hollow'], ['solid', 'Filled'], ['glass', 'Glass']], p.hexFill ?? hd.hexFill, (v) => set({ hexFill: v }, 'fill')), () => set({ hexFill: undefined, fillColor: undefined }, 'fill'), p.hexFill !== undefined)}
          {p.hexFill === 'solid' && field('Fill color', 'The color inside the hexagon.', colorInput(p.fillColor ?? color, (v) => set({ fillColor: v }, 'fillColor'), 'Fill color'))}
          {field('Movement', 'Float: bobs gently up and down (like 1.0). Drift: sways and tilts slowly (like 1.1). Spin: turns in circles. Still: doesn’t move.', segmented<HexMotion>([['float', 'Float'], ['drift', 'Drift'], ['spin', 'Spin'], ['still', 'Still']], motion, (v) => set({ motion: v }, 'motion')), () => set({ motion: undefined, speed: undefined }, 'motion'), p.motion !== undefined || p.speed !== undefined)}
          {motion !== 'still' && field('Speed', 'How fast the hexagon moves.', range(p.speed ?? 100, 10, 400, 10, (n) => set({ speed: n }, 'speed'), ['Slow', 'Fast']))}
          {checkbox('Flips around when someone clicks it', p.clickSpin ?? true, (v) => set({ clickSpin: v ? undefined : false }, 'click'))}
          {followTheme}
        </div>
      );
    }

    // The words' color was picked by us (to stay readable), not by the admin
    const autoWords = p.color === undefined || (p.background !== undefined && p.color === readableOn(p.background));
    const isButton = def.kind === 'button';
    const font = p.font ?? page.font;
    const weights = (draft.tokens.fontWeights?.[font]?.split(';').map(Number)) ?? [100, 200, 300, 400, 500, 600, 700, 800, 900];
    const textColor = p.color ?? page.color ?? resolved?.text ?? '#000000';
    return (
      <div className="flex flex-col gap-3" onMouseEnter={() => hintPart(id)} onMouseLeave={clearPartHint}>
        {header}
        {partWords(id)}
        {def.kind === 'button' && field('Button color', 'The color of the button itself. The words switch to black or white so they stay easy to read.', colorInput(p.background ?? page.background ?? resolved?.accent ?? '#F5C842', (v) => set({ background: v, color: autoWords ? readableOn(v) : p.color, fill: p.fill ?? 'solid' }, 'bg'), 'Button color'), () => set({ background: undefined, ...(autoWords && p.fill === 'solid' ? { color: undefined, fill: undefined } : {}) }, 'bg'), p.background !== undefined)}
        {field('Font', 'The style of the letters. Pick one from the list, or search any Google Font by name or type (like “handwriting”).', (
          <FontPicker
            value={font}
            onChange={(family, w) => {
              const parts = { ...(draft.tokens.parts ?? {}) };
              parts[id] = { ...parts[id], font: family };
              setTokens({ parts, ...withWeights(family, w) }, `${id}-font`);
            }}
          />
        ), () => set({ font: undefined }, 'font'), p.font !== undefined)}
        {field('Boldness', 'How thick the letters are. Some fonts only come in a few thicknesses.', (
          <select value={p.weight ?? page.weight} onChange={(e) => set({ weight: Number(e.target.value) }, 'weight')} className={inputCls}>
            {weights.map((w) => (
              <option key={w} value={w}>{WEIGHT_NAMES[w] ?? w} ({w})</option>
            ))}
          </select>
        ), () => set({ weight: undefined }, 'weight'), p.weight !== undefined)}
        <div className="flex gap-4">
          {checkbox('Italic', p.italic ?? page.italic, (v) => set({ italic: v }, 'italic'))}
          {checkbox('ALL CAPS', p.caps ?? page.caps, (v) => set({ caps: v }, 'caps'))}
        </div>
        {field('Letter style', 'Solid: plain colored letters. Outline: only the edges of the letters. Glass: shiny see-through letters (like 1.2). 2 colors: letters that blend from one color to another.', segmented<FillStyle>([['solid', 'Solid'], ['outline', 'Outline'], ['glass', 'Glass'], ['gradient', '2 colors']], p.fill, (v) => set({ fill: v, color: p.color ?? textColor, color2: v === 'gradient' ? p.color2 ?? highlight : p.color2 }, 'fill')), () => set({ fill: undefined, color: undefined, color2: undefined }, 'fill'), p.fill !== undefined || p.color !== undefined)}
        {field(p.fill === 'gradient' ? 'First color' : isButton ? 'Word color' : 'Color', p.fill === 'gradient' ? 'The color the letters start with on the left.' : isButton ? 'The color of the words on the button. For the button itself, use “Button color” at the top.' : 'The color of the letters.', colorInput(textColor, (v) => set({ color: v }, 'color'), 'Text color'))}
        {p.fill === 'gradient' && field('Second color', 'The color the letters blend into on the right.', colorInput(p.color2 ?? highlight, (v) => set({ color2: v }, 'color2'), 'Second text color'))}
        {field('Glow', 'A colored light that shines around the letters. Pick the color, then slide right for a bigger glow. All the way left turns it off.', (
          <div className="flex items-center gap-2">
            <input type="color" aria-label="Glow color" value={p.glow ?? highlight} onChange={(e) => set({ glow: e.target.value.toUpperCase(), glowSize: p.glowSize ?? 16 }, 'glow')} className="h-10 w-12 flex-shrink-0 cursor-pointer rounded-lg border border-gray-300 bg-white p-0.5" />
            <input type="range" min={0} max={60} value={p.glow ? p.glowSize ?? 16 : 0} onChange={(e) => { const n = Number(e.target.value); set(n ? { glow: p.glow ?? highlight, glowSize: n } : { glow: undefined, glowSize: undefined }, 'glowSize'); }} className="flex-1 accent-purple-600" />
          </div>
        ), () => set({ glow: undefined, glowSize: undefined }, 'glow'), p.glow !== undefined)}
        {field('Shadow', 'A dark shadow under the letters that makes them stand out from the background.', range(p.shadow ?? 0, 0, 100, 5, (n) => set({ shadow: n || undefined }, 'shadow'), ['None', 'Strong']), () => set({ shadow: undefined }, 'shadow'), p.shadow !== undefined)}
        {followTheme}
      </div>
    );
  };

  const pieceSettings = (id: PieceId, piece: PieceSettings) => {
    const set = (patch: PieceSettings, key: string) => setPiece(id, patch, `${id}-${key}`);
    switch (id) {
      case 'grid':
        return (
          <>
            {field('Line color', 'The color of the grid lines.', colorInput(piece.color!, (v) => set({ color: v }, 'color'), 'Grid color'))}
            {field('Strength', 'How easy the grid lines are to see.', range(piece.opacity!, 0, 40, 1, (n) => set({ opacity: n }, 'opacity'), ['Faint', 'Strong']))}
            {field('Square size', 'How big each square of the grid is.', range(piece.size!, 16, 160, 4, (n) => set({ size: n }, 'size'), ['Small', 'Big']))}
            {field('Brightest spot', 'Where the grid shows most clearly before it fades out.', segmented<'right' | 'center'>([['right', 'On the right'], ['center', 'In the middle']], piece.focus, (v) => set({ focus: v }, 'focus')))}
            {field('How far it reaches', 'Slide right to let the grid reach further before it fades away.', range(piece.fade!, 30, 100, 1, (n) => set({ fade: n }, 'fade'), ['Small area', 'Everywhere']))}
          </>
        );
      case 'ring':
        return (
          <>
            {field('Dot color', 'The color of the dots.', colorInput(piece.color!, (v) => set({ color: v }, 'color'), 'Ring color'))}
            {field('Strength', 'How easy the dots are to see.', range(piece.opacity!, 0, 100, 1, (n) => set({ opacity: n }, 'opacity'), ['Faint', 'Solid']))}
            {field('Dot length', 'Slide right to turn the dots into longer dashes.', range(piece.dot!, 1, 20, 1, (n) => set({ dot: n }, 'dot'), ['Dots', 'Dashes']))}
            {field('Space between dots', 'How much empty space there is between each dot.', range(piece.spacing!, 2, 40, 1, (n) => set({ spacing: n }, 'spacing'), ['Close', 'Far apart']))}
            {field('Turn speed', 'Slide left to spin faster, right to spin slower.', range(piece.speed!, 5, 300, 5, (n) => set({ speed: n }, 'speed'), ['Fast', 'Slow']))}
          </>
        );
      case 'hexGlow':
        return (
          <>
            {field('Size', 'Small sits right behind the hexagon (like 1.0). Big spreads across the right side of the page (like 1.1).', segmented<'small' | 'big'>([['small', 'Small (1.0)'], ['big', 'Big (1.1)']], piece.big ? 'big' : 'small', (v) => set({ big: v === 'big' }, 'big')))}
            {field('Color', 'The color of the glow.', colorInput(piece.color!, (v) => set({ color: v }, 'color'), 'Glow color'))}
            {field('Strength', 'How bright the glow is.', range(piece.strength!, 0, 300, 5, (n) => set({ strength: n }, 'strength'), ['Faint', 'Strong']))}
          </>
        );
      case 'cornerGlows':
        return (
          <>
            <p className="text-xs text-gray-500">The color of each of the three glows.</p>
            <div className="grid grid-cols-3 gap-2">
              {field('Left', null, colorInput(piece.color!, (v) => set({ color: v }, 'color'), 'Left glow color'))}
              {field('Top right', null, colorInput(piece.color2!, (v) => set({ color2: v }, 'color2'), 'Top right glow color'))}
              {field('Bottom', null, colorInput(piece.color3!, (v) => set({ color3: v }, 'color3'), 'Bottom glow color'))}
            </div>
            {field('Strength', 'How bright the corner glows are.', range(piece.strength!, 0, 300, 5, (n) => set({ strength: n }, 'strength'), ['Faint', 'Strong']))}
          </>
        );
      case 'pulse':
        return field('Pulse color', 'The color of the glow that pulses around the buttons. It matches each button until you pick one here.', colorInput(draft?.tokens.pieces?.pulse?.color ?? resolved?.accent ?? piece.color!, (v) => set({ color: v }, 'color'), 'Pulse color'));
      case 'zigzag':
        return field('How far up and down', 'How much higher and lower the cards sit. All the way left makes a straight line.', range(piece.size!, 0, 40, 1, (n) => set({ size: n }, 'size'), ['A little', 'A lot']));
    }
  };

  const piecesTab = () => {
    if (!draft) return null;
    const pieces = resolvePieces(draft.base, draft.tokens.pieces);
    return (
      <div className="flex flex-col gap-2">
        <p className="text-xs text-gray-500">Extra decorations that each version has, like 1.1’s spinning dots or 1.0’s pulsing buttons. Tick a box to add one to this theme, then tap its name to change how it looks.</p>
        {PIECES.map(({ id, name, help, from }) => {
          const piece = pieces[id];
          const changed = !!draft.tokens.pieces?.[id];
          const open = piece.on && openPiece === id;
          return (
            <div key={id} data-setting={`piece-${id}`} className="rounded-xl border border-gray-200 bg-white overflow-hidden">
              <div className="flex items-center gap-3 px-3 py-2">
                <input type="checkbox" aria-label={`${name} on or off`} checked={!!piece.on} onChange={(e) => { setPiece(id, { on: e.target.checked }, `${id}-on`); if (e.target.checked) setOpenPiece(id); }} className="accent-purple-600 h-5 w-5 flex-shrink-0" />
                <button type="button" onClick={() => piece.on && setOpenPiece(open ? null : id)} className="flex-1 min-w-0 text-left">
                  <span className="block text-sm font-semibold text-gray-800">{name} <span className="text-[10px] font-bold text-gray-400 uppercase">from {from}</span></span>
                  <span className="block text-xs text-gray-500">{help}</span>
                </button>
                {piece.on && <span aria-hidden="true" className="text-gray-400">{open ? '▲' : '▼'}</span>}
              </div>
              {open && (
                <div className="flex flex-col gap-3 border-t border-gray-100 bg-gray-50 p-3">
                  {pieceSettings(id, piece)}
                  {changed && (
                    <button
                      type="button"
                      onClick={() => {
                        const rest = { ...(draft.tokens.pieces ?? {}) };
                        delete rest[id];
                        setTokens({ pieces: rest }, `${id}-reset`);
                      }}
                      className="w-full border border-gray-300 text-gray-700 rounded-lg py-2 text-sm font-semibold hover:bg-white"
                    >
                      ↺ Put this back to how {draft.base} had it
                    </button>
                  )}
                </div>
              )}
            </div>
          );
        })}
        <div className="rounded-xl border border-gray-200 bg-white p-3 flex flex-col gap-3">
          {toggleRow('Floating color blobs', 'blobs', 'Big blurry spots of color that slowly float around behind everything (from 1.2).')}
          {resolved?.blobs && (
            <>
              {sliderRow('Blob brightness', 'blobOpacity', 'How bright and noticeable the color spots are.', ['Faint', 'Bright'])}
              {sliderRow('Blob speed', 'blobSpeed', 'How fast the color spots float around.', ['Still', 'Fast'])}
              {colorRow('Blob 1', 'blob1', 'Color of the first blob')}
              {colorRow('Blob 2', 'blob2', 'Color of the second blob')}
              {colorRow('Blob 3', 'blob3', 'Color of the third blob')}
              {colorRow('Blob 4', 'blob4', 'Color of the fourth blob')}
            </>
          )}
        </div>
        <div className="rounded-xl border border-gray-200 bg-white p-3">
          {sliderRow('Grain', 'grain', 'A fine speckled texture over the whole page, like an old photo.', ['None', 'Heavy'])}
        </div>
      </div>
    );
  };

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
    const results = searchSettings(search, draft.tokens.words);
    const searching = !!search.trim();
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

        {/* Search */}
        <div className="flex flex-col gap-1.5">
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && results[0]) goTo(results[0].target);
              if (e.key === 'Escape') setSearch('');
            }}
            aria-label="Search settings"
            placeholder="🔍 Find a setting, like “button” or “font”"
            className={inputCls}
          />
          {searching && results.map((res) => (
            <button
              key={`${res.target.kind}-${'id' in res.target ? res.target.id : res.target.key}`}
              type="button"
              onClick={() => goTo(res.target)}
              className="flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-3 py-2 text-left hover:border-purple-400 hover:bg-purple-50"
            >
              <span className="flex-1 min-w-0 text-sm font-semibold text-gray-800 break-words">{res.label}</span>
              <span className="flex-shrink-0 text-xs text-gray-500">{res.where}</span>
              <span aria-hidden="true" className="text-gray-400">›</span>
            </button>
          ))}
          {searching && results.length === 0 && (
            <p className="text-sm text-gray-600">Nothing matches “{search.trim()}”. Try a simpler word, like “color”, “title” or “corners”.</p>
          )}
        </div>

        {!searching && <>
        {/* Tabs */}
        <div className="grid grid-cols-3 gap-1 rounded-lg bg-gray-100 p-1" role="tablist">
          {(['easy', 'parts', 'pieces'] as Tab[]).map((t) => (
            <button
              key={t}
              type="button"
              role="tab"
              aria-selected={tab === t}
              onClick={() => setTab(t)}
              className={`rounded-md py-1.5 text-sm font-bold ${tab === t ? 'bg-white text-purple-700 shadow-sm' : 'text-gray-600'}`}
            >
              {t === 'easy' ? 'Easy' : t === 'parts' ? 'Parts' : 'Pieces'}
            </button>
          ))}
        </div>

        {tab === 'easy' && (
          <>
            <div data-setting="presets" className="flex flex-col gap-2 rounded-lg">
              <p className="text-sm font-bold text-gray-800">Pick a look</p>
              <p className="text-xs text-gray-500 -mt-1">Tap one to change all the colors at once. Fonts and shapes stay the same.</p>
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

            <div data-setting="oneColor" className="flex flex-col gap-2 rounded-xl border border-gray-200 bg-gray-50 p-3">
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
              {colorRow('Background', 'background', 'The main color behind the whole page.')}
              {colorRow('Boxes', 'surface', 'The color of cards and boxes, like product cards, review cards, the ordering popup and this menu.')}
              {colorRow('Text', 'text', 'The color of titles and most of the writing.')}
              {colorRow('Buttons', 'accent', 'The color of the main buttons. The words on them switch to black or white automatically.', (v) => ({ accentText: readableOn(v) }))}
              {fontRow('Font', ['fontHeading', 'fontBody'], 'The letter style for titles and writing.')}
              <div className="flex flex-col gap-1 text-sm text-gray-800" {...hint('radius')}>
                <div className="flex items-center gap-2">
                  <span className="flex-1">
                    <span className="block font-semibold">Corners</span>
                    <span className="block text-xs text-gray-500">Slide right for rounder corners on boxes and buttons.</span>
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
                    <span className="block text-xs text-gray-500">Slide right to turn boxes into frosted glass you can see through.</span>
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
              {toggleRow('Floating color blobs', 'blobs', 'Big blurry spots of color that slowly float around behind everything.')}
            </div>
          </>
        )}

        {tab === 'easy' && <p className="-mt-1 text-xs text-gray-500">The quickest way to change the whole look: pick ready-made colors or tweak the basics.</p>}
        {tab === 'parts' && !selectedPart && <p className="-mt-1 text-xs text-gray-500">Change one thing at a time, like just the “3D” title or just the review cards. Click something on the page, or pick it from the list.</p>}

        {tab === 'parts' && (selectedPart ? partEditor(selectedPart) : (
          <div className="flex flex-col gap-2">
            <button
              type="button"
              onClick={() => setPicking(!picking)}
              className={`w-full rounded-lg py-2.5 text-sm font-bold ${picking ? 'bg-pink-500 text-white animate-pulse' : 'bg-purple-600 text-white hover:bg-purple-700'}`}
            >
              {picking ? '👆 Now click the thing you want to change (Esc to stop)' : '🎯 Click something on the page to change it'}
            </button>
            {Array.from(new Set(PART_DEFS.map((d) => d.area))).map((area) => (
              <div key={area} className="flex flex-col gap-1">
                <button
                  type="button"
                  onClick={() => setOpenArea(openArea === area ? null : area)}
                  aria-expanded={openArea === area}
                  className="mt-1 flex items-center justify-between rounded-lg bg-gray-100 px-3 py-2 text-left text-xs font-bold uppercase tracking-wide text-gray-600 hover:bg-gray-200"
                >
                  <span>
                    {area}
                    {PART_DEFS.some((d) => d.area === area && draft.tokens.parts?.[d.id]) && <span className="ml-2 text-purple-600">●</span>}
                  </span>
                  <span aria-hidden="true">{openArea === area ? '▲' : '▼'}</span>
                </button>
                {openArea === area && area === POPUP_AREA && popupButtons()}
                {openArea === area && PART_DEFS.filter((d) => d.area === area).map((d) => {
                  const partChanged = !!draft.tokens.parts?.[d.id];
                  return (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => { clearPartHint(); setSelectedPart(d.id); }}
                      onMouseEnter={() => hintPart(d.id)}
                      onMouseLeave={clearPartHint}
                      className="flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-3 py-2 text-left hover:border-purple-400 hover:bg-purple-50"
                    >
                      <span className="flex-1 min-w-0">
                        <span className="block text-sm font-semibold text-gray-800">{d.label}</span>
                        <span className="block text-xs text-gray-500">{d.help}</span>
                      </span>
                      {partChanged && <span className="flex-shrink-0 rounded-full bg-purple-100 px-2 py-0.5 text-[10px] font-bold text-purple-700">CHANGED</span>}
                      <span aria-hidden="true" className="text-gray-400">›</span>
                    </button>
                  );
                })}
              </div>
            ))}
            <p className="mt-1 text-xs font-bold uppercase tracking-wide text-gray-500">Whole site</p>
            <p className="-mt-1 text-xs text-gray-500">Settings that change every page at once. Anything you changed above keeps its own look.</p>
            <Section title="Colors" hint="Every color on the page" open={openSection === 'Colors'} onToggle={() => toggleSection('Colors')}>
              {colorRow('Background', 'background', 'The main color behind the whole page.')}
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
              {!!resolved.background2 && colorRow('Second background color', 'background2', 'The page fades into this color toward the bottom.')}
              {colorRow('Header and footer', 'header', 'The top bar (after you scroll) and the bottom bar.')}
              {colorRow('Boxes', 'surface', 'The color of cards and boxes, like product cards, review cards, the ordering popup and this menu.')}
              {colorRow('Text', 'text', 'The color of titles and most of the writing.')}
              {colorRow('Faded text', 'textDim', 'Lighter writing for less important things, like descriptions and small notes.')}
              {colorRow('Buttons', 'accent', 'The color of the main buttons.')}
              {colorRow('Button text', 'accentText', 'The color of the words on the main buttons.')}
              {colorRow('Highlights', 'highlight', 'An extra color for small eye-catching things like labels and badges. In themes built on 1.0, price tags too.')}
              {colorRow('Borders', 'border', 'The thin lines around boxes and the menu.')}
            </Section>
            <Section title="Fonts" hint="Letter styles and size" open={openSection === 'Fonts'} onToggle={() => toggleSection('Fonts')}>
              {fontRow('Headings', ['fontHeading'], 'The letter style for big titles.')}
              {fontRow('Text', ['fontBody'], 'The letter style for normal writing.')}
              {fontRow('Small labels', ['fontMono'], 'The letter style for small labels and tags.')}
              {sliderRow('Size', 'textSize', 'Makes all the writing (and the space around it) bigger or smaller.', ['Smaller', 'Bigger'])}
            </Section>
            <Section title="See-through" hint="Glass, frosted blur and solidness" open={openSection === 'Effects'} onToggle={() => toggleSection('Effects')}>
              {sliderRow('Boxes', 'surfaceOpacity', 'Slide left to let the page show through cards and boxes, right to make them solid.', ['See-through', 'Solid'])}
              {sliderRow('Header and footer', 'headerOpacity', 'Slide left to let the page show through the top and bottom bars.', ['See-through', 'Solid'])}
              {sliderRow('Borders', 'borderOpacity', 'How strong or faint the lines around boxes are.', ['Invisible', 'Strong'])}
              {sliderRow('Frosted glass', 'blur', 'Blurs whatever shows through see-through boxes and bars, like frosted glass.', ['Clear', 'Very frosted'])}
            </Section>
            <Section title="Words" hint="Change what any fixed text on the site says" open={openSection === 'Words'} onToggle={() => toggleSection('Words')}>
              <p className="text-xs text-gray-500">Every fixed bit of writing on the site. Product names, prices and descriptions aren’t changed here. Clear a box to go back to the original words.</p>
              {Array.from(new Set(WORD_DEFS.map((d) => d.area))).map((area) => (
                <div key={area} className="flex flex-col gap-2">
                  <p className="mt-1 text-xs font-bold uppercase tracking-wide text-gray-500">{area}</p>
                  {WORD_DEFS.filter((d) => d.area === area).map(wordInput)}
                </div>
              ))}
            </Section>
            <Section title="Shape" hint="Corners and borders" open={openSection === 'Shape'} onToggle={() => toggleSection('Shape')}>
              {sliderRow('Box corners', 'radius', 'Slide right for rounder corners on cards and boxes.', ['Square', 'Round'])}
              {sliderRow('Button corners', 'buttonRadius', 'Slide right for rounder buttons. All the way right makes them fully rounded at the ends.', ['Square', 'Pill'])}
              {sliderRow('Box borders', 'borderWidth', 'How thick the line around cards and boxes is. All the way left removes it.', ['None', 'Thick'])}
            </Section>
          </div>
        ))}

        {tab === 'pieces' && piecesTab()}
        </>}

            {!draft.builtin && (
              <label className="flex items-center gap-3 rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm text-gray-800">
                <input type="checkbox" checked={!!draft.hidden} onChange={(e) => commit({ ...draft, hidden: e.target.checked }, 'hidden')} className="accent-purple-600 h-5 w-5" />
                <span>
                  <span className="block font-semibold">Hide from visitors</span>
                  <span className="block text-xs text-gray-500">Keep it out of the version menu while you work on it</span>
                </span>
              </label>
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
        <p className="text-xs text-gray-500">The looks visitors can pick from the version menu at the top of the site. Each one also changes the ordering popup and this menu.</p>
      </div>
      {notice && <p className="rounded-lg bg-green-50 border border-green-200 px-3 py-2 text-sm font-semibold text-green-800">{notice}</p>}
      <button type="button" onClick={startAdd} className="w-full bg-purple-600 hover:bg-purple-700 text-white rounded-lg py-2.5 text-sm font-bold">
        + Make a new theme
      </button>
      <label className="flex flex-col gap-1 rounded-xl border border-gray-200 bg-white p-3 text-sm text-gray-800">
        <span className="font-semibold">First theme people see</span>
        <select value={start} disabled={saving} onChange={(e) => chooseStart(e.target.value)} className={inputCls}>
          {themes.filter((t) => t.base !== '0.9').map((t) => (
            <option key={t.version} value={t.version} disabled={!canStart(t)}>
              v{themeLabel(t)}{t.hidden ? ' (hidden, unhide it first)' : ''}
            </option>
          ))}
        </select>
        <span className="text-xs text-gray-500">The site opens on this one. People who already picked a theme from the version menu keep theirs.</span>
      </label>
      {error && <p role="alert" className="text-sm font-semibold text-red-600">{error}</p>}
      <div className="flex flex-col gap-1">
        {themes.map((t) => {
          const edited = t.builtin && Object.keys(t.tokens).length > 0;
          const status = t.base === '0.9' ? "can't be edited" : t.builtin ? (edited ? 'original, changed' : 'original') : `your theme · built on ${t.base}`;
          return (
            <div key={t.version} className="w-full px-3 py-2 text-sm rounded-lg border bg-white border-gray-200 text-gray-700 flex items-center gap-3">
              <Swatch tokens={resolveTokens(t)} />
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-gray-800 break-words">v{themeLabel(t)}</p>
                <p className="text-xs text-gray-500">{status}{t.hidden ? ' · hidden' : ''}{t.version === start ? ' · people see this first' : ''}</p>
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
