'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useDesign, useWords } from '@/components/DesignShell';
import { HEX_DEFAULTS, MOTION_SECONDS, pieceDefaults, rgba } from '@/lib/themeParts';


export default function HeroSection() {
  const { design, base, parts, pieces, pulseColor } = useDesign();
  const w = useWords();
  const isOld = design === 'old';
  const hex = parts['hero.hexagon'] ?? {};
  const hexDefaults = HEX_DEFAULTS[base === '0.9' ? '1.1' : base];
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
    if (spinning || hex.clickSpin === false) return;
    setSpinning(true);
    setTimeout(() => setSpinning(false), 700);
  };

  // ── Decorations ("pieces"), drawn from the theme's settings ───────────────
  const { grid, ring, cornerGlows, hexGlow } = pieces;
  const pulse = pulseColor('hero.button');
  const gridDefaults = pieceDefaults(base).grid;
  // 1.1's grid follows the theme's border color unless the grid is recolored
  const gridLine = base === '1.1' && grid.color === gridDefaults.color && grid.opacity === gridDefaults.opacity
    ? 'var(--h-line)'
    : rgba(grid.color ?? '#FFFFFF', grid.opacity ?? 10);
  const gridMask = grid.focus === 'center'
    ? `radial-gradient(70% 60% at 50% 45%, #000 20%, transparent ${grid.fade}%)`
    : `radial-gradient(ellipse 80% 70% at 70% 45%, #000 0%, transparent ${grid.fade}%)`;
  const glowStrength = (hexGlow.strength ?? 100) / 100;
  const cornerStrength = (cornerGlows.strength ?? 100) / 100;
  const cornerBackground = cornerGlows.on
    ? `radial-gradient(circle at 20% 50%, ${rgba(cornerGlows.color!, 6 * cornerStrength)} 0%, transparent 50%), radial-gradient(circle at 80% 20%, ${rgba(cornerGlows.color2!, 6 * cornerStrength)} 0%, transparent 50%), radial-gradient(circle at 60% 80%, ${rgba(cornerGlows.color3!, 6 * cornerStrength)} 0%, transparent 40%)`
    : undefined;

  // ── Main hexagon settings ─────────────────────────────────────────────────
  let motionStyle: React.CSSProperties | undefined;
  if (hex.motion !== undefined || hex.speed !== undefined) {
    const motion = hex.motion ?? hexDefaults.motion;
    const speed = (hex.speed ?? 100) / 100;
    const secs = MOTION_SECONDS[motion] / speed;
    motionStyle = motion === 'still'
      ? { animation: 'none' }
      : { animation: motion === 'float' ? `float ${secs}s ease-in-out infinite` : motion === 'drift' ? `hexDrift ${secs}s cubic-bezier(0.45, 0, 0.55, 1) infinite` : `hexSpin ${secs}s linear infinite` };
  }
  const hexStroke: React.CSSProperties = {};
  if (hex.color || hex.color2) hexStroke.stroke = hex.color2 ? 'url(#pi3d-hex-gradient)' : hex.color;
  if (hex.thickness) hexStroke.strokeWidth = hex.thickness;
  if (hex.hexFill === 'solid') hexStroke.fill = hex.fillColor ?? hex.color ?? hexDefaults.color;
  if (hex.hexFill === 'glass') hexStroke.fill = 'url(#pi3d-hex-glass)';

  return (
    <section
      className="relative min-h-screen flex flex-col justify-center overflow-hidden pt-20"
      style={cornerBackground ? { backgroundImage: cornerBackground } : undefined}
    >
      {cornerGlows.on && (
        <>
          <div
            className="absolute top-20 left-[-10%] w-[500px] h-[500px] rounded-full opacity-30 pointer-events-none"
            style={{
              background: `radial-gradient(circle, ${rgba(cornerGlows.color!, 15 * cornerStrength)} 0%, transparent 70%)`,
              filter: 'blur(40px)',
            }}
          />
          <div
            className="absolute bottom-10 right-[-5%] w-[400px] h-[400px] rounded-full opacity-30 pointer-events-none"
            style={{
              background: `radial-gradient(circle, ${rgba(cornerGlows.color2!, 15 * cornerStrength)} 0%, transparent 70%)`,
              filter: 'blur(40px)',
            }}
          />
        </>
      )}
      {grid.on && (
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            backgroundImage: `linear-gradient(${gridLine} 1px, transparent 1px), linear-gradient(90deg, ${gridLine} 1px, transparent 1px)`,
            backgroundSize: `${grid.size}px ${grid.size}px`,
            WebkitMaskImage: gridMask,
            maskImage: gridMask,
          }}
        />
      )}
      {hexGlow.on && hexGlow.big && (
        <div
          className="absolute top-1/4 right-[-10%] w-[640px] h-[640px] rounded-full pointer-events-none"
          style={{
            background: `radial-gradient(circle, ${rgba(hexGlow.color!, 38 * glowStrength)} 0%, ${rgba(hexGlow.color!, 8 * glowStrength)} 45%, transparent 70%)`,
            filter: 'blur(30px)',
          }}
        />
      )}
      <div className="max-w-7xl mx-auto px-5 md:px-8 w-full py-16 md:py-24 relative">
        <div className={`grid grid-cols-1 gap-12 items-center ${isOld ? 'lg:grid-cols-2' : 'lg:grid-cols-12 lg:gap-16'}`}>
          {/* Left: Text */}
          <div className={`flex flex-col relative z-10 ${isOld ? 'gap-7' : 'hero-text-col gap-10 lg:col-span-7'}`}>

            {/* Headline */}
            {isOld ? (
              <h1 ref={headlineRef} className="text-hero text-hex-dark font-bold">
                <span data-part="hero.title1">{w('hero.title1')}</span>
                <br />
                <em
                  data-part="hero.title2"
                  className="not-italic"
                  style={{ color: 'var(--color-purple)', fontStyle: 'normal' }}
                >
                  {w('hero.title2')}
                </em>
              </h1>
            ) : (
              <h1 ref={headlineRef} className="hero-title text-hex-dark">
                <span data-part="hero.title1">{w('hero.title1')}</span>
                <br />
                <span data-part="hero.title2" className="outline">{w('hero.title2')}</span>
              </h1>
            )}

            {/* CTAs */}
            {isOld ? (
              <>
                <div ref={ctaRef} className="flex flex-wrap items-center gap-4">
                  <Link
                    href="/products"
                    data-part="hero.button"
                    className={`btn-yellow text-base px-8 py-4 ${pulse ? 'pi3d-pulse' : ''}`}
                    style={pulse ? ({ '--pi3d-pulse': pulse } as React.CSSProperties) : undefined}
                  >
                    {w('hero.button')}
                  </Link>
                </div>
                <div className="flex flex-wrap gap-6 pt-2">
                  <div className="flex flex-col gap-0.5">
                    <span data-part="hero.madeBy" className="font-display text-2xl font-bold text-hex-dark">
                      {w('hero.madeBy')}
                    </span>
                  </div>
                </div>
              </>
            ) : (
              <div ref={ctaRef} className="flex flex-wrap items-center gap-6">
                <Link
                  href="/products"
                  data-part="hero.button"
                  className={`btn-yellow text-base px-8 py-4 ${pulse ? 'pi3d-pulse' : ''}`}
                  style={pulse ? ({ '--pi3d-pulse': pulse } as React.CSSProperties) : undefined}
                >
                  {w('hero.button')}
                </Link>
                <span data-part="hero.madeBy" className="h-mono text-sm text-hex-dark">
                  {w('hero.madeBy')}
                </span>
              </div>
            )}
          </div>

          {/* Right: Large purple hollow hexagon logo */}
          <div
            ref={imgRef}
            className={`flex items-center justify-center relative ${isOld ? '' : 'hero-hex-col lg:col-span-5'}`}
          >
            {hexGlow.on && !hexGlow.big && (
              <div
                className="absolute inset-0 rounded-full pointer-events-none"
                style={{
                  // 0.2 is 1.0's faint look; stronger settings climb to full
                  opacity: Math.min(1, 0.2 * Math.max(1, glowStrength) ** 1.5),
                  background: `radial-gradient(circle, ${rgba(hexGlow.color!, 35 * glowStrength)} 0%, transparent 65%)`,
                  filter: 'blur(30px)',
                }}
              />
            )}
            <div
              data-part="hero.hexagon"
              className={`relative ${hex.clickSpin === false ? '' : 'cursor-pointer'} ${isOld ? 'float-anim' : 'hex-drift'} ${motionStyle ? 'pi3d-anim' : ''}`}
              style={motionStyle}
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
                {hex.hexFill === 'glass' && (
                  <defs>
                    {/* A shine plus the hexagon's own color, so it shows on light and dark pages */}
                    <linearGradient id="pi3d-hex-glass" x1="0.15" y1="0" x2="0.85" y2="1">
                      <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.7" />
                      <stop offset="35%" stopColor={hex.color ?? hexDefaults.color} stopOpacity="0.15" />
                      <stop offset="70%" stopColor={hex.color2 ?? hex.color ?? hexDefaults.color} stopOpacity="0.25" />
                      <stop offset="100%" stopColor={hex.color2 ?? hex.color ?? hexDefaults.color} stopOpacity="0.5" />
                    </linearGradient>
                  </defs>
                )}
                {hex.color2 && (
                  <defs>
                    <linearGradient id="pi3d-hex-gradient" x1="0" y1="0" x2="1" y2="1">
                      <stop offset="0%" stopColor={hex.color ?? hexDefaults.color} />
                      <stop offset="100%" stopColor={hex.color2} />
                    </linearGradient>
                  </defs>
                )}
                {ring.on && (
                  <g className="pi3d-anim" style={{ transformOrigin: '210px 210px', animation: `hexSpin ${ring.speed}s linear infinite` }}>
                    <polygon
                      points="210,6 404,108 404,312 210,414 16,312 16,108"
                      fill="none"
                      stroke={rgba(ring.color!, ring.opacity!)}
                      strokeWidth="1.5"
                      strokeDasharray={`${ring.dot} ${ring.spacing}`}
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
                  style={hexStroke}
                />
              </svg>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
