'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useDesign } from '@/components/DesignShell';


export default function HeroSection() {
  const { design } = useDesign();
  const isOld = design === 'old';
  const headlineRef = useRef<HTMLHeadingElement>(null);
  const subRef = useRef<HTMLParagraphElement>(null);
  const ctaRef = useRef<HTMLDivElement>(null);
  const imgRef = useRef<HTMLDivElement>(null);
  const [spinning, setSpinning] = useState(false);

  useEffect(() => {
    const els = [headlineRef?.current, subRef?.current, ctaRef?.current, imgRef?.current];
    els?.forEach((el, i) => {
      if (!el) return;
      el.style.opacity = '0';
      el.style.transform = 'translateY(40px)';
      setTimeout(() => {
        if (!el) return;
        el.style.transition = `opacity 0.9s cubic-bezier(0.16,1,0.3,1), transform 0.9s cubic-bezier(0.16,1,0.3,1)`;
        el.style.transitionDelay = `${i * 0.15 + 0.2}s`;
        el.style.opacity = '1';
        el.style.transform = 'translateY(0)';
      }, 50);
    });
  }, []);

  const handleHexClick = () => {
    if (spinning) return;
    setSpinning(true);
    setTimeout(() => setSpinning(false), 700);
  };

  return (
    <section
      className={`relative min-h-screen flex flex-col justify-center overflow-hidden pt-20 ${isOld ? 'hex-pattern' : ''}`}
    >
      {isOld ? (
        <>
          <div
            className="absolute top-20 left-[-10%] w-[500px] h-[500px] rounded-full opacity-30 pointer-events-none"
            style={{
              background: 'radial-gradient(circle, rgba(123,94,167,0.15) 0%, transparent 70%)',
              filter: 'blur(40px)',
            }}
          />
          <div
            className="absolute bottom-10 right-[-5%] w-[400px] h-[400px] rounded-full opacity-30 pointer-events-none"
            style={{
              background: 'radial-gradient(circle, rgba(74,144,217,0.15) 0%, transparent 70%)',
              filter: 'blur(40px)',
            }}
          />
        </>
      ) : (
        <>
          <div className="hero-grid absolute inset-0 pointer-events-none" />
          <div
            className="absolute top-1/4 right-[-10%] w-[640px] h-[640px] rounded-full pointer-events-none"
            style={{
              background: 'radial-gradient(circle, rgba(123,94,167,0.38) 0%, rgba(123,94,167,0.08) 45%, transparent 70%)',
              filter: 'blur(30px)',
            }}
          />
        </>
      )}
      <div className="max-w-7xl mx-auto px-5 md:px-8 w-full py-16 md:py-24 relative">
        <div className={`grid grid-cols-1 gap-12 items-center ${isOld ? 'lg:grid-cols-2' : 'lg:grid-cols-12 lg:gap-16'}`}>
          {/* Left: Text */}
          <div className={`flex flex-col relative z-10 ${isOld ? 'gap-7' : 'hero-text-col gap-10 lg:col-span-7'}`}>

            {/* Headline */}
            {isOld ? (
              <h1 ref={headlineRef} className="text-hero text-hex-dark font-bold">
                3D
                <br />
                <em
                  className="not-italic"
                  style={{ color: 'var(--color-purple)', fontStyle: 'normal' }}
                >
                  Things
                </em>
              </h1>
            ) : (
              <h1 ref={headlineRef} className="hero-title text-hex-dark">
                3D
                <br />
                <span className="outline">Things</span>
              </h1>
            )}

            {/* Sub */}
            {/* removed description */}

            {/* CTAs */}
            {isOld ? (
              <>
                <div ref={ctaRef} className="flex flex-wrap items-center gap-4">
                  <Link href="/products" className="btn-yellow pulse-glow text-base px-8 py-4">
                    Browse Products
                  </Link>
                </div>
                <div className="flex flex-wrap gap-6 pt-2">
                  <div className="flex flex-col gap-0.5">
                    <span className="font-display text-2xl font-bold text-hex-dark">
                      Made by Silas
                    </span>
                  </div>
                </div>
              </>
            ) : (
              <div ref={ctaRef} className="flex flex-wrap items-center gap-6">
                <Link href="/products" className="btn-yellow text-base px-8 py-4">
                  Browse Products
                </Link>
                <span className="h-mono text-sm text-hex-dark">
                  Made by Silas
                </span>
              </div>
            )}
          </div>

          {/* Right: Large purple hollow hexagon logo */}
          <div
            ref={imgRef}
            className={`flex items-center justify-center relative ${isOld ? '' : 'hero-hex-col lg:col-span-5'}`}
          >
            {isOld && (
              <div
                className="absolute inset-0 rounded-full opacity-20 pointer-events-none"
                style={{
                  background: 'radial-gradient(circle, rgba(123,94,167,0.35) 0%, transparent 65%)',
                  filter: 'blur(30px)',
                }}
              />
            )}
            <div
              className={`relative cursor-pointer ${isOld ? 'float-anim' : 'hex-drift'}`}
              onClick={handleHexClick}
            >
              <svg
                width="420"
                height="420"
                viewBox="0 0 420 420"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                className={`w-full max-w-xs md:max-w-sm lg:max-w-md transition-transform duration-700 ease-in-out ${spinning ? 'rotate-180' : 'rotate-0'}`}
              >
                {!isOld && (
                  <g className="hex-ring" style={{ transformOrigin: '210px 210px' }}>
                    <polygon
                      points="210,6 404,108 404,312 210,414 16,312 16,108"
                      fill="none"
                      stroke="rgba(237,232,247,0.18)"
                      strokeWidth="1.5"
                      strokeDasharray="3 9"
                      strokeLinejoin="round"
                    />
                  </g>
                )}
                <polygon
                  points="210,30 380,120 380,300 210,390 40,300 40,120"
                  fill="none"
                  stroke="#7B5EA7"
                  strokeWidth="18"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}