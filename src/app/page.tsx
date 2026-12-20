'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { useStore } from '@/context/StoreContext';
import ProductCard from '@/components/product/ProductCard';
import HeroBanner from '@/components/home/HeroBanner';
import ClawMachine from '@/components/home/ClawMachine';
import RoadKingHonk from '@/components/home/RoadKingHonk';
import CustomDesignSection from '@/components/home/CustomDesignSection';
import type { Product } from '@/lib/types';
import { FAQ_GROUPS } from '@/lib/faq';
import { usePreorderCounts } from '@/lib/usePreorderCounts';

const MARQUEE_ITEMS = ['Solid metal—feel the weight', 'Boxed & ready to gift', 'Free delivery on every order · Take 3+: 10% off', 'Safe & easy checkout'];

export default function HomePage() {
  const { products } = useStore();
  const preorderCounts = usePreorderCounts();

  // Lead every rail with pieces that can actually be bought
  const available = (p: Product) => p.inStock && p.stockCount > 0;
  const byStock = [...products].sort((a, b) => Number(available(b)) - Number(available(a)));
  const totalClaimed = preorderCounts?.totalUnits ?? 0;
  const totalOrders = preorderCounts?.totalOrders ?? 0;
  const railSubtitle = totalClaimed > 0
    ? `Pre-order only · Limited stock · Dispatches next week · ${totalClaimed} spots claimed (${totalOrders} ${totalOrders === 1 ? 'order' : 'orders'})`
    : 'Pre-order only · Limited stock · Dispatches next week';

  const productFaqs = FAQ_GROUPS.find((g) => g.heading === 'Products & Gifting')?.items.slice(0, 3) ?? [];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 0, backgroundColor: '#FFFFFF' }}>

      {/* 1. HERO: Vintage Indian matchbox label interactive showcase */}
      <HeroBanner />

      {/* 3. ALL PRODUCTS: Drop 01 collectible grid */}
      <ProductRail title="Drop 01 — Pocket Art Collectibles" subtitle={railSubtitle} memeSrc="/images/memes/fresh-maal-leo.jpg" products={byStock} />

      {/* Claw machine: play to pick a lighter */}
      <ClawMachine />

      {/* 5. FEATURED TEXT: brand one-liner */}
      <section className="home-statement">
        <div className="container">
          <h2>Loud, classic, bilkul boring nahi—that’s what I keep on my table.</h2>
          <Link href="/pages/about-us">Hear my story &gt;&gt;&gt;</Link>
        </div>
      </section>

      {/* 6. SPOTLIGHT BANNER: Mexican Wrestler feature */}
      <section className="home-spotlight" aria-labelledby="spotlight-title">
        <img
          src="/images/spotlight-mexican-wrestler.jpg"
          alt="Mexican Wrestler flip-top lighters in a wrestling ring with lit flame"
          className="home-spotlight-img"
          width={1024}
          height={576}
          loading="lazy"
        />
        <div className="home-spotlight-scrim" aria-hidden="true" />
        <div className="container home-spotlight-content">
          <h2 id="spotlight-title" className="home-spotlight-title">
            Aaja ring mein—meet the Mexican Wrestler.
          </h2>
          <Link href="/product/mexican-wrestler-flip-top-lighter" className="home-spotlight-cta">
            Check Out Mexican Wrestler <ArrowRight size={17} />
          </Link>
        </div>
      </section>

      {/* 6b. ROAD KING INTERACTIVE HONK FEATURE */}
      <RoadKingHonk />

      {/* 7. SCROLLING CONTENT: promise marquee */}
      <div className="home-marquee" aria-label={MARQUEE_ITEMS.join(', ')}>
        <div className="home-marquee-track" aria-hidden="true">
          {[0, 1, 2, 3].map((n) =>
            MARQUEE_ITEMS.map((item) => (
              <span key={`${n}-${item}`}>
                {item}
                <i>&bull;</i>
              </span>
            ))
          )}
        </div>
      </div>

      {/* 8. FEATURED TEXT x2: brand paragraphs on a dark band */}
      <section className="home-manifesto">
        <div className="container">
          <p>
            Listen, I take fire seriously and everything else lightly. Every piece on my table is loud, nostalgic, and built to stay with you—wearing the same kirana-shop matchbox labels you and I grew up with. Flick it. Gift it. Show it off at the table. Keep it forever.
          </p>
        </div>
        <div className="container">
          <p>
            Every piece here starts with old Indian street art—matchboxes, highway trucks, filmy posters—printed onto heavy metal that actually feels good in your palm. Pull it out once and watch everyone at the table ask, &ldquo;Bhai, where did you get this?&rdquo;
          </p>
        </div>
      </section>

      {/* 9. COLLAPSIBLE ROWS: FAQ */}
      <section className="home-faq">
        <div className="container">
          <h2 className="title-with-meme title-with-meme--right">
            <img src="/images/memes/koi-doubt.jpg" alt="" aria-hidden="true" className="title-meme" />
            <span>Koi doubt hai? Ask me right here.</span>
          </h2>
          <div className="home-faq-list">
            {productFaqs.map((f) => (
              <details key={f.q} className="faq-item">
                <summary>{f.q}</summary>
                <div className="policy-body" style={{ paddingBottom: '1rem' }}>
                  <p>{f.a}</p>
                </div>
              </details>
            ))}
            <Link href="/pages/faq" className="home-faq-more">Read all questions &gt;&gt;&gt;</Link>
          </div>
        </div>
      </section>

      {/* 9.5 CUSTOM DESIGN IDEAS: upload reference image + phone & email */}
      <CustomDesignSection />

      {/* 10. SEO BLOCK: read more + shop links */}
      <SeoBlock />

    </div>
  );
}

function ProductRail({ title, subtitle, memeSrc, products }: { title?: string; subtitle?: string; memeSrc?: string; products: Product[] }) {
  return (
    <section className="home-rail">
      <div className="container">
        {title && (
          <div className="home-rail-head" style={{ flexDirection: 'column', alignItems: 'flex-start', gap: '0.25rem' }}>
            <h2 className={`home-rail-title${memeSrc ? ' title-with-meme' : ''}`}>
              <span>{title}</span>
              {memeSrc && <img src={memeSrc} alt="" aria-hidden="true" className="title-meme" />}
            </h2>
            {subtitle && <p className="home-rail-sub">{subtitle}</p>}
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

function SeoBlock() {
  const [expanded, setExpanded] = useState(false);
  return (
    <section className="home-seo">
      <div className="container">
        <div className="home-seo-box">
          <div className="home-seo-about">
            <h2>Drop 01 — Collectible Matchbox Art Lighters &amp; Gifts — Chikchik</h2>
            {expanded && (
              <p>
                Every piece in Drop 01 (01/07 through 07/07) is a limited-batch solid metal windproof flip-top flint lighter wrapped in bold retro artwork—from King Deluxe and Road King to Mexican Wrestler, Lucifer, Shehenshah, Jager Bomb, and The Great White Lighter. Each collectible comes boxed to display or gift and ships free across India. Collect 3 or more and take 10% off.
              </p>
            )}
            <button type="button" onClick={() => setExpanded((v) => !v)}>
              {expanded ? 'Show less' : 'Read the full pitch...'}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
