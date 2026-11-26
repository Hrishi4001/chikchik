'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { useStore } from '@/context/StoreContext';
import ProductCard from '@/components/product/ProductCard';
import ClawMachine from '@/components/home/ClawMachine';
import BlisterWall from '@/components/home/BlisterWall';
import type { Product } from '@/lib/types';
import { FAQ_GROUPS } from '@/lib/faq';
import { LEGAL } from '@/lib/legal';

// One editorial banner + product rail per category, in this order
const CATEGORY_BANNERS = [
  {
    id: '90s-nostalgia',
    eyebrow: 'The',
    title: "90's Nostalgia",
    images: ['/images/labels/husn-ki-teeli.jpg', '/images/labels/bollywood-queen.jpg', '/images/labels/eyes.jpg']
  },
  {
    id: 'rogg',
    eyebrow: 'The',
    title: 'Rogg',
    images: ['/images/labels/tiger.jpg', '/images/labels/king.jpg', '/images/labels/kolhapuri.jpg']
  }
];

const MARQUEE_ITEMS = ['Solid metal build', 'Gift-ready packaging', `Free shipping above ₹${LEGAL.freeShippingThreshold}`, 'Secure payments'];

const SHOP_LINKS = [
  { label: 'All Lighters', href: '/shop' },
  { label: "90's Nostalgia", href: '/shop?category=90s-nostalgia' },
  { label: 'Rogg', href: '/shop?category=rogg' }
];

export default function HomePage() {
  const { products } = useStore();

  // Lead every rail with pieces that can actually be bought
  const available = (p: Product) => p.inStock && p.stockCount > 0;
  const byStock = [...products].sort((a, b) => Number(available(b)) - Number(available(a)));
  const freshReleases = byStock.filter((p) => p.isNewArrival).concat(byStock.filter((p) => !p.isNewArrival));

  const productFaqs = FAQ_GROUPS.find((g) => g.heading === 'Products & Gifting')?.items.slice(0, 3) ?? [];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 0, backgroundColor: '#FFFFFF' }}>

      {/* 1. HERO: full-bleed artwork with a pill CTA */}
      <section className="hero-section-full">
        <Link href="/shop" className="hero-play-link" aria-label="Shop all lighters">
        <picture className="hero-picture">
          <source media="(max-width: 749px)" type="image/webp" srcSet="/images/hero-vending-mobile.webp" width={1080} height={1350} />
          <source media="(max-width: 749px)" srcSet="/images/hero-vending-mobile.jpg" width={1080} height={1350} />
          <source type="image/webp" srcSet="/images/hero-vending-desktop.webp" width={2400} height={1000} />
          <img
            src="/images/hero-vending-desktop.jpg"
            alt="Orange Chikchik vending machine stocked with designer lighters: Lucifer, Tiger, 407 Lorry, Anti Nazar, Husn Ki Teeli, Mexican Wrestler, King Deluxe, Kolhapuri and Quality Eyes"
            width={2400}
            height={1000}
            fetchPriority="high"
          />
        </picture>
        </Link>

        {/* Kept for search engines and screen readers; the hero shows artwork only */}
        <h1 className="sr-only">Chikchik Designer Lighters</h1>
      </section>

      {/* 3. FEATURED TEXT + COLLECTION RAIL: fresh releases */}
      <BlisterWall title="Fresh Releases" products={freshReleases} />

      {/* Claw machine: play to pick a lighter */}
      <ClawMachine />

      {/* 4. CATEGORY BANNER + RAIL, once per category */}
      {CATEGORY_BANNERS.map((cat) => {
        const items = byStock.filter((p) => p.category === cat.id);
        return (
          <React.Fragment key={cat.id}>
            <CategoryBanner href={`/shop?category=${cat.id}`} eyebrow={cat.eyebrow} title={cat.title} images={cat.images} />
            {items.length > 0 && <ProductRail products={items} />}
          </React.Fragment>
        );
      })}

      {/* 5. FEATURED TEXT: brand one-liner */}
      <section className="home-statement">
        <div className="container">
          <h2>The kitsch. The classic. The not boring. That’s who we are.</h2>
          <Link href="/pages/about-us">And more &gt;&gt;&gt;</Link>
        </div>
      </section>

      {/* 6. IMAGE WITH TEXT: label collage beside the brand statement */}
      <section className="story-section">
        <div className="container story-layout">
          <div className="story-collage" aria-hidden="true">
            <img className="story-card story-card--back" src="/images/labels/king.jpg" alt="" width={451} height={640} loading="lazy" />
            <img className="story-card story-card--front" src="/images/labels/husn-ki-teeli.jpg" alt="" width={736} height={1308} loading="lazy" />
            <span className="story-stamp">Est. 1995<br />in spirit</span>
          </div>

          <div className="story-copy">
            <p className="story-eyebrow">Made to be kept</p>
            <h2 className="story-title">Built like the 90s.</h2>
            <p className="story-body">
              Solid metal, honest mechanics and finishes you&rsquo;ll want to show off. Like a favourite mixtape, every design is meant to be kept, passed around and talked about.
            </p>
            <ul className="story-chips">
              <li>Solid metal body</li>
              <li>Flip-top click</li>
              <li>Gift-boxed</li>
            </ul>
            <Link href="/shop" className="story-cta">
              Press play on the range <ArrowRight size={16} />
            </Link>
          </div>
        </div>
      </section>

      {/* 7. SCROLLING CONTENT: promise marquee */}
      <div className="home-marquee" aria-label={MARQUEE_ITEMS.join(', ')}>
        <div className="home-marquee-track" aria-hidden="true">
          {[0, 1, 2, 3].map((n) =>
            MARQUEE_ITEMS.map((item) => (
              <span key={`${n}-${item}`}>
                {item}
                <i>✦</i>
              </span>
            ))
          )}
        </div>
      </div>

      {/* 8. FEATURED TEXT x2: brand paragraphs on a dark band */}
      <section className="home-manifesto">
        <div className="container">
          <p>
            We take fire seriously and everything else lightly. Our lighters are loud and nostalgic, kitsch and collectible, each one wearing a label from the kirana-shop matchboxes we grew up with. Flick it. Gift it. Show it off. Keep it forever.
          </p>
        </div>
        <div className="container">
          <p>
            Chikchik is a design house that turns India&rsquo;s vintage matchbox art into solid metal lighters. We believe the small things you carry every day should say something about you, so every piece pairs a proper mechanism with artwork worth talking about.
          </p>
        </div>
      </section>

      {/* 9. COLLAPSIBLE ROWS: FAQ */}
      <section className="home-faq">
        <div className="container">
          <h2>All your questions. Here.</h2>
          <div className="home-faq-list">
            {productFaqs.map((f) => (
              <details key={f.q} className="faq-item">
                <summary>{f.q}</summary>
                <div className="policy-body" style={{ paddingBottom: '1rem' }}>
                  <p>{f.a}</p>
                </div>
              </details>
            ))}
            <Link href="/pages/faq" className="home-faq-more">See all FAQs &gt;&gt;&gt;</Link>
          </div>
        </div>
      </section>

      {/* 10. SEO BLOCK: read more + shop links */}
      <SeoBlock />

    </div>
  );
}

function ProductRail({ title, products }: { title?: string; products: Product[] }) {
  return (
    <section className="home-rail">
      <div className="container">
        {title && (
          <div className="home-rail-head">
            <h2 className="home-rail-title">{title}</h2>
          </div>
        )}
        <div className="home-grid">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </div>
    </section>
  );
}

function CategoryBanner({ href, eyebrow, title, images }: { href: string; eyebrow: string; title: string; images: string[] }) {
  return (
    <section className="cat-banner">
      <Link href={href} className="cat-banner-frame" aria-label={`Shop ${title}`}>
        <span className="cat-banner-images">
          {images.map((src) => (
            <img key={src} src={src} alt="" loading="lazy" />
          ))}
        </span>
        <span className="cat-banner-title">
          <small>{eyebrow}</small>
          {title}
        </span>
        <span className="home-pill">Shop now</span>
      </Link>
    </section>
  );
}

function SeoBlock() {
  const [expanded, setExpanded] = useState(false);
  return (
    <section className="home-seo">
      <div className="container">
        <div className="home-seo-box">
          <div className="home-seo-about">
            <h2>Matchbox Art Lighters &amp; Gifts — Chikchik</h2>
            {expanded && (
              <p>
                Chikchik makes solid metal jet-flame and flip-top lighters printed with vintage Indian matchbox label art, from Husn ki Teeli to King Delux and Tiger. Every lighter ships gift-boxed across India, with free shipping above ₹{LEGAL.freeShippingThreshold}.
              </p>
            )}
            <button type="button" onClick={() => setExpanded((v) => !v)}>
              {expanded ? 'Read less' : 'Read more...'}
            </button>
          </div>
          <div className="home-seo-links">
            <p className="home-seo-label">Shop by category</p>
            <ul>
              {SHOP_LINKS.map((l) => (
                <li key={l.label}>
                  <Link href={l.href}>{l.label}</Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
