import Link from 'next/link';
import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'Page not found — Printed In 3D' };

export default function NotFound() {
  return (
    <main className="min-h-screen flex flex-col items-center justify-center text-center px-5 py-16 bg-hex-bg">
      <svg width="200" height="200" viewBox="0 0 36 36" fill="none" aria-hidden="true">
        <polygon points="18,3 32,10.5 32,25.5 18,33 4,25.5 4,10.5" stroke="#7B5EA7" strokeWidth="1.5" strokeLinejoin="round" />
        <text x="18" y="21.5" textAnchor="middle" fontSize="10" fontWeight="700" fill="#1A1A1A">404</text>
      </svg>
      <h1 className="font-display text-4xl font-bold tracking-tight text-hex-dark mt-6 mb-3">This page isn’t here</h1>
      <p className="text-hex-mid mb-8">The link may be old or have a typo.</p>
      <div className="flex flex-wrap justify-center gap-3">
        <Link href="/products" className="btn-yellow">Browse Products</Link>
        <Link href="/homepage" className="btn-ghost">Home</Link>
      </div>
    </main>
  );
}
