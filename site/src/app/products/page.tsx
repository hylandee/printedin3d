import React from 'react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import BetaInfiniteShop from './components/BetaInfiniteShop';
import DesignShell from '@/components/DesignShell';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Products — Printed In 3D',
  description: 'Browse 3D printed fidgets, hexagons, keychains and more, made to order. Pick your product and color, then join the waiting list.',
  alternates: { canonical: '/products/' },
  openGraph: {
    title: 'Products — Printed In 3D',
    description: 'Browse 3D printed fidgets, hexagons, keychains and more, made to order.',
    images: [{ url: '/assets/images/app_logo.png', width: 546, height: 559, alt: 'Printed In 3D' }],
  },
};

export default function ProductsPage() {
  return (
    <DesignShell>
      <Header />
      <main>
        <BetaInfiniteShop />
      </main>
      <Footer />
    </DesignShell>
  );
}