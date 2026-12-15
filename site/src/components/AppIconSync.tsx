'use client';

import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { iconLook } from '@/lib/appIcon';
import { ThemeRecord, resolveTokens } from '@/lib/themes';
import { ADD_HINT_KEY, APP_THEME_PARAM, AUTO_THEME_KEY, activeTheme, initThemeStore, useThemeState } from '@/lib/themeStore';

function setLink(rel: string, href: string, sizes?: string) {
  const selector = sizes ? `link[rel="${rel}"][sizes="${sizes}"]` : `link[rel="${rel}"]`;
  const links = document.head.querySelectorAll<HTMLLinkElement>(selector);
  if (links.length === 0) {
    const el = document.createElement('link');
    el.rel = rel;
    if (sizes) el.setAttribute('sizes', sizes);
    el.href = href;
    document.head.appendChild(el);
    return;
  }
  links.forEach((el) => {
    el.href = href;
  });
}

/** The app details phones read when someone adds the site to their home
 * screen: this theme's icon, and opening on this theme. Written out in full
 * because each theme's is different and the site has no server. */
function manifestFor(theme: ThemeRecord, urls: Record<string, string>, color: string): string {
  const site = window.location.origin;
  const icons = ['192', '512'].flatMap((s) =>
    (['any', 'maskable'] as const).map((purpose) => ({ src: new URL(urls[s], site).href, sizes: `${s}x${s}`, type: 'image/png', purpose })),
  );
  const beta = theme.base === '0.9';
  const manifest = {
    id: `${site}/homepage?v=3`,
    name: beta ? 'Printed In 3D Beta' : 'Printed In 3D',
    short_name: beta ? 'PI3D Beta' : 'Printed In 3D',
    description: '3D printed fidget hexagons, made to order.',
    start_url: `${site}${window.location.pathname}?${APP_THEME_PARAM}=${encodeURIComponent(theme.version)}`,
    scope: `${site}/`,
    display: 'standalone',
    background_color: color,
    theme_color: color,
    icons,
  };
  return `data:application/manifest+json,${encodeURIComponent(JSON.stringify(manifest))}`;
}

function isApple(): boolean {
  return /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
}

const BUILT_COLORS: Record<string, string> = { '0.9': '#F0C030', '1.0': '#FFFFFF', '1.1': '#1E0F33', '1.2': '#1E4369' };

function apply(theme: ThemeRecord) {
  const t = resolveTokens(theme);
  let urls = theme.tokens.appIcon?.urls;
  if (!urls || !t || !iconLook(theme, t)) {
    // The site's own versions, and themes saved before they had an icon, use
    // the icon of the design they're built on
    const v = theme.builtin ? theme.version : theme.base;
    urls = Object.fromEntries(['180', '192', '512'].map((s) => [s, `/icon-v3/${s}-${v}.png`]));
  }
  setLink('apple-touch-icon', urls['180'], '180x180');
  if (isApple()) {
    // iPhones use the app file's start page instead of the page's address,
    // and may read it before the theme is in the address. Without the file
    // they save the address itself, theme included.
    document.head.querySelectorAll('link[rel="manifest"]').forEach((el) => el.remove());
  } else {
    setLink('manifest', manifestFor(theme, urls, t?.background ?? BUILT_COLORS[theme.base] ?? '#1E4369'));
  }

  // iPhones open a home screen app at the address it was added from, so keep
  // the theme in the address too
  const address = new URL(window.location.href);
  if (address.searchParams.get(APP_THEME_PARAM) !== theme.version) {
    address.searchParams.set(APP_THEME_PARAM, theme.version);
    try {
      sessionStorage.setItem(AUTO_THEME_KEY, theme.version);
    } catch {}
    window.history.replaceState(window.history.state, '', address.href);
  }
}

export default function AppIconSync() {
  const state = useThemeState();
  // What visitors see, not the theme being edited
  const theme = activeTheme({ ...state, preview: null });
  const pathname = usePathname();

  useEffect(() => {
    initThemeStore();
  }, []);

  // Until the theme list loads, an app icon's hidden or deleted theme isn't
  // known yet: wait, rather than writing another theme into the address
  const waiting = !!state.appTheme && theme.version !== state.appTheme;

  useEffect(() => {
    if (!waiting) apply(theme);
  }, [theme, pathname, waiting]);

  // For now: inside a home screen app, show how it was opened, to find out
  // why an icon opens the wrong theme on some phones
  const [check, setCheck] = useState('');
  const [hint, setHint] = useState('');
  useEffect(() => {
    try {
      const app = window.matchMedia('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
      if (app) setCheck(`opened at ${sessionStorage.getItem('pi3d-launch') ?? '?'}`);
      else setHint(sessionStorage.getItem(ADD_HINT_KEY) ?? '');
    } catch {}
  }, []);
  const closeHint = () => {
    setHint('');
    try {
      sessionStorage.removeItem(ADD_HINT_KEY);
    } catch {}
  };
  if (hint) {
    return (
      <div role="status" style={{ position: 'fixed', left: 8, right: 8, bottom: 8, zIndex: 99999, background: '#111', color: '#fff', font: '15px system-ui', padding: '12px 14px', borderRadius: 12, boxShadow: '0 4px 20px rgba(0,0,0,.4)', display: 'flex', gap: 12, alignItems: 'center' }}>
        <span style={{ flex: 1 }}>
          This is v{hint}, ready for a phone. On an iPhone tap <b>Share</b>, then <b>Add to Home Screen</b>. On Android, open the browser menu and tap <b>Add to home screen</b>.
        </span>
        <button type="button" onClick={closeHint} style={{ background: '#fff', color: '#111', fontWeight: 700, borderRadius: 8, padding: '6px 12px' }}>OK</button>
      </div>
    );
  }
  if (!check) return null;
  return (
    <p style={{ position: 'fixed', left: 4, bottom: 4, zIndex: 99999, background: '#000', color: '#fff', font: '11px system-ui', padding: '2px 6px', borderRadius: 4, pointerEvents: 'none' }}>
      App check: {check} · icon theme {state.appTheme || 'none'} · showing {theme.version} · {state.themes.length} themes, {state.deleted.length} deleted
    </p>
  );
}
