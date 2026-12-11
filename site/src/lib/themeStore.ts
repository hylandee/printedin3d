'use client';

import { useSyncExternalStore } from 'react';
import { createClient } from '@/lib/supabase/client';
import {
  BUILTIN_THEMES,
  DEFAULT_VERSION,
  ThemeRecord,
  mergeThemes,
  toStored,
} from '@/lib/themes';

// Visitor's chosen version (kept from before themes were editable), the base
// design of that version (read by AppIconSync), and a cache of the theme list
// so the right theme shows before the database answers.
const SELECTED_KEY = 'pi3d-design-version';
const LEGACY_KEY = 'pi3d-design';
export const BASE_KEY = 'pi3d-design-base';
const CACHE_KEY = 'pi3d-themes-cache';
const ROW_ID = 'themes';

export const VERSION_CHANGED_EVENT = 'pi3d-version-changed';
const THEMES_CHANGED_EVENT = 'pi3d-themes-changed';

interface ThemeState {
  themes: ThemeRecord[];
  selected: string;
  /** Theme being edited in the admin menu; shown instead of the selected one. */
  preview: ThemeRecord | null;
}

const INITIAL: ThemeState = { themes: BUILTIN_THEMES, selected: DEFAULT_VERSION, preview: null };
let state: ThemeState = INITIAL;
const listeners = new Set<() => void>();

function setState(patch: Partial<ThemeState>) {
  state = { ...state, ...patch };
  listeners.forEach((l) => l());
}

function readSelected(): string {
  try {
    const saved = localStorage.getItem(SELECTED_KEY);
    if (saved) return saved;
    if (localStorage.getItem(LEGACY_KEY) === 'old') return '1.0';
  } catch {}
  return DEFAULT_VERSION;
}

/** The theme to show: the admin's preview, else the visitor's choice if it
 * exists and isn't hidden, else the default. */
export function activeTheme(s: ThemeState): ThemeRecord {
  if (s.preview) return s.preview;
  const chosen = s.themes.find((t) => t.version === s.selected && !t.hidden);
  return chosen ?? s.themes.find((t) => t.version === DEFAULT_VERSION) ?? BUILTIN_THEMES[3];
}

function rememberBase() {
  try {
    const chosen = state.themes.find((t) => t.version === state.selected && !t.hidden);
    localStorage.setItem(BASE_KEY, chosen?.base ?? DEFAULT_VERSION);
  } catch {}
}

async function fetchThemes() {
  try {
    const supabase = createClient();
    const { data, error } = await supabase
      .from('product_states')
      .select('values')
      .eq('id', ROW_ID)
      .maybeSingle();
    if (error) return;
    const raw = data?.values?.[0] ?? null;
    setState({ themes: mergeThemes(raw ? JSON.parse(raw) : null) });
    try {
      localStorage.setItem(CACHE_KEY, raw ?? '');
    } catch {}
    rememberBase();
  } catch {}
}

let started = false;

/** Loads the theme list once per page; safe to call from several components. */
export function initThemeStore() {
  if (started || typeof window === 'undefined') return;
  started = true;
  try {
    const cached = localStorage.getItem(CACHE_KEY);
    setState({ selected: readSelected(), themes: mergeThemes(cached ? JSON.parse(cached) : null) });
  } catch {
    setState({ selected: readSelected() });
  }
  fetchThemes();
  const onVersion = () => setState({ selected: readSelected() });
  window.addEventListener(VERSION_CHANGED_EVENT, onVersion);
  window.addEventListener('storage', onVersion);
  window.addEventListener(THEMES_CHANGED_EVENT, () => { fetchThemes(); });
}

export function setSelectedVersion(version: string) {
  setState({ selected: version });
  try {
    localStorage.setItem(SELECTED_KEY, version);
  } catch {}
  rememberBase();
  window.dispatchEvent(new Event(VERSION_CHANGED_EVENT));
}

export function setThemePreview(theme: ThemeRecord | null) {
  setState({ preview: theme });
}

/** Admin only (enforced by RLS on product_states). Returns an error message, or null. */
export async function saveThemes(themes: ThemeRecord[]): Promise<string | null> {
  try {
    const supabase = createClient();
    const { error } = await supabase.from('product_states').upsert({
      id: ROW_ID,
      values: [JSON.stringify(toStored(themes))],
      updated_at: new Date().toISOString(),
    });
    if (error) return error.message;
    setState({ themes: mergeThemes(toStored(themes)) });
    window.dispatchEvent(new Event(THEMES_CHANGED_EVENT));
    return null;
  } catch (e) {
    return e instanceof Error ? e.message : 'Could not save';
  }
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

export function useThemeState() {
  const s = useSyncExternalStore(subscribe, () => state, () => INITIAL);
  return { ...s, active: activeTheme(s) };
}
