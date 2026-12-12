'use client';

import React from 'react';
import Link from 'next/link';
import { useWords } from '@/components/DesignShell';

export default function Footer() {
  const w = useWords();
  return (
    <footer data-part="footer.bar" className="border-t border-hex-border bg-hex-bg py-10 px-5 md:px-8">
      <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-6">
        {/* Logo + name */}
        <Link href="/homepage" className="flex items-center gap-2">
          <svg
            width="28"
            height="28"
            viewBox="0 0 36 36"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className="flex-shrink-0"
            data-part="footer.logo"
          >
            <polygon
              points="18,3 32,10.5 32,25.5 18,33 4,25.5 4,10.5"
              fill="none"
              stroke="#7B5EA7"
              strokeWidth="2.5"
            />
          </svg>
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