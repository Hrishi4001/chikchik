'use client';

import Link from 'next/link';
import { ChevronRight, Heart } from 'lucide-react';
import { useStore } from '@/context/StoreContext';
import ProductCard from '@/components/product/ProductCard';

export default function WishlistPage() {
  const { wishlist, products } = useStore();
  const wishlistProducts = products.filter((p) => wishlist.includes(p.id));

  return (
    <div className="container page-container">
      <nav aria-label="Breadcrumb" className="page-breadcrumb">
        <Link href="/">Home</Link>
        <ChevronRight size={12} />
        <span aria-current="page">Wishlist</span>
      </nav>

      <header style={{ marginBottom: '2rem' }}>
        <h1 className="page-title">Wishlist</h1>
        {wishlistProducts.length > 0 && (
          <p className="page-subtitle">
            {wishlistProducts.length} saved {wishlistProducts.length === 1 ? 'lighter' : 'lighters'}
          </p>
        )}
      </header>

      {wishlistProducts.length === 0 ? (
        <div className="ui-empty-state">
          <Heart size={36} color="var(--text-muted)" />
          <h2 style={{ fontSize: '1.5rem' }}>Your wishlist is a blank slam book</h2>
          <p className="page-subtitle" style={{ marginBottom: '0.75rem' }}>
            Add your favourites here, like writing names in a friendship band.
          </p>
          <Link href="/shop" className="btn-primary">
            Explore Collections
          </Link>
        </div>
      ) : (
        <div className="product-grid">
          {wishlistProducts.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      )}
    </div>
  );
}
