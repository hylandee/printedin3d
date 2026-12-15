'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { iconLook } from '@/lib/appIcon';
import { ThemeRecord, resolveTokens } from '@/lib/themes';
import { APP_THEME_PARAM, activeTheme, initThemeStore, useThemeState } from '@/lib/themeStore';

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
  setLink('manifest', manifestFor(theme, urls, t?.background ?? BUILT_COLORS[theme.base] ?? '#1E4369'));

  // iPhones open a home screen app at the address it was added from, so keep
  // the theme in the address too
  const address = new URL(window.location.href);
  if (address.searchParams.get(APP_THEME_PARAM) !== theme.version) {
    address.searchParams.set(APP_THEME_PARAM, theme.version);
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

  useEffect(() => {
    apply(theme);
  }, [theme, pathname]);

  return null;
}
