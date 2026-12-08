import React from 'react';
import Link from 'next/link';

export default function Footer() {
  return (
    <footer className="border-t border-hex-border bg-hex-bg py-10 px-5 md:px-8">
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
          >
            <polygon
              points="18,3 32,10.5 32,25.5 18,33 4,25.5 4,10.5"
              fill="none"
              stroke="#7B5EA7"
              strokeWidth="2.5"
            />
          </svg>
          <span className="font-display font-bold text-base text-hex-dark">
            Printed In 3D
          </span>
        </Link>

        {/* Links */}
        <nav className="flex items-center gap-6">
          <Link
            href="/homepage"
            className="text-sm font-medium text-hex-muted hover:text-hex-dark transition-colors"
          >
            Home
          </Link>
          <Link
            href="/products"
            className="text-sm font-medium text-hex-muted hover:text-hex-dark transition-colors"
          >
            Products
          </Link>
          <a
            href="#waitlist"
            className="text-sm font-medium text-hex-muted hover:text-hex-dark transition-colors"
          >
            Waiting List
          </a>
        </nav>

        {/* Copyright */}
        <p className="text-xs font-medium text-hex-muted">
          © 2026 Printed In 3D · Privacy · Terms
        </p>
      </div>
    </footer>
  );
}