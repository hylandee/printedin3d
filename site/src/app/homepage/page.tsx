import React from 'react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import HeroSection from './components/HeroSection';
import WaitingList from './components/WaitingList';
import ReviewsMarquee from './components/ReviewsMarquee';
import DesignShell from '@/components/DesignShell';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Printed In 3D — 3D Printed Fidget Hexagons',
  description: 'Satisfying 3D printed hexagon fidget toys, made to order. Choose your size, pick your color, and get one delivered in days.',
  alternates: { canonical: '/homepage/' },
  openGraph: {
    title: 'Printed In 3D — 3D Printed Fidget Hexagons',
    description: 'Satisfying 3D printed hexagon fidget toys, made to order.',
    images: [{ url: '/assets/images/app_logo.png', width: 546, height: 559, alt: 'Printed In 3D' }],
  },
};

export default function Homepage() {
  return (
    <DesignShell>
      <Header />
      <main>
        <HeroSection />
        <WaitingList />
        <ReviewsMarquee />
      </main>
      <Footer />
    </DesignShell>
  );
}