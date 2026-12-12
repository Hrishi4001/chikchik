'use client';

import { useState, useMemo, Suspense } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Grid3X3, Grid2X2, ChevronRight } from 'lucide-react';
import { useStore } from '@/context/StoreContext';
import ProductCard from '@/components/product/ProductCard';
import { ALL_COLLECTION } from '@/lib/collections';

type SortKey = 'featured' | 'price-low' | 'price-high' | 'newest';

const PAGE_SIZE = 24;

function ShopContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  const { products } = useStore();

  // Sort lives in the URL so it survives back/forward, refresh and sharing
  const sortBy = (searchParams.get('sort') || 'featured') as SortKey;

  const setParam = (key: string, value: string, fallback: string) => {
    const next = new URLSearchParams(searchParams.toString());
    if (value === fallback) next.delete(key);
    else next.set(key, value);
    const qs = next.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };
  const setSortBy = (v: SortKey) => setParam('sort', v, 'featured');

  const [columns, setColumns] = useState<3 | 4>(4);
  // Paging restarts whenever sort changes
  const filterKey = searchParams.toString();
  const [paging, setPaging] = useState({ key: filterKey, count: PAGE_SIZE });
  const visibleCount = paging.key === filterKey ? paging.count : PAGE_SIZE;

  // Sort Logic
  const filteredProducts = useMemo(() => {
    return [...products].sort((a, b) => {
      // Sold-out pieces always sink below available ones
      const stock = Number(b.inStock && b.stockCount > 0) - Number(a.inStock && a.stockCount > 0);
      if (stock) return stock;
      if (sortBy === 'price-low') return a.price - b.price;
      if (sortBy === 'price-high') return b.price - a.price;
      if (sortBy === 'newest') return (b.isNewArrival ? 1 : 0) - (a.isNewArrival ? 1 : 0);
      return (b.isBestseller ? 1 : 0) - (a.isBestseller ? 1 : 0) || (b.isNewArrival ? 1 : 0) - (a.isNewArrival ? 1 : 0);
    });
  }, [products, sortBy]);

  return (
    <div className="container page-container">
      {/* Breadcrumb Navigation */}
      <nav aria-label="Breadcrumb" className="page-breadcrumb">
        <Link href="/">Home</Link>
        <ChevronRight size={12} />
        <span aria-current="page">All Lighters</span>
      </nav>

      {/* Shop heading and intro: the page's H1 and copy for search */}
      <header className="shop-intro">
        <h1 className="page-title">{ALL_COLLECTION.heading}</h1>
        <p className="page-subtitle">{ALL_COLLECTION.intro}</p>
      </header>

      {/* Filter & Toolbar Header */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '1rem',
          padding: '0.9rem 0',
          borderTop: '1px solid var(--border-subtle)',
          borderBottom: '1px solid var(--border-subtle)',
          marginBottom: '2.25rem'
        }}
      >
        <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
          <strong style={{ color: 'var(--text-primary)' }}>{filteredProducts.length}</strong>{' '}
          {filteredProducts.length === 1 ? 'product' : 'products'}
        </span>

        {/* Right Tools: Sort & Grid Toggles */}
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.75rem 1rem' }} className="shop-tools">
          {/* Sort Dropdown */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <label htmlFor="shop-sort" style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>Sort:</label>
            <select
              id="shop-sort"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortKey)}
              className="ui-select"
              style={{ width: 'auto', minHeight: '38px', padding: '0.35rem 0.75rem', fontSize: '0.84rem' }}
            >
              <option value="featured">Featured</option>
              <option value="newest">New Arrivals</option>
              <option value="price-low">Price: Low to High</option>
              <option value="price-high">Price: High to Low</option>
            </select>
          </div>

          {/* Column Toggle (Desktop) */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }} className="grid-toggles">
            <button
              type="button"
              onClick={() => setColumns(3)}
              aria-label="3-column view"
              aria-pressed={columns === 3}
              style={{
                width: '36px',
                height: '36px',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                borderRadius: 'var(--radius-sm)',
                color: columns === 3 ? 'var(--text-primary)' : 'var(--text-muted)',
                backgroundColor: columns === 3 ? 'var(--bg-subtle)' : 'transparent'
              }}
            >
              <Grid2X2 size={18} />
            </button>
            <button
              type="button"
              onClick={() => setColumns(4)}
              aria-label="4-column view"
              aria-pressed={columns === 4}
              style={{
                width: '36px',
                height: '36px',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                borderRadius: 'var(--radius-sm)',
                color: columns === 4 ? 'var(--text-primary)' : 'var(--text-muted)',
                backgroundColor: columns === 4 ? 'var(--bg-subtle)' : 'transparent'
              }}
            >
              <Grid3X3 size={18} />
            </button>
          </div>
        </div>
      </div>

      {/* Product Cards Grid */}
      <section aria-label="Products">
        {filteredProducts.length === 0 ? (
          <div className="ui-empty-state">
            <h2 style={{ fontSize: '1.5rem' }}>Table khaali hai right now</h2>
            <p className="page-subtitle">Fresh pieces are on their way—check back soon.</p>
          </div>
        ) : (
          <div className={columns === 3 ? 'product-grid product-grid--3' : 'product-grid'}>
            {filteredProducts.slice(0, visibleCount).map((prod) => (
              <ProductCard key={prod.id} product={prod} />
            ))}
          </div>
        )}
        {filteredProducts.length > visibleCount && (
          <div style={{ textAlign: 'center', marginTop: '2.5rem' }}>
            <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginBottom: '1rem' }}>
              Showing {visibleCount} of {filteredProducts.length}
            </p>
            <button
              type="button"
              className="btn-secondary"
              onClick={() => setPaging({ key: filterKey, count: visibleCount + PAGE_SIZE })}
            >
              Load more
            </button>
          </div>
        )}
      </section>

      <style jsx>{`
        @media (max-width: 1024px) {
          .grid-toggles {
            display: none !important;
          }
        }
      `}</style>
    </div>
  );
}

export default function ShopClient() {
  return (
    <Suspense fallback={<div className="container" style={{ padding: '4rem 0', textAlign: 'center' }}>Loading…</div>}>
      <ShopContent />
    </Suspense>
  );
}
