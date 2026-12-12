'use client';

import React, { useEffect, useRef, useState } from 'react';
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
  backdrop: string;
  rayColor: string;
  badgeBg: string;
  badgeInk: string;
}

const FEATURED_LIGHTERS: FeaturedLighter[] = [
  {
    slug: 'king-deluxe-jet-lighter',
    title: 'King Deluxe',
    edition: 'NO. 01',
    kicker: 'Sivakasi Royal Print',
    tagline: 'Delux quality windproof jet flame',
    price: 399,
    cutout: '/images/claw/king-deluxe-jet.png?v=2',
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
  const litTimerRef = useRef<number | null>(null);

  const current = FEATURED_LIGHTERS[activeIndex];
  const matchedProduct = products.find((p) => p.slug === current.slug);
  const displayPrice = matchedProduct ? formatPrice(matchedProduct.price) : `₹${current.price}`;

  useEffect(() => {
    const id = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % FEATURED_LIGHTERS.length);
    }, 5500);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    return () => {
      if (litTimerRef.current) window.clearTimeout(litTimerRef.current);
    };
  }, []);

  const triggerSpark = () => {
    setIsLit(false);
    window.requestAnimationFrame(() => {
      setIsLit(true);
      if (litTimerRef.current) window.clearTimeout(litTimerRef.current);
      litTimerRef.current = window.setTimeout(() => setIsLit(false), 2100);
    });
  };

  const handleStageMove = (e: React.MouseEvent<HTMLDivElement>) => {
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
      <div
        className={`matchbox-stage ${isLit ? 'is-lit' : ''}`}
        onMouseMove={handleStageMove}
        onMouseLeave={handleStageLeave}
      >
        <div className="matchbox-sunburst" aria-hidden="true" />
        <div className="matchbox-halftone" aria-hidden="true" />

        <button
          type="button"
          className="matchbox-lighter-btn"
          onClick={triggerSpark}
          aria-label={`Flick ${current.title} lighter to spark a flame`}
          style={{
            transform: `perspective(900px) rotateY(${tilt.x}deg) rotateX(${tilt.y}deg)`,
          }}
        >
          <span className="matchbox-flame-wrap" aria-hidden="true">
            <span className="matchbox-flame-outer" />
            <span className="matchbox-flame-inner" />
            <span className="matchbox-spark matchbox-spark--1" />
            <span className="matchbox-spark matchbox-spark--2" />
            <span className="matchbox-spark matchbox-spark--3" />
            <span className="matchbox-spark matchbox-spark--4" />
          </span>

          <img
            key={current.slug}
            src={current.cutout}
            alt={`${current.title} — ${current.tagline}`}
            className="matchbox-lighter-img"
            width={360}
            height={520}
            fetchPriority="high"
            draggable={false}
          />
          <span className="matchbox-lighter-shadow" aria-hidden="true" />
        </button>

        <Link
          href={`/product/${current.slug}`}
          className="matchbox-sticker"
          aria-label={`View ${current.title} for ${displayPrice}`}
        >
          <span className="matchbox-sticker-name">{current.title}</span>
          <span className="matchbox-sticker-meta">
            {displayPrice} · See it →
          </span>
        </Link>
      </div>
    </section>
  );
}
