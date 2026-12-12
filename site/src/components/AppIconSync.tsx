'use client';

import { useEffect } from 'react';

const STORAGE_KEY = 'pi3d-design-version';

function readVersion(): string {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === '0.9' || saved === '1.0' || saved === '1.1' || saved === '1.2') return saved;
    // Admin-made themes, and the theme the site opens on, use the icon of the
    // design they're built on
    const base = localStorage.getItem('pi3d-design-base');
    if (localStorage.getItem('pi3d-design') === 'old' && !saved) return '1.0';
    if ((base === '1.0' || base === '1.1' || base === '1.2')) return base;
  } catch {}
  return '1.2';
}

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

export default function AppIconSync() {
  useEffect(() => {
    const apply = () => {
      const v = readVersion();
      setLink('apple-touch-icon', `/icon-v3/180-${v}.png`, '180x180');
      setLink('manifest', `/app-manifest/${v}.webmanifest`);
    };
    apply();
    window.addEventListener('pi3d-version-changed', apply);
    window.addEventListener('storage', apply);
    return () => {
      window.removeEventListener('pi3d-version-changed', apply);
      window.removeEventListener('storage', apply);
    };
  }, []);

  return null;
}
