'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useDesign, DesignVersion } from '@/components/DesignShell';

const VERSION_OPTIONS: { value: DesignVersion; label: string }[] = [
  { value: '0.9', label: '0.9 beta' },
  { value: '1.0', label: '1.0 original' },
  { value: '1.1', label: '1.1 redesign' },
  { value: '1.2', label: '1.2 reredesign' },
];

function VersionDropdown() {
  const { version, setVersion } = useDesign();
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
          {VERSION_OPTIONS.map((opt) => (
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
  const pathname = usePathname();

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 40);
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    if (menuOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => { document.body.style.overflow = ''; };
  }, [menuOpen]);

  const navLinks = [
    { label: 'Home', href: '/homepage' },
    { label: 'Products', href: '/products' },
  ];

  return (
    <>
      <header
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
            >
              <polygon
                points="18,3 32,10.5 32,25.5 18,33 4,25.5 4,10.5"
                fill="none"
                stroke="#7B5EA7"
                strokeWidth="2.5"
              />
            </svg>
            <span className="font-display font-bold text-xl tracking-tight text-hex-dark">
              Printed In 3D
            </span>
          </Link>

          {/* Desktop Nav */}
          <nav className="hidden md:flex items-center gap-1 bg-white/40 backdrop-blur-sm rounded-full px-2 py-1 border border-hex-border">
            {navLinks?.map((link) => (
              <Link
                key={link?.href}
                href={link?.href}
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
            <Link href="/products" className="btn-yellow pulse-glow text-sm">
              Shop Now
            </Link>
          </div>

          {/* Mobile controls */}
          <div className="md:hidden flex items-center gap-2">
            <VersionDropdown />
            <button
              className="p-2 rounded-xl bg-hex-card border border-hex-border"
              onClick={() => setMenuOpen(!menuOpen)}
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
            className="btn-yellow mt-4 text-base px-8 py-3"
          >
            Shop Now
          </Link>
        </div>
      )}
    </>
  );
}