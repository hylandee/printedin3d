'use client';

import React, { createContext, useContext, useEffect, useState, useRef } from 'react';
import {
  BaseVersion,
  ThemeRecord,
  BUILTIN_THEMES,
  CUSTOM_CLASS,
  baseClasses,
  blobSettings,
  buildThemeCss,
  googleFontsHref,
  resolveTokens,
} from '@/lib/themes';
import { initThemeStore, setSelectedVersion, useThemeState } from '@/lib/themeStore';
import { PartStyle, PieceId, PieceSettings, resolvePieces } from '@/lib/themeParts';
import { wordFor } from '@/lib/themeWords';

type Design = 'new' | 'old';
/** A theme's version number, e.g. '1.2' or an admin-made '1.3'. */
export type DesignVersion = string;

interface DesignContextValue {
  design: Design;
  /** The version being shown (the selected theme, or the admin's preview). */
  version: DesignVersion;
  /** Which built-in design the shown theme is built on. */
  base: BaseVersion;
  /** Classes for content rendered outside the shell (portals), so it matches. */
  themeClass: string;
  /** Themes visitors can pick from. */
  themes: ThemeRecord[];
  /** The shown theme's per-element settings (only changed ones). */
  parts: Record<string, PartStyle>;
  /** The shown theme's decorations (grid, ring, glows...), defaults filled in. */
  pieces: Record<PieceId, PieceSettings>;
  /** The shown theme's changed words, by id. */
  words: Record<string, string>;
  /** Pulse color for a button part, or undefined when pulsing is off. It
   * matches the button unless the theme picks its own pulse color. */
  pulseColor: (buttonPart: string) => string | undefined;
  setVersion: (v: DesignVersion) => void;
}

const DesignContext = createContext<DesignContextValue>({
  design: 'new',
  version: '1.2',
  base: '1.2',
  themeClass: 'home-dark home-glass',
  themes: BUILTIN_THEMES,
  parts: {},
  pieces: resolvePieces('1.2'),
  words: {},
  pulseColor: () => undefined,
  setVersion: () => {},
});

export const useDesign = () => useContext(DesignContext);

const BETA_MENU_GROUPS: Array<{ key: string; title: string; options: string[] }> = [
  {
    key: 'orders',
    title: 'Orders',
    options: ['Mark orders as ready', 'Move names on list', 'Remove names from list'],
  },
  {
    key: 'products',
    title: 'Products',
    options: ['Mark item or color as out of stock', 'Restock item or color'],
  },
  {
    key: 'settings',
    title: 'Settings',
    options: ['Change special product', 'View Secret Menu'],
  },
];

function BetaTools() {
  const [open, setOpen] = useState(false);
  const [openGroup, setOpenGroup] = useState<string | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setReady(true);
  }, []);

  if (!ready) return null;

  return (
    <div
      data-jumpscare-ignore="true"
      className="beta-tools"
      style={{
        position: 'fixed',
        right: 12,
        bottom: 12,
        zIndex: 70,
        fontFamily: 'inherit',
      }}
    >
      {open && (
        <div
          className="beta-tools-panel"
          style={{
            width: 250,
            marginBottom: 6,
            background: '#ffffff',
            border: '1px solid #e5e7eb',
            borderRadius: 8,
            fontSize: 13,
            color: '#1f2937',
            overflow: 'hidden',
          }}
        >
          <div
            style={{
              textAlign: 'center',
              fontWeight: 900,
              fontSize: 15,
              color: '#5b21b6',
              background: '#ede9fe',
              borderBottom: '1px solid #ddd6fe',
              padding: '10px 6px',
            }}
          >
            Secret Dot Menu
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6, padding: 6, background: '#f9fafb' }}>
            {BETA_MENU_GROUPS.map((g) => {
              const isOpen = openGroup === g.key;
              return (
                <div
                  key={g.key}
                  style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: 8, overflow: 'hidden' }}
                >
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenGroup(isOpen ? null : g.key)}
                    style={{
                      width: '100%',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      padding: '8px 10px',
                      fontWeight: 700,
                      fontSize: 12,
                      textTransform: 'uppercase',
                      letterSpacing: '0.04em',
                      background: isOpen ? '#9333ea' : '#fff',
                      color: isOpen ? '#fff' : '#5b21b6',
                      border: 'none',
                      cursor: 'pointer',
                    }}
                  >
                    <span>{g.title}</span>
                    <span aria-hidden="true">{isOpen ? '▲' : '▼'}</span>
                  </button>
                  {isOpen && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 4, padding: 4, background: '#f9fafb' }}>
                      {g.options.map((label) => (
                        <button
                          key={label}
                          type="button"
                          onClick={() => {}}
                          style={{
                            width: '100%',
                            textAlign: 'left',
                            padding: '8px 10px',
                            fontSize: 13,
                            color: '#1f2937',
                            background: '#fff',
                            border: '1px solid #e5e7eb',
                            borderRadius: 6,
                            cursor: 'pointer',
                          }}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
      <button
        type="button"
        className="beta-tool-btn"
        onClick={() => setOpen((o) => !o)}
        style={{ display: 'block', marginLeft: 'auto' }}
      >
        {open ? 'close' : 'BETA TOOLS'}
      </button>
    </div>
  );
}

function BetaBugs() {
  useEffect(() => {
    const root = document.querySelector('.retro80s') as HTMLElement | null;
    const timers: number[] = [];
    const rand = (min: number, max: number) => min + Math.random() * (max - min);
    const isDropdown = (el: Element | null) => !!el && !!el.closest('.design-dropdown');
    const isTools = (el: Element | null) => !!el && !!el.closest('.beta-tools');

    // 1. Clicks on buttons and links are often swallowed
    const onClickCapture = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target || typeof target.closest !== 'function') return;
      if (isDropdown(target)) return;
      if (isTools(target)) return;
      if (target.closest('a, button, [role="button"]') && Math.random() < 0.45) {
        e.stopPropagation();
        e.preventDefault();
      }
    };

    // 2. Typing drops characters a lot
    const onKeyDownCapture = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (!t || !(t instanceof HTMLInputElement || t instanceof HTMLTextAreaElement)) return;
      if (e.key.length !== 1 || e.ctrlKey || e.metaKey) return;
      if (Math.random() < 0.4) {
        e.preventDefault();
        e.stopPropagation();
      }
    };

    // 3. Scroll position jumps around often
    let lastY = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      const r = Math.random();
      if (Math.abs(y - lastY) > 40 && r < 0.2) {
        window.scrollTo({ top: Math.max(0, y - rand(200, 800)), behavior: 'auto' });
      } else if (Math.abs(y - lastY) > 40 && r < 0.3) {
        window.scrollTo({ top: y + rand(200, 600), behavior: 'auto' });
      }
      lastY = window.scrollY;
    };

    // 4. Random elements lose their layout, many at once, for a while
    const glitchLayout = () => {
      const candidates = Array.from(
        document.querySelectorAll<HTMLElement>(
          '.retro80s main img, .retro80s main h1, .retro80s main h2, .retro80s main h3, .retro80s main p, .retro80s main button, .retro80s main a, .retro80s main input, .retro80s main section, .retro80s header nav a, .retro80s footer'
        )
      ).filter((el) => !isDropdown(el) && !isTools(el));
      if (candidates.length === 0) return;
      const count = 6 + Math.floor(Math.random() * 7);
      for (let i = 0; i < count; i++) {
        const el = candidates[Math.floor(Math.random() * candidates.length)];
        const kind = Math.floor(Math.random() * 8);
        const prev = el.getAttribute('style') || '';
        if (kind === 0) el.style.marginLeft = `${Math.floor(rand(-100, 120))}px`;
        else if (kind === 1) {
          el.style.position = 'relative';
          el.style.top = `${Math.floor(rand(-60, 80))}px`;
        } else if (kind === 2) el.style.maxWidth = `${Math.floor(rand(15, 60))}%`;
        else if (kind === 3) el.style.visibility = 'hidden';
        else if (kind === 4) el.style.transform = `translateX(${Math.floor(rand(-80, 80))}px) rotate(${Math.floor(rand(-6, 6))}deg)`;
        else if (kind === 5) el.style.pointerEvents = 'none';
        else if (kind === 6) el.style.opacity = '0.1';
        else el.style.fontSize = `${Math.floor(rand(8, 34))}px`;
        const t = window.setTimeout(() => {
          el.setAttribute('style', prev);
        }, rand(2500, 9000));
        timers.push(t);
      }
    };
    const loop = () => {
      glitchLayout();
      timers.push(window.setTimeout(loop, rand(500, 1400)));
    };
    timers.push(window.setTimeout(loop, 600));

    // 5. Whole-page glitches: flicker, shift, invert, blur for a moment
    const pageClasses = ['beta-flicker', 'beta-shift', 'beta-invert', 'beta-lag', 'beta-flash', 'beta-tear'];
    const pageGlitch = () => {
      if (!root) return;
      const cls = pageClasses[Math.floor(Math.random() * pageClasses.length)];
      root.classList.add(cls);
      timers.push(window.setTimeout(() => root.classList.remove(cls), rand(300, 2200)));
      timers.push(window.setTimeout(pageGlitch, rand(1500, 4500)));
    };
    timers.push(window.setTimeout(pageGlitch, 1500));

    // 5b. Rapid random flashing bursts: the whole screen strobes
    const flashBurst = () => {
      if (!root) return;
      const flashes = 4 + Math.floor(Math.random() * 10);
      let n = 0;
      const step = () => {
        if (!root) return;
        root.classList.toggle('beta-strobe', n % 2 === 0);
        n++;
        if (n < flashes * 2) {
          timers.push(window.setTimeout(step, rand(40, 140)));
        } else {
          root.classList.remove('beta-strobe');
        }
      };
      step();
      timers.push(window.setTimeout(flashBurst, rand(2500, 7000)));
    };
    timers.push(window.setTimeout(flashBurst, 1800));

    // 5c. Single-frame flashes of random sections
    const blinkTimer = window.setInterval(() => {
      const els = Array.from(
        document.querySelectorAll<HTMLElement>('.retro80s main > *, .retro80s header, .retro80s footer')
      ).filter((el) => !isDropdown(el) && !isTools(el));
      if (els.length === 0) return;
      const el = els[Math.floor(Math.random() * els.length)];
      const prev = el.style.visibility;
      el.style.visibility = 'hidden';
      timers.push(window.setTimeout(() => (el.style.visibility = prev), rand(50, 350)));
    }, 700);

    // 6. Page title sometimes gets stuck on a stale value
    const origTitle = document.title;
    const titleTimer = window.setInterval(() => {
      if (Math.random() < 0.3) document.title = 'Untitled';
      else if (document.title === 'Untitled' && Math.random() < 0.4) document.title = origTitle;
    }, 4000);

    // 7. Horizontal scrollbar appears often
    const overflowTimer = window.setInterval(() => {
      if (!root) return;
      root.classList.toggle('beta-overflow', Math.random() < 0.6);
    }, 2000);

    // 8. Random freezes: the page ignores all input for a moment
    const freeze = () => {
      if (!root) return;
      root.style.pointerEvents = 'none';
      timers.push(
        window.setTimeout(() => {
          root.style.pointerEvents = '';
        }, rand(1200, 3500))
      );
      timers.push(window.setTimeout(freeze, rand(4000, 9000)));
    };
    timers.push(window.setTimeout(freeze, 3500));

    // 9. Random scroll jumps even when idle
    const idleJump = window.setInterval(() => {
      if (Math.random() < 0.45) window.scrollBy({ top: rand(-500, 500), behavior: 'auto' });
    }, 2500);

    document.addEventListener('click', onClickCapture, true);
    document.addEventListener('keydown', onKeyDownCapture, true);
    window.addEventListener('scroll', onScroll, { passive: true });

    return () => {
      document.removeEventListener('click', onClickCapture, true);
      document.removeEventListener('keydown', onKeyDownCapture, true);
      window.removeEventListener('scroll', onScroll);
      timers.forEach((t) => window.clearTimeout(t));
      window.clearInterval(titleTimer);
      window.clearInterval(overflowTimer);
      window.clearInterval(idleJump);
      window.clearInterval(blinkTimer);
      if (root) {
        root.style.pointerEvents = '';
        pageClasses.forEach((c) => root.classList.remove(c));
        root.classList.remove('beta-overflow');
        root.classList.remove('beta-strobe');
      }
      document.title = origTitle;
    };
  }, []);

  return <BetaTools />;
}

interface BlobConfig {
  size: number;
  color: string;
  fx: number;
  fy: number;
  px: number;
  py: number;
  ax: number;
  ay: number;
}

const BLOBS: BlobConfig[] = [
  { size: 760, color: 'rgba(123, 94, 167, 0.28)', fx: 0.035, fy: 0.027, px: 0.0, py: 1.3, ax: 0.5, ay: 0.5 },
  { size: 900, color: 'rgba(86, 150, 190, 0.35)', fx: 0.022, fy: 0.031, px: 2.1, py: 0.4, ax: 0.5, ay: 0.5 },
  { size: 820, color: 'rgba(60, 90, 140, 0.35)', fx: 0.03, fy: 0.019, px: 4.2, py: 2.7, ax: 0.5, ay: 0.5 },
  { size: 640, color: 'rgba(123, 94, 167, 0.28)', fx: 0.025, fy: 0.036, px: 5.5, py: 3.9, ax: 0.5, ay: 0.5 },
];

interface BlobOptions {
  colors: string[];
  opacity: number; // multiplier on each blob's normal opacity
  speed: number; // multiplier on normal speed
}

/** Each default blob's color with its alpha scaled, or the theme's color at the default alpha. */
function blobColor(b: BlobConfig, i: number, opts?: BlobOptions): string {
  const m = b.color.match(/rgba\((\d+), (\d+), (\d+), ([\d.]+)\)/);
  const alpha = m ? parseFloat(m[4]) : 0.3;
  if (!opts) return b.color;
  const hex = opts.colors[i];
  const n = hex ? parseInt(hex.slice(1), 16) : NaN;
  const [r, g, bl] = Number.isNaN(n) && m ? [m[1], m[2], m[3]] : [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  return `rgba(${r}, ${g}, ${bl}, ${Math.min(1, alpha * opts.opacity).toFixed(3)})`;
}

function SpaceBlobs({ options }: { options?: BlobOptions }) {
  const refs = useRef<(HTMLDivElement | null)[]>([]);
  const speed = options?.speed ?? 1;

  useEffect(() => {
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const t = ((now - start) / 1000) * speed;
      const w = window.innerWidth;
      const h = window.innerHeight;
      BLOBS.forEach((b, i) => {
        const el = refs.current[i];
        if (!el) return;
        const cx = w * (b.ax + 0.55 * Math.sin(t * b.fx * Math.PI * 2 + b.px));
        const cy = h * (b.ay + 0.55 * Math.sin(t * b.fy * Math.PI * 2 + b.py));
        const s = 1 + 0.15 * Math.sin(t * 0.12 + b.px);
        el.style.transform = `translate3d(${cx - b.size / 2}px, ${cy - b.size / 2}px, 0) scale(${s})`;
      });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [speed]);

  return (
    <div
      aria-hidden="true"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 0,
        pointerEvents: 'none',
        overflow: 'hidden',
      }}
    >
      {BLOBS.map((b, i) => (
        <div
          key={i}
          ref={(el) => {
            refs.current[i] = el;
          }}
          style={{
            position: 'absolute',
            left: 0,
            top: 0,
            width: b.size,
            height: b.size,
            borderRadius: '50%',
            background: `radial-gradient(closest-side, ${blobColor(b, i, options)} 0%, rgba(0,0,0,0) 100%)`,
            willChange: 'transform',
          }}
        />
      ))}
    </div>
  );
}

interface DesignShellProps {
  children: React.ReactNode;
}

const THEME_STYLE_ID = 'pi3d-theme-css';
const THEME_FONTS_ID = 'pi3d-theme-fonts';

/** Puts the active theme's generated CSS and font stylesheet in <head>, so it
 * also reaches content rendered outside the shell (modals). */
function useThemeHead(theme: ThemeRecord) {
  const css = buildThemeCss(theme);
  const fontsHref = googleFontsHref(theme);
  useEffect(() => {
    let style = document.getElementById(THEME_STYLE_ID) as HTMLStyleElement | null;
    if (!style) {
      style = document.createElement('style');
      style.id = THEME_STYLE_ID;
      document.head.appendChild(style);
    }
    style.textContent = css;
  }, [css]);
  useEffect(() => {
    let link = document.getElementById(THEME_FONTS_ID) as HTMLLinkElement | null;
    if (!fontsHref) {
      link?.remove();
      return;
    }
    if (!link) {
      link = document.createElement('link');
      link.id = THEME_FONTS_ID;
      link.rel = 'stylesheet';
      document.head.appendChild(link);
    }
    if (link.href !== fontsHref) link.href = fontsHref;
  }, [fontsHref]);
  return css !== '';
}

export default function DesignShell({ children }: DesignShellProps) {
  const { themes, active } = useThemeState();

  useEffect(() => {
    initThemeStore();
  }, []);

  const hasCustomCss = useThemeHead(active);
  const base = active.base;
  const design: Design = base === '1.0' ? 'old' : 'new';
  const themeClass = `${baseClasses(base)}${hasCustomCss ? ` ${CUSTOM_CLASS}` : ''}`;
  const blobs = blobSettings(active);

  return (
    <DesignContext.Provider
      value={{
        design,
        version: active.version,
        base,
        themeClass,
        themes: themes.filter((t) => !t.hidden),
        parts: active.tokens.parts ?? {},
        pieces: resolvePieces(base, active.tokens.pieces),
        words: active.tokens.words ?? {},
        pulseColor: (part) => {
          if (!resolvePieces(base, active.tokens.pieces).pulse.on) return undefined;
          return active.tokens.pieces?.pulse?.color
            ?? active.tokens.parts?.[part]?.background
            ?? resolveTokens(active)?.accent
            ?? '#F5C842';
        },
        setVersion: setSelectedVersion,
      }}
    >
      <div className={`${themeClass} grain-overlay min-h-screen`}>
        {blobs && (
          <SpaceBlobs options={blobs} />
        )}
        {base === '0.9' && <BetaBugs />}
        <div style={{ position: 'relative', zIndex: 1 }}>{children}</div>
      </div>
    </DesignContext.Provider>
  );
}

/** Returns w(id): the shown theme's words for that id, or the original words. */
export function useWords(): (id: string) => string {
  const { words } = useDesign();
  return (id: string) => wordFor(words, id);
}
