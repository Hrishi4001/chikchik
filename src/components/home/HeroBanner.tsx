'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useStore } from '@/context/StoreContext';

interface FeaturedLighter {
  slug: string;
  title: string;
  edition: string;
  kicker: string;
  tagline: string;
  price: number;
  cutout: string;
  litCutout: string;
  /** Position & width of the real open-lighter photo relative to the closed lighter box (%). */
  litLeftPct: number;
  litBottomPct: number;
  litWidthPct: number;
  /** Flame horizontal center, bottom edge (tucked inside chimney rim), and width (%). */
  flameLeftPct: number;
  flameBottomPct: number;
  flameWidthPct: number;
  backdrop: string;
  rayColor: string;
  badgeBg: string;
  badgeInk: string;
}

const FLAME_SRC = '/images/claw/flame.png?v=1';

const FEATURED_LIGHTERS: FeaturedLighter[] = [
  {
    slug: 'king-deluxe-jet-lighter',
    title: 'King Deluxe',
    edition: 'NO. 01',
    kicker: 'Sivakasi Royal Print',
    tagline: 'Delux quality flip-top flint',
    price: 499,
    cutout: '/images/claw/king-deluxe-jet.png?v=2',
    litCutout: '/images/claw/king-deluxe-jet-lit.png?v=1',
    litLeftPct: -62.05,
    litBottomPct: -0.55,
    litWidthPct: 163.46,
    flameLeftPct: 50.29,
    flameBottomPct: 95.8,
    flameWidthPct: 16.0,
    backdrop: '#1C94B8',
    rayColor: '#FFE14D',
    badgeBg: '#FFE14D',
    badgeInk: '#111111',
  },
  {
    slug: 'road-king-flip-top-lighter',
    title: 'Road King',
    edition: 'NO. 02',
    kicker: 'Highway Truck Art',
    tagline: 'Horn OK Please flip-top metal',
    price: 499,
    cutout: '/images/claw/407-lorry-flip-top.png?v=2',
    litCutout: '/images/claw/407-lorry-flip-top-lit.png?v=1',
    litLeftPct: -40.45,
    litBottomPct: -0.62,
    litWidthPct: 141.06,
    flameLeftPct: 50.87,
    flameBottomPct: 86.0,
    flameWidthPct: 15.5,
    backdrop: '#1A7F4B',
    rayColor: '#FFB703',
    badgeBg: '#EA5B29',
    badgeInk: '#FFFFFF',
  },
  {
    slug: 'lucifer-flip-top-lighter',
    title: 'Lucifer',
    edition: 'NO. 03',
    kicker: 'Tantric Pop Edition',
    tagline: 'Third-eye crimson flip-top',
    price: 499,
    cutout: '/images/claw/lucifer-flip-top.png?v=2',
    litCutout: '/images/claw/lucifer-flip-top-lit.png?v=1',
    litLeftPct: -39.05,
    litBottomPct: -0.76,
    litWidthPct: 139.07,
    flameLeftPct: 50.79,
    flameBottomPct: 85.2,
    flameWidthPct: 15.0,
    backdrop: '#2340FF',
    rayColor: '#F2311B',
    badgeBg: '#FFE14D',
    badgeInk: '#111111',
  },
  {
    slug: 'mexican-wrestler-flip-top-lighter',
    title: 'Mexican Wrestler',
    edition: 'NO. 04',
    kicker: 'Lucha Libre Ink',
    tagline: 'Heavy-metal masked flip-top',
    price: 499,
    cutout: '/images/claw/mexican-wrestler-flip-top.png?v=2',
    litCutout: '/images/claw/mexican-wrestler-flip-top-lit.png?v=1',
    litLeftPct: -37.98,
    litBottomPct: -0.19,
    litWidthPct: 138.25,
    flameLeftPct: 51.87,
    flameBottomPct: 84.9,
    flameWidthPct: 14.8,
    backdrop: '#182436',
    rayColor: '#24B48E',
    badgeBg: '#F2311B',
    badgeInk: '#FFFFFF',
  },
];

export default function HeroBanner() {
  const { products, formatPrice } = useStore();
  const [activeIndex, setActiveIndex] = useState(0);
  const [isLit, setIsLit] = useState(false);
  const [tilt, setTilt] = useState({ x: 0, y: 0 });
  const [loadedMap, setLoadedMap] = useState<Record<string, true>>({});
  const lighterImgRef = useRef<HTMLImageElement | null>(null);

  const markLoaded = useCallback((src: string) => {
    setLoadedMap((prev) => (prev[src] ? prev : { ...prev, [src]: true }));
  }, []);

  // Preload all closed lighter images, real open/lit photos, and flame
  useEffect(() => {
    const urls = new Set<string>([FLAME_SRC]);
    FEATURED_LIGHTERS.forEach((item) => {
      urls.add(item.cutout);
      urls.add(item.litCutout);
    });
    const imgs: HTMLImageElement[] = [];
    urls.forEach((url) => {
      const img = new window.Image();
      img.decoding = 'async';
      img.onload = () => markLoaded(url);
      img.src = url;
      if (img.complete && img.naturalWidth > 0) {
        markLoaded(url);
      }
      imgs.push(img);
    });
    return () => {
      imgs.forEach((img) => {
        img.onload = null;
      });
    };
  }, [markLoaded]);

  const current = FEATURED_LIGHTERS[activeIndex];
  const matchedProduct = products.find((p) => p.slug === current.slug);
  const displayPrice = matchedProduct ? formatPrice(matchedProduct.price) : `₹${current.price}`;

  const isLitReady = Boolean(loadedMap[current.litCutout]);
  const isFlameReady = Boolean(loadedMap[FLAME_SRC]);
  const showLit = isLit && isLitReady;
  const showFlame = showLit && isFlameReady;

  // Catch already-cached active image
  useEffect(() => {
    const el = lighterImgRef.current;
    if (el && el.complete && el.naturalWidth > 0) {
      markLoaded(current.cutout);
    }
  }, [current.cutout, markLoaded]);

  useEffect(() => {
    const id = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % FEATURED_LIGHTERS.length);
      setIsLit(false);
    }, 3000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    const id = window.setInterval(() => {
      setIsLit((prev) => !prev);
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  const handleStageMove = (e: React.MouseEvent<HTMLAnchorElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({ x: nx * 14, y: ny * -12 });
  };

  const handleStageLeave = () => setTilt({ x: 0, y: 0 });

  return (
    <section
      className="matchbox-hero"
      aria-label="Chikchik Designer Lighters Showcase"
      style={
        {
          '--hero-stage-bg': current.backdrop,
          '--hero-ray-color': current.rayColor,
          '--hero-badge-bg': current.badgeBg,
          '--hero-badge-ink': current.badgeInk,
        } as React.CSSProperties
      }
    >
      <Link
        href={`/product/${current.slug}`}
        className="matchbox-stage"
        aria-label={`View ${current.title} for ${displayPrice}`}
        onMouseMove={handleStageMove}
        onMouseLeave={handleStageLeave}
      >
        <div className="matchbox-sunburst" aria-hidden="true" />
        <div className="matchbox-halftone" aria-hidden="true" />

        <div
          className="matchbox-lighter-btn"
          style={{
            transform: `perspective(900px) rotateY(${tilt.x}deg) rotateX(${tilt.y}deg)`,
          }}
        >
          <div
            key={current.slug}
            className={`matchbox-lighter-frame ${showLit ? 'is-open' : ''}`}
          >
            {/* Flame tucked behind the real steel chimney opening */}
            <img
              src={FLAME_SRC}
              alt=""
              aria-hidden="true"
              className={`matchbox-lighter-flame ${showFlame ? 'is-visible' : ''}`}
              style={{
                left: `${current.flameLeftPct}%`,
                bottom: `${current.flameBottomPct}%`,
                width: `${current.flameWidthPct}%`,
              }}
              draggable={false}
            />

            {/* Closed lighter (sets the exact frame footprint & shows when lid is shut) */}
            <img
              ref={lighterImgRef}
              src={current.cutout}
              alt={`${current.title} — ${current.tagline}`}
              className={`matchbox-lighter-img matchbox-lighter-closed ${showLit ? 'is-hidden' : ''}`}
              width={360}
              height={520}
              fetchPriority="high"
              onLoad={() => markLoaded(current.cutout)}
              draggable={false}
            />

            {/* Real photographed open lighter (seamless 3D lid, hinge, cam, chimney & wheel) */}
            <img
              src={current.litCutout}
              alt=""
              aria-hidden="true"
              className={`matchbox-lighter-lit ${showLit ? 'is-visible' : ''}`}
              style={{
                left: `${current.litLeftPct}%`,
                bottom: `${current.litBottomPct}%`,
                width: `${current.litWidthPct}%`,
              }}
              draggable={false}
            />
          </div>
          <span className="matchbox-lighter-shadow" aria-hidden="true" />
        </div>

        <span className="matchbox-sticker">
          <span className="matchbox-sticker-name">{current.title}</span>
          <span className="matchbox-sticker-meta">
            {displayPrice} · See it →
          </span>
        </span>
      </Link>
    </section>
  );
}
