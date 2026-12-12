'use client';

import React from 'react';
import Link from 'next/link';
import { Heart, Star } from 'lucide-react';
import FlameIcon from '@/components/ui/FlameIcon';
import { Product } from '@/lib/types';
import { useStore } from '@/context/StoreContext';
import { averageRating, useReviews } from '@/lib/reviews';

interface ProductCardProps {
  product: Product;
  priority?: boolean;
}

/** Collector-edition product card: full-bleed 4:5 photo, wishlist toggle, series tag, and quick-add CTA. */
export default function ProductCard({ product, priority = false }: ProductCardProps) {
  const { formatPrice, addToCart, setQuickViewProduct, cart, toggleWishlist, isInWishlist } = useStore();
  const inBag = cart.filter((item) => item.product.id === product.id).reduce((n, item) => n + item.quantity, 0);
  const wished = isInWishlist(product.id);

  const { reviews: storeReviews } = useReviews();
  const cardReviews = [...storeReviews.filter((r) => r.productId === product.id), ...product.reviews];
  const rating = averageRating(cardReviews);

  const secondaryImage = product.images[1] || product.images[0];
  const isSoldOut = !product.inStock || product.stockCount <= 0;
  const hasCompare = !!product.compareAtPrice && product.compareAtPrice > product.price;
  const discountPct = hasCompare
    ? Math.round(((product.compareAtPrice! - product.price) / product.compareAtPrice!) * 100)
    : 0;
  const singleSize = product.sizes.length === 1;
  const addLabel = singleSize ? `Add ${product.title} to bag` : `Choose a size for ${product.title}`;

  const handleAdd = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (singleSize) addToCart(product, product.sizes[0]);
    else setQuickViewProduct(product);
  };

  const handleWish = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    toggleWishlist(product.id);
  };

  const badge = isSoldOut
    ? { label: 'Sold out', tone: 'is-soldout' }
    : discountPct >= 10
      ? { label: `${discountPct}% off`, tone: 'is-sale' }
      : product.isBestseller
        ? { label: 'Bestseller', tone: 'is-best' }
        : product.isNewArrival
          ? { label: 'New', tone: 'is-new' }
          : null;

  return (
    <article
      className={`product-card${isSoldOut ? ' is-soldout' : ''}`}
      style={{ '--card-accent': product.colorHex || '#EA5B29' } as React.CSSProperties}
    >
      <div className="product-card-media">
        <Link href={`/product/${product.slug}`} className="product-card-link" title={`Go to ${product.title}`}>
          <img
            src={product.images[0]}
            alt={`${product.title}, designer lighter`}
            className="primary-img"
            loading={priority ? 'eager' : 'lazy'}
          />
          {secondaryImage !== product.images[0] && (
            <img
              src={secondaryImage}
              alt={`${product.title}, designer lighter, alternate view`}
              className="hover-img"
              loading="lazy"
            />
          )}
        </Link>

        {badge && <span className={`product-card-badge ${badge.tone}`}>{badge.label}</span>}

        <button
          type="button"
          className={`product-card-wish${wished ? ' is-active' : ''}`}
          onClick={handleWish}
          aria-label={wished ? `Remove ${product.title} from wishlist` : `Save ${product.title} to wishlist`}
          aria-pressed={wished}
        >
          <Heart
            size={16}
            strokeWidth={2.2}
            fill={wished ? '#F2311B' : 'none'}
            color={wished ? '#F2311B' : '#111111'}
          />
        </button>
      </div>

      <div className="product-card-info">
        {cardReviews.length > 0 && (
          <div className="product-card-meta">
            <span className="product-card-rating" aria-label={`Rated ${rating.toFixed(1)} out of 5`}>
              <Star size={12} fill="#EA5B29" color="#EA5B29" />
              {rating.toFixed(1)}
            </span>
          </div>
        )}

        <Link href={`/product/${product.slug}`} className="product-card-title-link">
          <h3 className="product-card-title">{product.title}</h3>
        </Link>

        <div className="product-card-footer">
          <div className="product-card-price">
            <span>{formatPrice(product.price)}</span>
            {hasCompare && <s>{formatPrice(product.compareAtPrice!)}</s>}
          </div>

          {!isSoldOut ? (
            <button
              type="button"
              className={`product-card-add${inBag > 0 ? ' is-in-bag' : ''}`}
              onClick={handleAdd}
              aria-label={addLabel}
              title={singleSize ? 'Add to bag' : 'Choose size'}
            >
              <FlameIcon count={inBag} size={15} strokeWidth={2.1} color={inBag > 0 ? '#FFFFFF' : '#111111'} />
              <span>{inBag > 0 ? `In bag (${inBag})` : 'Add'}</span>
            </button>
          ) : (
            <span className="product-card-soldout-pill">Sold out</span>
          )}
        </div>
      </div>
    </article>
  );
}
