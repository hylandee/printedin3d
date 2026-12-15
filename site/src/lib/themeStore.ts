'use client';

import { useSyncExternalStore } from 'react';
import { createClient } from '@/lib/supabase/client';
import {
  BUILTIN_THEMES,
  DEFAULT_VERSION,
  ThemeRecord,
  VERSION_PATTERN,
  mergeDeleted,
  mergeThemes,
  startVersion,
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
  /** The visitor's own choice; '' until they pick one. */
  selected: string;
  /** What visitors without a choice see, set by the admin. */
  start: string;
  /** Theme being edited in the admin menu; shown instead of the selected one. */
  preview: ThemeRecord | null;
  /** Deleted themes, still opened by app icons made from them. */
  deleted: ThemeRecord[];
  /** The theme of the app icon this visit started from (see APP_THEME_PARAM). */
  appTheme: string;
}

/** Added to the address so an app icon added to a phone's home screen opens
 * the theme it was made from, even after that theme is hidden or deleted. */
export const APP_THEME_PARAM = 'theme';
const APP_THEME_KEY = 'pi3d-app-theme';
/** The theme this site itself put in the address on this visit, which isn't
 * an app icon's choice. */
export const AUTO_THEME_KEY = 'pi3d-auto-theme';
/** Set by the theme editor's "Open it to add" button: show how to add it. */
export const ADD_HINT_KEY = 'pi3d-add-hint';

const INITIAL: ThemeState = { themes: BUILTIN_THEMES, selected: '', start: DEFAULT_VERSION, preview: null, deleted: [], appTheme: '' };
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
  return '';
}

/** Whether the site is open as an app from a home screen icon. */
function openAsApp(): boolean {
  try {
    return window.matchMedia('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
  } catch {
    return false;
  }
}

/** Read once per visit: opening the app icon starts a new visit. Inside the
 * app it's also kept for good, in case the phone reopens the app at an
 * address without the theme. */
function readAppTheme(): string {
  try {
    const app = openAsApp();
    const fromAddress = new URLSearchParams(window.location.search).get(APP_THEME_PARAM) ?? '';
    const putThereByUs = !!fromAddress && sessionStorage.getItem(AUTO_THEME_KEY) === fromAddress;
    if (VERSION_PATTERN.test(fromAddress) && !putThereByUs) {
      sessionStorage.setItem(APP_THEME_KEY, fromAddress);
      if (app) localStorage.setItem(APP_THEME_KEY, fromAddress);
      return fromAddress;
    }
    return sessionStorage.getItem(APP_THEME_KEY) ?? (app ? localStorage.getItem(APP_THEME_KEY) ?? '' : '');
  } catch {
    return '';
  }
}

/** The theme to show: the admin's preview, else the app icon's theme (hidden
 * or deleted ones too), else the visitor's choice if it exists and isn't
 * hidden, else the one the site opens on. */
export function activeTheme(s: ThemeState): ThemeRecord {
  if (s.preview) return s.preview;
  const fromIcon = s.appTheme && (s.themes.find((t) => t.version === s.appTheme) ?? s.deleted.find((t) => t.version === s.appTheme));
  if (fromIcon) return fromIcon;
  const visible = (version: string) => s.themes.find((t) => t.version === version && !t.hidden);
  return visible(s.selected) ?? visible(s.start) ?? visible(DEFAULT_VERSION) ?? BUILTIN_THEMES[3];
}

function rememberBase() {
  try {
    const { base } = activeTheme({ ...state, preview: null });
    if (localStorage.getItem(BASE_KEY) === base) return;
    localStorage.setItem(BASE_KEY, base);
    window.dispatchEvent(new Event(VERSION_CHANGED_EVENT));
  } catch {}
}

/** Shows the page if the script in layout.tsx hid it to avoid flashing the
 * wrong theme first. */
function revealPage() {
  requestAnimationFrame(() => document.documentElement.classList.remove('pi3d-wait'));
}

function applyStored(stored: unknown) {
  const themes = mergeThemes(stored);
  const deleted = mergeDeleted(stored).filter((d) => !themes.some((t) => t.version === d.version));
  setState({ themes, start: startVersion(stored, themes), deleted });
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
    applyStored(raw ? JSON.parse(raw) : null);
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
  setState({ selected: readSelected(), appTheme: readAppTheme() });
  let known = false;
  try {
    const cached = localStorage.getItem(CACHE_KEY);
    known = cached !== null;
    if (cached) applyStored(JSON.parse(cached));
  } catch {}
  if (known) revealPage();
  fetchThemes().finally(revealPage);
  const onVersion = () => setState({ selected: readSelected() });
  window.addEventListener(VERSION_CHANGED_EVENT, onVersion);
  window.addEventListener('storage', onVersion);
  window.addEventListener(THEMES_CHANGED_EVENT, () => { fetchThemes(); });
}

export function setSelectedVersion(version: string) {
  // Picking a version replaces the app icon's theme for the rest of the visit
  setState({ selected: version, appTheme: '' });
  try {
    localStorage.setItem(SELECTED_KEY, version);
    sessionStorage.removeItem(APP_THEME_KEY);
  } catch {}
  rememberBase();
  window.dispatchEvent(new Event(VERSION_CHANGED_EVENT));
}

export function setThemePreview(theme: ThemeRecord | null) {
  setState({ preview: theme });
}

/** Saves the themes and which one the site opens on. Admin only (enforced by
 * RLS on product_states). Returns an error message, or null. */
export async function saveThemes(themes: ThemeRecord[], start: string, deleted = state.deleted): Promise<string | null> {
  const kept = deleted.filter((d) => !themes.some((t) => t.version === d.version));
  const stored = { ...toStored(themes), start, deleted: toStored(kept).themes };
  try {
    const supabase = createClient();
    const { error } = await supabase.from('product_states').upsert({
      id: ROW_ID,
      values: [JSON.stringify(stored)],
      updated_at: new Date().toISOString(),
    });
    if (error) return error.message;
    applyStored(stored);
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
