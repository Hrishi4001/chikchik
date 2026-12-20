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
  /** Horizontal lid/body seam position as % from top of cutout image. */
  seamPct: number;
  /** Left hinge pin pivot X coordinate as % from left of cutout image. */
  hingeXPct: number;
  /** Lighter metal body left edge as % of cutout image width. */
  bodyLeftPct: number;
  /** Lighter metal body width as % of cutout image width. */
  bodyWidthPct: number;
  backdrop: string;
  rayColor: string;
  badgeBg: string;
  badgeInk: string;
}

const FLAME_SRC = '/images/claw/flame.png?v=1';
const INSERT_SRC = '/images/claw/insert.png?v=3';

const FEATURED_LIGHTERS: FeaturedLighter[] = [
  {
    slug: 'king-deluxe-jet-lighter',
    title: 'King Deluxe',
    edition: 'NO. 01',
    kicker: 'Sivakasi Royal Print',
    tagline: 'Delux quality flip-top flint',
    price: 399,
    cutout: '/images/claw/king-deluxe-jet.png?v=2',
    seamPct: 39.83,
    hingeXPct: 1.2,
    bodyLeftPct: 3.59,
    bodyWidthPct: 95.69,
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
    price: 399,
    cutout: '/images/claw/407-lorry-flip-top.png?v=2',
    seamPct: 39.5,
    hingeXPct: 1.19,
    bodyLeftPct: 3.82,
    bodyWidthPct: 95.7,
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
    price: 399,
    cutout: '/images/claw/lucifer-flip-top.png?v=2',
    seamPct: 39.55,
    hingeXPct: 1.33,
    bodyLeftPct: 3.71,
    bodyWidthPct: 94.96,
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
    price: 399,
    cutout: '/images/claw/mexican-wrestler-flip-top.png?v=2',
    seamPct: 39.41,
    hingeXPct: 1.87,
    bodyLeftPct: 4.0,
    bodyWidthPct: 94.4,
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

  // Preload all closed lighter images, shared steel insert, and flame
  useEffect(() => {
    const urls = new Set<string>([FLAME_SRC, INSERT_SRC]);
    FEATURED_LIGHTERS.forEach((item) => {
      urls.add(item.cutout);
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

  const isInsertReady = Boolean(loadedMap[INSERT_SRC]);
  const isFlameReady = Boolean(loadedMap[FLAME_SRC]);
  const showLit = isLit && isInsertReady;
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

  // Fit insert.png (313x153) so its steel base plate (x=18..312, width=294px) fills 97% of body opening flush
  const plateLeftPct = current.bodyLeftPct + current.bodyWidthPct * 0.015;
  const plateWidthPct = current.bodyWidthPct * 0.97;
  const insertWidthPct = plateWidthPct * (313 / 294);
  const insertLeftPct = plateLeftPct - insertWidthPct * (18 / 313);
  // Chimney opening center sits at x=49.36% of insert.png
  const flameCenterPct = insertLeftPct + insertWidthPct * 0.4936;
  const flameWidthPct = plateWidthPct * 0.24;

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
            {/* Flame behind chimney lip, rises straight out of the insert */}
            <img
              src={FLAME_SRC}
              alt=""
              aria-hidden="true"
              className={`matchbox-lighter-flame ${showFlame ? 'is-visible' : ''}`}
              style={{
                left: `${flameCenterPct}%`,
                bottom: `${100 - current.seamPct + 27.3}%`,
                width: `${flameWidthPct}%`,
              }}
              draggable={false}
            />

            {/* Shared steel insert (chimney, cam, flint wheel) tucked behind body seam */}
            <img
              src={INSERT_SRC}
              alt=""
              aria-hidden="true"
              className={`matchbox-lighter-insert ${showLit ? 'is-visible' : ''}`}
              style={{
                left: `${insertLeftPct}%`,
                bottom: `${100 - current.seamPct - 1.2}%`,
                width: `${insertWidthPct}%`,
              }}
              draggable={false}
            />

            {/* Body: exact lower pixels from the closed lighter — never moves or morphs */}
            <img
              ref={lighterImgRef}
              src={current.cutout}
              alt={`${current.title} — ${current.tagline}`}
              className="matchbox-lighter-img matchbox-lighter-body"
              width={360}
              height={520}
              style={{
                clipPath: `inset(${current.seamPct}% 0 0 0)`,
              }}
              fetchPriority="high"
              onLoad={() => markLoaded(current.cutout)}
              draggable={false}
            />

            {/* Lid: exact upper pixels from the closed lighter — rotates on the hinge pin */}
            <img
              src={current.cutout}
              alt=""
              aria-hidden="true"
              className="matchbox-lighter-img matchbox-lighter-lid"
              width={360}
              height={520}
              style={{
                clipPath: `inset(0 0 ${100 - current.seamPct - 0.18}% 0)`,
                transformOrigin: `${current.hingeXPct}% ${current.seamPct}%`,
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
