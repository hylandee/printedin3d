'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import AppImage from '@/components/ui/AppImage';

const products = [
  {
    id: 'small-hex',
    name: 'Small Hexagon',
    tagline: 'Very small, but very flexible.',
    price: '$3',
    color: 'Blue',
    colorHex: '#4A90D9',
    waitTime: '1–3 days',
    badge: 'Most Popular',
    badgeColor: 'bg-hex-yellow text-hex-dark',
    image: '/assets/images/IMG_1720-removebg-preview-1775097592798.png',
    imageAlt: 'Small 3D printed hexagon fidget toy, very small but very flexible',
    isMystery: false,
    description: 'Very small, but very flexible.',
    specs: [
      { label: 'Size', value: 'Small' },
      { label: 'Material', value: 'PLA+ Filament' },
      { label: 'Wait', value: '1–3 days' },
    ],
  },
  {
    id: 'large-hex',
    name: 'Large Hexagon',
    tagline: "The most basic hexagon. It\'s pretty cool.",
    price: '$4',
    color: 'Blue',
    colorHex: '#4A90D9',
    waitTime: '1–7 days',
    badge: null,
    badgeColor: '',
    image: '/assets/images/67-removebg-preview-1775095746359.png',
    imageAlt: 'Large blue 3D printed hexagon fidget toy',
    isMystery: false,
    description: "The most basic hexagon. It\'s pretty cool.",
    specs: [
      { label: 'Size', value: 'Large' },
      { label: 'Material', value: 'PLA+ Filament' },
      { label: 'Wait', value: '1–7 days' },
    ],
  },
  {
    id: 'large-tall-hex',
    name: 'Large Tall Hexagon',
    tagline: 'Extremely tall, but very fragile.',
    price: '$6',
    color: 'Green',
    colorHex: '#5BAD6F',
    waitTime: '1–6 days',
    badge: 'New',
    badgeColor: 'bg-hex-green text-white',
    image: '/assets/images/IMG_1719-removebg-preview-1775097461064.png',
    imageAlt: 'Large tall green 3D printed hexagon fidget toy, extremely tall but very fragile',
    isMystery: false,
    description: 'Extremely tall, but very fragile.',
    specs: [
      { label: 'Size', value: 'Large Tall' },
      { label: 'Material', value: 'PLA+ Filament' },
      { label: 'Wait', value: '1–6 days' },
    ],
  },
  {
    id: 'seasonal-mystery',
    name: 'Seasonal',
    tagline: 'Limited release. Details withheld.',
    price: '???',
    color: 'Mystery',
    colorHex: '#7B5EA7',
    waitTime: '???',
    badge: 'Limited',
    badgeColor: 'bg-hex-purple text-white',
    image: null,
    imageAlt: 'Mystery seasonal product',
    isMystery: true,
    description:
      'Seasonal release.',
    specs: [
      { label: 'Size', value: '???' },
      { label: 'Material', value: '???' },
      { label: 'Wait', value: '???' },
    ],
  },
];

type ProductType = typeof products[0];

export default function ProductsPreview() {
  const sectionRef = useRef<HTMLElement>(null);
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);
  const [activeProduct, setActiveProduct] = useState<ProductType | null>(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('visible');
          }
        });
      },
      { threshold: 0.1 }
    );

    cardRefs.current.forEach((card) => {
      if (card) observer.observe(card);
    });

    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActiveProduct(null);
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, []);

  useEffect(() => {
    if (activeProduct) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => { document.body.style.overflow = ''; };
  }, [activeProduct]);

  return (
    <>
      <section className="py-20 px-5 md:px-8 max-w-7xl mx-auto" id="products" ref={sectionRef}>
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 mb-12">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.35em] text-hex-purple mb-3">
              The Collection
            </p>
            <h2 className="font-display text-5xl md:text-6xl font-bold tracking-tight text-hex-dark leading-none">
              Products
            </h2>
          </div>
          <Link
            href="/products"
            className="btn-ghost self-start sm:self-auto text-sm"
          >
Shop →
          </Link>
        </div>

        {/* Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {products.map((product, i) => (
            <div
              key={product.id}
              ref={(el) => { cardRefs.current[i] = el; }}
              className={`reveal reveal-delay-${i + 1} card-hex flex flex-col overflow-hidden ${
                product.isMystery ? 'mystery-card' : ''
              }`}
            >
              {/* Image area */}
              <div className="relative p-6 pb-4">
                {/* Badge */}
                {product.badge && (
                  <span
                    className={`absolute top-4 left-4 text-[10px] font-bold uppercase tracking-wider px-3 py-1 rounded-full z-10 ${product.badgeColor}`}
                  >
                    {product.badge}
                  </span>
                )}

                {product.isMystery ? (
                  <div className="aspect-square relative flex items-center justify-center">
                    <div className="mystery-stars absolute inset-0 rounded-2xl" />
                    <div className="relative z-10 flex flex-col items-center gap-3">
                      <span className="text-7xl">❓</span>
                      <span className="font-display text-white text-xl font-bold tracking-tight">
                        Coming Soon
                      </span>
                    </div>
                  </div>
                ) : (
                  <div className="aspect-square product-img-wrap">
                    <AppImage
                      src={product.image!}
                      alt={product.imageAlt}
                      width={300}
                      height={300}
                      className="w-full h-full object-contain p-4 transition-transform duration-500 hover:scale-105"
                    />
                  </div>
                )}
              </div>

              {/* Info */}
              <div className="flex flex-col gap-3 px-5 pb-5 flex-1">
                <div>
                  <h3
                    className={`font-display text-xl font-bold tracking-tight leading-tight ${
                      product.isMystery ? 'text-white' : 'text-hex-dark'
                    }`}
                  >
                    {product.name}
                  </h3>
                  <p
                    className={`text-sm mt-0.5 ${
                      product.isMystery ? 'text-white/60' : 'text-hex-muted'
                    }`}
                  >
                    {product.tagline}
                  </p>
                </div>

                {/* Color + wait */}
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="wait-badge" style={product.isMystery ? { background: 'rgba(255,255,255,0.1)', color: 'rgba(255,255,255,0.6)' } : {}}>
                    <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                      <circle cx="12" cy="12" r="10" />
                      <path d="M12 6v6l4 2" />
                    </svg>
                    {product.waitTime}
                  </span>
                </div>

                {/* Price + CTA */}
                <div className="flex items-center justify-between mt-auto pt-2">
                  <span className="price-badge" style={product.isMystery ? { background: 'rgba(123,94,167,0.8)' } : {}}>
                    {product.price}
                  </span>
                  {product.isMystery ? (
                    <button
                      className="btn-yellow text-sm"
                      onClick={() => setActiveProduct(product)}
                    >
                      Details
                    </button>
                  ) : (
                    <Link href="/products" className="btn-yellow text-sm">
                      Buy Now
                    </Link>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Seasonal Detail Modal */}
      {activeProduct && activeProduct.isMystery && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4"
          onClick={() => setActiveProduct(null)}
        >
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" />

          <div
            className="relative w-full max-w-lg rounded-3xl overflow-hidden shadow-2xl mystery-card"
            onClick={(e) => e.stopPropagation()}
            style={{ maxHeight: '90vh', overflowY: 'auto' }}
          >
            {/* Close */}
            <button
              className="absolute top-4 right-4 z-10 w-7 h-7 rounded-full bg-black/10 flex items-center justify-center text-xs font-bold hover:bg-black/20 transition-colors text-white"
              onClick={() => setActiveProduct(null)}
              aria-label="Close"
            >
              ✕
            </button>

            {/* Image */}
            <div className="p-8 pb-4 flex justify-center">
              <div className="w-40 h-40 relative flex items-center justify-center">
                <div className="mystery-stars absolute inset-0 rounded-2xl" />
                <span className="text-7xl relative z-10">❓</span>
              </div>
            </div>

            {/* Content */}
            <div className="px-8 pb-8">
              {activeProduct.badge && (
                <span className={`text-[10px] font-bold uppercase tracking-wider px-3 py-1 rounded-full mb-3 inline-block ${activeProduct.badgeColor}`}>
                  {activeProduct.badge}
                </span>
              )}
              <h2 className="font-display text-3xl font-bold mb-2 text-white">
                {activeProduct.name}
              </h2>
              <p className="text-sm leading-relaxed mb-6 text-white/70">
                {activeProduct.description}
              </p>

              <div className="grid grid-cols-2 gap-3 mb-6">
                {activeProduct.specs.map((spec) => (
                  <div
                    key={spec.label}
                    className="rounded-2xl p-3"
                    style={{ background: 'rgba(255,255,255,0.07)' }}
                  >
                    <p className="text-[10px] font-bold uppercase tracking-wider mb-1 text-white/40">
                      {spec.label}
                    </p>
                    <p className="text-sm font-semibold text-white">
                      {spec.value}
                    </p>
                  </div>
                ))}
              </div>

              <div className="flex items-center justify-between">
                <span className="price-badge text-xl" style={{ background: 'rgba(123,94,167,0.8)' }}>
                  {activeProduct.price}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}