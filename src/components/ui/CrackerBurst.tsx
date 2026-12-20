'use client';

import { useEffect, useRef } from 'react';

interface Origin {
  x: number;
  y: number;
}

type BurstListener = (origin?: Origin) => void;

const listeners = new Set<BurstListener>();
let lastClick: { x: number; y: number; t: number } | null = null;

/**
 * Triggers a Sivakasi-style cracker burst animation from the given screen
 * coordinates, or from the most recent pointer click if omitted.
 */
export function triggerCrackerBurst(origin?: Origin) {
  if (typeof window === 'undefined') return;
  const resolved =
    origin ??
    (lastClick && Date.now() - lastClick.t < 900
      ? { x: lastClick.x, y: lastClick.y }
      : { x: window.innerWidth * 0.5, y: window.innerHeight * 0.45 });

  listeners.forEach((fn) => fn(resolved));
}

const COLORS = [
  '#FFE14D', // Sivakasi gold
  '#FF7A00', // saffron spark
  '#F2311B', // matchbox red
  '#FFFFFF', // hot white core
  '#FF2E88', // festive magenta
  '#FFB703', // warm amber
];

interface Spark {
  x: number;
  y: number;
  px: number;
  py: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  decay: number;
  gravity: number;
  drag: number;
  shape: 'line' | 'star' | 'dot';
  rot: number;
  vrot: number;
}

interface Ring {
  x: number;
  y: number;
  r: number;
  maxR: number;
  alpha: number;
  color: string;
}

export default function CrackerBurst() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const recordClick = (e: PointerEvent) => {
      lastClick = { x: e.clientX, y: e.clientY, t: Date.now() };
    };
    window.addEventListener('pointerdown', recordClick, { passive: true, capture: true });

    const canvas = canvasRef.current;
    if (!canvas) {
      return () => window.removeEventListener('pointerdown', recordClick, { capture: true });
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return () => window.removeEventListener('pointerdown', recordClick, { capture: true });
    }

    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(window.innerWidth * dpr);
      canvas.height = Math.floor(window.innerHeight * dpr);
      canvas.style.width = `${window.innerWidth}px`;
      canvas.style.height = `${window.innerHeight}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize, { passive: true });

    const sparks: Spark[] = [];
    const rings: Ring[] = [];
    let rafId: number | null = null;
    let lastTime = 0;

    const drawStar = (x: number, y: number, r: number, rot: number, color: string) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot);
      ctx.fillStyle = color;
      ctx.beginPath();
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2;
        ctx.lineTo(Math.cos(a) * r * 1.9, Math.sin(a) * r * 1.9);
        ctx.lineTo(Math.cos(a + Math.PI / 4) * r * 0.45, Math.sin(a + Math.PI / 4) * r * 0.45);
      }
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    };

    const tick = (now: number) => {
      const dt = lastTime ? Math.min((now - lastTime) / 16.67, 2.2) : 1;
      lastTime = now;

      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);

      // Shockwave rings
      for (let i = rings.length - 1; i >= 0; i--) {
        const ring = rings[i];
        ring.r += (ring.maxR - ring.r) * 0.22 * dt;
        ring.alpha -= 0.055 * dt;
        if (ring.alpha <= 0.01) {
          rings.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.globalAlpha = Math.max(0, ring.alpha);
        ctx.strokeStyle = ring.color;
        ctx.lineWidth = Math.max(1, 5 * ring.alpha);
        ctx.beginPath();
        ctx.arc(ring.x, ring.y, ring.r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Sparks & stars
      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i];
        s.px = s.x;
        s.py = s.y;
        const drag = Math.pow(s.drag, dt);
        s.vx *= drag;
        s.vy *= drag;
        s.vy += s.gravity * dt;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.rot += s.vrot * dt;
        s.alpha -= s.decay * dt;

        if (s.alpha <= 0.01) {
          sparks.splice(i, 1);
          continue;
        }

        ctx.save();
        ctx.globalAlpha = Math.max(0, s.alpha);
        if (s.shape === 'line') {
          ctx.strokeStyle = s.color;
          ctx.lineWidth = s.size;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(s.px, s.py);
          ctx.lineTo(s.x, s.y);
          ctx.stroke();
        } else if (s.shape === 'star') {
          drawStar(s.x, s.y, s.size, s.rot, s.color);
        } else {
          ctx.fillStyle = s.color;
          ctx.beginPath();
          ctx.arc(s.x, s.y, s.size * 0.65, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      if (sparks.length > 0 || rings.length > 0) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        rafId = null;
        lastTime = 0;
        ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
      }
    };

    const spawn = (origin?: Origin) => {
      const cx = origin?.x ?? window.innerWidth * 0.5;
      const cy = origin?.y ?? window.innerHeight * 0.45;

      // Primary bright flash ring + secondary warm ring
      rings.push({ x: cx, y: cy, r: 6, maxR: 78, alpha: 0.95, color: '#FFE14D' });
      rings.push({ x: cx, y: cy, r: 2, maxR: 46, alpha: 0.85, color: '#FFFFFF' });

      // Main radial cracker burst
      const count = 44;
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.25;
        const speed = 3.2 + Math.random() * 7.8;
        const r = Math.random();
        const shape: Spark['shape'] = r < 0.55 ? 'line' : r < 0.8 ? 'star' : 'dot';
        sparks.push({
          x: cx,
          y: cy,
          px: cx,
          py: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 1.4,
          size: shape === 'star' ? 2.6 + Math.random() * 2.4 : 2 + Math.random() * 2.4,
          color: COLORS[Math.floor(Math.random() * COLORS.length)],
          alpha: 1,
          decay: 0.018 + Math.random() * 0.02,
          gravity: 0.16 + Math.random() * 0.08,
          drag: 0.955,
          shape,
          rot: Math.random() * Math.PI,
          vrot: (Math.random() - 0.5) * 0.25,
        });
      }

      // Secondary trailing micro-sparks
      for (let i = 0; i < 16; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 1.4 + Math.random() * 3.2;
        sparks.push({
          x: cx,
          y: cy,
          px: cx,
          py: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 0.8,
          size: 1.8 + Math.random() * 1.4,
          color: i % 2 === 0 ? '#FFE14D' : '#FFFFFF',
          alpha: 0.95,
          decay: 0.028 + Math.random() * 0.022,
          gravity: 0.11,
          drag: 0.94,
          shape: 'dot',
          rot: 0,
          vrot: 0,
        });
      }

      if (rafId === null) {
        lastTime = 0;
        rafId = window.requestAnimationFrame(tick);
      }
    };

    listeners.add(spawn);

    return () => {
      listeners.delete(spawn);
      window.removeEventListener('pointerdown', recordClick, { capture: true });
      window.removeEventListener('resize', resize);
      if (rafId !== null) window.cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      style={{
        position: 'fixed',
        inset: 0,
        pointerEvents: 'none',
        zIndex: 99999,
      }}
    />
  );
}
