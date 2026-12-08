import React from 'react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import BetaInfiniteShop from './components/BetaInfiniteShop';
import DesignShell from '@/components/DesignShell';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Products — Printed In 3D',
  description: 'Browse all 3D printed hexagon fidget products. Small, Large, Large Tall, and Seasonal Mystery — choose your size and color.',
  alternates: { canonical: '/products' },
  openGraph: {
    title: 'Products — Printed In 3D',
    description: 'Browse all 3D printed hexagon fidget products.',
    images: [{ url: '/assets/images/app_logo.png', width: 1200, height: 630 }],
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