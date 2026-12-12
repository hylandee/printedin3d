'use client';

import React from 'react';
import Link from 'next/link';
import { useWords } from '@/components/DesignShell';
import LogoHexagon from '@/components/LogoHexagon';

export default function Footer() {
  const w = useWords();
  return (
    <footer data-part="footer.bar" className="border-t border-hex-border bg-hex-bg py-10 px-5 md:px-8">
      <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-6">
        {/* Logo + name */}
        <Link href="/homepage" className="flex items-center gap-2">
          <LogoHexagon size={28} part="footer.logo" />
          <span data-part="footer.name" className="font-display font-bold text-base text-hex-dark">
            {w('footer.name')}
          </span>
        </Link>

        {/* Links */}
        <nav aria-label="Footer" className="flex items-center gap-6">
          <Link
            href="/homepage"
            data-part="footer.link"
            className="text-sm font-medium text-hex-muted hover:text-hex-dark transition-colors"
          >
            {w('nav.home')}
          </Link>
          <Link
            href="/products"
            data-part="footer.link"
            className="text-sm font-medium text-hex-muted hover:text-hex-dark transition-colors"
          >
            {w('nav.products')}
          </Link>
          <Link
            href="/homepage#waitlist"
            data-part="footer.link"
            className="text-sm font-medium text-hex-muted hover:text-hex-dark transition-colors"
          >
            {w('footer.waitlist')}
          </Link>
        </nav>

        {/* Copyright */}
        <p data-part="footer.copy" className="text-xs font-medium text-hex-muted">
          {w('footer.copy')}
        </p>
      </div>
    </footer>
  );
}