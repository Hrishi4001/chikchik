'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Search, X, ArrowUpRight } from 'lucide-react';
import { useStore } from '@/context/StoreContext';
import { trackBehavior } from '@/lib/behavior';

export default function SearchModal() {
  const { isSearchOpen, setIsSearchOpen, products, formatPrice } = useStore();
  const [searchQuery, setSearchQuery] = useState('');
  const pathname = usePathname();
  const lastTrackedQuery = useRef('');

  const productsRef = useRef(products);
  useEffect(() => {
    productsRef.current = products;
  }, [products]);

  useEffect(() => {
    if (!isSearchOpen) return;
    const q = searchQuery.trim();
    if (q.length < 2 || q.length > 80 || q.toLowerCase() === lastTrackedQuery.current) return;
    const timer = window.setTimeout(() => {
      const lower = q.toLowerCase();
      if (lower === lastTrackedQuery.current) return;
      const hits = productsRef.current.filter(
        (p) =>
          p.title.toLowerCase().includes(lower) ||
          p.subtitle.toLowerCase().includes(lower) ||
          p.fabric.toLowerCase().includes(lower) ||
          p.craft.toLowerCase().includes(lower) ||
          p.color.toLowerCase().includes(lower)
      ).length;
      lastTrackedQuery.current = lower;
      trackBehavior('search', { label: q, value: hits, meta: { results: hits } });
    }, 1200);
    return () => window.clearTimeout(timer);
  }, [isSearchOpen, searchQuery]);

  if (!isSearchOpen) return null;

  const filteredProducts = searchQuery.trim() === ''
    ? []
    : products.filter((p) => {
        const query = searchQuery.toLowerCase();
        return (
          p.title.toLowerCase().includes(query) ||
          p.subtitle.toLowerCase().includes(query) ||
          p.fabric.toLowerCase().includes(query) ||
          p.craft.toLowerCase().includes(query) ||
          p.color.toLowerCase().includes(query)
        );
      });

  // On a product page, recommend pieces like the one being viewed; elsewhere, bestsellers and new arrivals
  const currentSlug = pathname.startsWith('/product/') ? decodeURIComponent(pathname.split('/')[2] || '') : '';
  const current = products.find((p) => p.slug === currentSlug);
  const available = products.filter((p) => p.inStock && p.stockCount > 0 && p.id !== current?.id);
  const score = (p: (typeof products)[number]) =>
    current
      ? (p.fabric === current.fabric ? 2 : 0) + (Math.abs(p.price - current.price) <= current.price * 0.3 ? 1 : 0)
      : (p.isBestseller ? 2 : 0) + (p.isNewArrival ? 1 : 0);
  const recommended = [...available].sort((a, b) => score(b) - score(a)).slice(0, 6);
  const recommendedTitle = current ? 'If you like this one, look at these' : 'My top picks for you';

  const renderProduct = (product: (typeof products)[number]) => (
    <Link
      key={product.id}
      href={`/product/${product.slug}`}
      onClick={() => setIsSearchOpen(false)}
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: '1.25rem',
        padding: '0.75rem',
        borderRadius: '6px',
        transition: 'background-color 0.2s ease'
      }}
      onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = 'var(--bg-subtle)')}
      onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
    >
      <div
        style={{
          width: '60px',
          height: '80px',
          borderRadius: '4px',
          overflow: 'hidden',
          flexShrink: 0,
          backgroundColor: 'var(--bg-subtle)'
        }}
      >
        <img
          src={product.images[0]}
          alt={product.title}
          loading="lazy"
          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
        />
      </div>

      <div style={{ flex: 1 }}>
        <h4
          style={{
            fontFamily: 'var(--font-serif)',
            fontSize: '1.05rem',
            fontWeight: 600,
            color: 'var(--text-primary)'
          }}
        >
          {product.title}
        </h4>
        <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
          {product.craft} • {product.sizes.join(' / ')}
        </p>
      </div>

      <div style={{ textAlign: 'right' }}>
        <span style={{ fontWeight: 600, fontSize: '0.95rem' }}>
          {formatPrice(product.price)}
        </span>
        <ArrowUpRight size={16} style={{ display: 'block', marginLeft: 'auto', color: 'var(--text-muted)', marginTop: '0.2rem' }} />
      </div>
    </Link>
  );

  const sectionLabel: React.CSSProperties = {
    fontSize: '0.75rem',
    letterSpacing: '0.1em',
    textTransform: 'uppercase',
    color: 'var(--text-muted)',
    marginBottom: '1rem'
  };

  const recommendations = recommended.length > 0 && (
    <div>
      <p style={sectionLabel}>{recommendedTitle}</p>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>{recommended.map(renderProduct)}</div>
    </div>
  );

  return (
    <div className="modal-backdrop" onClick={() => setIsSearchOpen(false)}>
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '100%',
          maxWidth: '720px',
          backgroundColor: 'var(--paper)',
          borderRadius: 'var(--radius-lg)',
          boxShadow: 'var(--shadow-modal)',
          maxHeight: '85vh',
          display: 'flex',
          flexDirection: 'column',
          margin: '1.5rem',
          overflow: 'hidden',
          animation: 'slideInUp 0.25s var(--ease-luxury) forwards'
        }}
      >
        {/* Search Input Bar */}
        <div
          style={{
            padding: '1.1rem 1.5rem',
            borderBottom: '1px solid var(--border-subtle)',
            display: 'flex',
            alignItems: 'center',
            gap: '1rem',
            backgroundColor: 'var(--bg-canvas)'
          }}
        >
          <Search size={22} color="var(--text-secondary)" />
          <input
            type="text"
            placeholder="Tell me what you’re looking for—Road King, flip-top, flint…"
            aria-label="Search products"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            autoFocus
            style={{
              flex: 1,
              border: 'none',
              backgroundColor: 'transparent',
              fontSize: '1.05rem',
              minWidth: 0,
              color: 'var(--text-primary)',
              outline: 'none',
              fontFamily: 'var(--font-sans)'
            }}
          />
          {searchQuery && (
            <button onClick={() => setSearchQuery('')} aria-label="Clear search" style={{ color: 'var(--text-muted)', padding: '0.5rem', margin: '-0.5rem' }}>
              <X size={18} />
            </button>
          )}
          <button
            onClick={() => setIsSearchOpen(false)}
            className="search-close-btn"
            aria-label="Close search"
            style={{
              padding: '0.4rem 0.8rem',
              fontSize: '0.78rem',
              letterSpacing: '0.05em',
              textTransform: 'uppercase',
              backgroundColor: 'var(--bg-subtle)',
              borderRadius: '4px'
            }}
          >
            <span className="search-close-label">Esc</span>
            <X size={20} className="search-close-icon" />
          </button>
        </div>

        {/* Content Area */}
        <div style={{ overflowY: 'auto', padding: '1.5rem' }}>
          {searchQuery.trim() === '' ? (
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              {recommendations}
            </div>
          ) : (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
                <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                  Found {filteredProducts.length} {filteredProducts.length === 1 ? 'product' : 'products'}
                </p>
              </div>

              {filteredProducts.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '2.5rem 1rem' }}>
                  <p style={{ fontFamily: 'var(--font-serif)', fontSize: '1.2rem', marginBottom: '0.5rem' }}>
                    Nothing on the table matches &quot;{searchQuery}&quot;
                  </p>
                  <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                    Try asking for &quot;road king&quot;, &quot;wrestler&quot;, or &quot;flip-top&quot;
                  </p>
                  <div style={{ textAlign: 'left', marginTop: '1.75rem' }}>{recommendations}</div>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                  {filteredProducts.map(renderProduct)}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
