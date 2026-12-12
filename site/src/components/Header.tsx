'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useDesign, useWords } from '@/components/DesignShell';
import { themeLabel } from '@/lib/themes';

function VersionDropdown() {
  const { version, setVersion, themes } = useDesign();
  const options = themes.map((t) => ({ value: t.version, label: themeLabel(t) }));
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div ref={ref} className="design-dropdown">
      <button
        type="button"
        className="design-toggle"
        data-part="header.version"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label="Choose design version"
      >
        <span>v{version}</span>
        <svg width="10" height="10" viewBox="0 0 10 10" fill="none" aria-hidden="true">
          <path d="M2 3.5L5 6.5L8 3.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
      {open && (
        <ul className="design-menu" role="listbox">
          {options.map((opt) => (
            <li key={opt.value} role="option" aria-selected={version === opt.value}>
              <button
                type="button"
                className={`design-menu-item ${version === opt.value ? 'is-active' : ''}`}
                onClick={() => {
                  setVersion(opt.value);
                  setOpen(false);
                }}
              >
                {opt.label}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default function Header() {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  // Page addresses end in a slash on the live site
  const pathname = usePathname()?.replace(/\/$/, '');
  const { pieces } = useDesign();
  const w = useWords();
  const pulse = pieces.pulse;

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 40);
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setMenuOpen(false); };
    document.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = '';
      document.removeEventListener('keydown', onKey);
    };
  }, [menuOpen]);

  const navLinks = [
    { label: w('nav.home'), href: '/homepage' },
    { label: w('nav.products'), href: '/products' },
  ];

  return (
    <>
      <header
        data-part="header.bar"
        className={`fixed top-0 left-0 w-full z-50 transition-all duration-500 ${
          scrolled ? 'nav-glass py-3' : 'py-5'
        }`}
      >
        <div className="max-w-7xl mx-auto px-5 md:px-8 flex items-center justify-between">
          {/* Logo */}
          <Link href="/homepage" className="flex items-center gap-2.5 group">
            <svg
              width="36"
              height="36"
              viewBox="0 0 36 36"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              className="flex-shrink-0 transition-transform duration-300"
              data-part="header.logo"
            >
              <polygon
                points="18,3 32,10.5 32,25.5 18,33 4,25.5 4,10.5"
                fill="none"
                stroke="#7B5EA7"
                strokeWidth="2.5"
              />
            </svg>
            <span data-part="header.name" className="font-display font-bold text-xl tracking-tight text-hex-dark">
              {w('header.name')}
            </span>
          </Link>

          {/* Desktop Nav */}
          <nav data-part="header.links" className="hidden md:flex items-center gap-1 bg-white/40 backdrop-blur-sm rounded-full px-2 py-1 border border-hex-border">
            {navLinks?.map((link) => (
              <Link
                key={link?.href}
                href={link?.href}
                data-part="header.link"
                aria-current={pathname === link.href ? 'page' : undefined}
                className={`px-5 py-2 rounded-full text-sm font-semibold transition-all duration-200 ${
                  pathname === link?.href
                    ? 'bg-hex-dark text-white shadow-sm'
                    : 'text-hex-mid hover:text-hex-dark hover:bg-white/60'
                }`}
              >
                {link?.label}
              </Link>
            ))}
          </nav>

          {/* Desktop CTA */}
          <div className="hidden md:flex items-center gap-3">
            <VersionDropdown />
            <Link
              href="/products"
              data-part="header.shop"
              className={`btn-yellow text-sm ${pulse.on ? 'pi3d-pulse' : ''}`}
              style={pulse.on ? ({ '--pi3d-pulse': pulse.color } as React.CSSProperties) : undefined}
            >
              {w('header.shop')}
            </Link>
          </div>

          {/* Mobile controls */}
          <div className="md:hidden flex items-center gap-2">
            <VersionDropdown />
            <button
              className="p-2 rounded-xl bg-hex-card border border-hex-border"
              onClick={() => setMenuOpen(!menuOpen)}
              aria-expanded={menuOpen}
              aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            >
              <div className="w-5 flex flex-col gap-1.5">
                <span
                  className={`block h-0.5 bg-hex-dark rounded-full transition-all duration-300 ${
                    menuOpen ? 'rotate-45 translate-y-2' : ''
                  }`}
                />
                <span
                  className={`block h-0.5 bg-hex-dark rounded-full transition-all duration-300 ${
                    menuOpen ? 'opacity-0' : ''
                  }`}
                />
                <span
                  className={`block h-0.5 bg-hex-dark rounded-full transition-all duration-300 ${
                    menuOpen ? '-rotate-45 -translate-y-2' : ''
                  }`}
                />
              </div>
            </button>
          </div>
        </div>
      </header>
      {/* Mobile Menu Overlay */}
      {menuOpen && (
        <div className="fixed inset-0 z-40 mobile-menu flex flex-col items-center justify-center gap-8 md:hidden">
          {navLinks?.map((link) => (
            <Link
              key={link?.href}
              href={link?.href}
              onClick={() => setMenuOpen(false)}
              data-part="header.link"
              aria-current={pathname === link.href ? 'page' : undefined}
              className={`font-display text-4xl font-bold transition-colors ${
                pathname === link?.href ? 'text-hex-purple' : 'text-hex-dark hover:text-hex-purple'
              }`}
            >
              {link?.label}
            </Link>
          ))}
          <Link
            href="/products"
            onClick={() => setMenuOpen(false)}
            data-part="header.shop"
            className="btn-yellow mt-4 text-base px-8 py-3"
          >
            {w('header.shop')}
          </Link>
        </div>
      )}
    </>
  );
}