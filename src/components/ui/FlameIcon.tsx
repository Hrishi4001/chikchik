import React from 'react';
import { Flame } from 'lucide-react';

/**
 * Flame that "fills up" with what's in the bag:
 * 0 = outline only, 1 = lower half lit, 2+ = fully lit.
 */
export default function FlameIcon({ count, size = 18, strokeWidth = 2 }: { count: number; size?: number; strokeWidth?: number }) {
  const fill = count <= 0 ? 0 : count === 1 ? 50 : 100;
  return (
    <span style={{ position: 'relative', display: 'inline-flex', width: size, height: size, color: 'var(--color-fire)' }} aria-hidden="true">
      <Flame size={size} strokeWidth={strokeWidth} />
      {fill > 0 && (
        <Flame
          size={size}
          strokeWidth={strokeWidth}
          fill="currentColor"
          style={{ position: 'absolute', inset: 0, clipPath: `inset(${100 - fill}% 0 0 0)`, transition: 'clip-path 0.3s ease' }}
        />
      )}
    </span>
  );
}
