'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useDesign } from '@/components/DesignShell';
import ProductsGrid from './ProductsGrid';
import SuggestPrint from './SuggestPrint';

const PLACEHOLDERS = [
  'Lorem ipsum dolor sit amet',
  'TODO: put products here',
  'undefined',
  'NaN items found',
  '[object Object]',
  'Loading... loading... loading...',
  'PRODUCT_NAME_HERE',
  'null',
];

function UnfinishedStrip({ index }: { index: number }) {
  const text = PLACEHOLDERS[index % PLACEHOLDERS.length];
  const tilt = ((index * 37) % 7) - 3;
  const shift = ((index * 53) % 90) - 30;
  return (
    <div
      aria-hidden="true"
      style={{
        margin: '12px 0',
        padding: '8px 14px',
        marginLeft: `${shift}px`,
        transform: `rotate(${tilt}deg)`,
        border: '2px dashed #999',
        background: index % 3 === 0 ? '#ffff99' : '#e8e8e8',
        color: '#333',
        fontFamily: 'monospace',
        fontSize: 13,
        width: `${55 + ((index * 17) % 45)}%`,
        overflow: 'hidden',
        whiteSpace: 'nowrap',
      }}
    >
      {text} {index % 2 === 0 ? '...' : '(unfinished)'} #{index + 1}
    </div>
  );
}

function BrokenImageBox({ index }: { index: number }) {
  return (
    <div
      aria-hidden="true"
      style={{
        display: 'inline-block',
        width: 80 + ((index * 23) % 120),
        height: 60 + ((index * 31) % 80),
        margin: '8px 14px',
        border: '1px solid #888',
        background:
          'repeating-linear-gradient(45deg,#ddd,#ddd 6px,#f4f4f4 6px,#f4f4f4 12px)',
        color: '#777',
        fontSize: 11,
        fontFamily: 'monospace',
        padding: 4,
      }}
    >
      ▢ image failed to load
    </div>
  );
}

export default function BetaInfiniteShop() {
  const { version } = useDesign();
  const isBeta = version === '0.9';
  const [copies, setCopies] = useState(2);
  const sentinelRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!isBeta) {
      setCopies(2);
      return;
    }
    const el = sentinelRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          // Cap DOM growth: keep adding copies but never let it run away entirely
          setCopies((c) => (c < 60 ? c + 1 : c));
        }
      },
      { rootMargin: '1200px 0px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [isBeta, copies]);

  if (!isBeta) {
    return (
      <>
        <ProductsGrid />
        <SuggestPrint />
      </>
    );
  }

  const list = Array.from({ length: copies }, (_, i) => i);

  return (
    <>
      {list.map((i) => (
        <div key={i} data-beta-copy={i}>
          {i > 0 && (
            <>
              <UnfinishedStrip index={i * 2} />
              <BrokenImageBox index={i} />
              <BrokenImageBox index={i + 3} />
              <UnfinishedStrip index={i * 2 + 1} />
            </>
          )}
          <ProductsGrid />
          {i % 2 === 0 && <SuggestPrint />}
        </div>
      ))}
      <div ref={sentinelRef} style={{ height: 40 }}>
        <UnfinishedStrip index={copies * 2} />
      </div>
    </>
  );
}
