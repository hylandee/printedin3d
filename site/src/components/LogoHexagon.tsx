'use client';

import React, { useId } from 'react';
import { useDesign } from '@/components/DesignShell';
import { HEX_DEFAULTS } from '@/lib/themeParts';

/** The small logo hexagon. It copies the big homepage hexagon's color and
 * thickness; a theme can still restyle it as its own part. */
export default function LogoHexagon({ size, part }: { size: number; part: string }) {
  const { base, parts } = useDesign();
  const gradientId = `pi3d-logo-${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const defaults = HEX_DEFAULTS[base === '0.9' ? '1.1' : base];
  const hex = parts['hero.hexagon'] ?? {};
  const color = hex.color ?? defaults.color;
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 36 36"
      fill="none"
      aria-hidden="true"
      className="flex-shrink-0 overflow-visible"
      data-part={part}
    >
      {hex.color2 && (
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={color} />
            <stop offset="100%" stopColor={hex.color2} />
          </linearGradient>
        </defs>
      )}
      <polygon
        points="18,3 32,10.5 32,25.5 18,33 4,25.5 4,10.5"
        fill="none"
        stroke={hex.color2 ? `url(#${gradientId})` : color}
        // 2.5 is the logo's normal thickness; scale it like the big one
        strokeWidth={Math.max(1, (2.5 * (hex.thickness ?? defaults.thickness)) / defaults.thickness)}
      />
    </svg>
  );
}
