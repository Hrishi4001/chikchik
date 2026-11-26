'use client';

import React from 'react';
import Link from 'next/link';
import { Star } from 'lucide-react';
import FlameIcon from '@/components/ui/FlameIcon';
import { Product } from '@/lib/types';
import { useStore } from '@/context/StoreContext';
import { averageRating, useReviews } from '@/lib/reviews';

interface ProductCardProps {
  product: Product;
  priority?: boolean;
}

/** Editorial product tile: tall image, "Add to bag" bar on phones, bag icon beside the title on desktop. */
export default function ProductCard({ product }: ProductCardProps) {
  const { formatPrice, addToCart, setQuickViewProduct, cart } = useStore();
  const inBag = cart.filter((item) => item.product.id === product.id).reduce((n, item) => n + item.quantity, 0);

  const { reviews: storeReviews } = useReviews();
  const cardReviews = [...storeReviews.filter((r) => r.productId === product.id), ...product.reviews];
  const rating = averageRating(cardReviews);

  const secondaryImage = product.images[1] || product.images[0];
  const isSoldOut = !product.inStock || product.stockCount <= 0;
  const hasCompare = !!product.compareAtPrice && product.compareAtPrice > product.price;
  const discountPct = hasCompare ? Math.round(((product.compareAtPrice! - product.price) / product.compareAtPrice!) * 100) : 0;
  const singleSize = product.sizes.length === 1;
  const addLabel = singleSize ? `Add ${product.title} to bag` : `Choose a size for ${product.title}`;

  // Adds directly when there is only one size, otherwise opens quick view to pick one
  const handleAdd = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (singleSize) addToCart(product, product.sizes[0]);
    else setQuickViewProduct(product);
  };

  return (
    <div className="product-card">
      <div
        className={`product-card-media${product.transparentImages ? ' is-transparent' : ''}`}
      >
        <Link href={`/product/${product.slug}`} className="product-card-link" title={`Go to ${product.title}`}>
          <img src={product.images[0]} alt={`${product.title}, designer lighter`} className="primary-img" />
          <img src={secondaryImage} alt={`${product.title}, designer lighter, alternate view`} className="hover-img" />
          {isSoldOut && <span className="product-card-badge is-soldout">Sold out</span>}
          {!isSoldOut && discountPct >= 10 && <span className="product-card-badge">{discountPct}% off</span>}
        </Link>
        {!isSoldOut && (
          <button type="button" className="product-card-add" onClick={handleAdd} aria-label={addLabel} title={singleSize ? 'Add to bag' : 'Choose size'}>
            <FlameIcon count={inBag} size={17} />
          </button>
        )}
      </div>


      <div className="product-card-info">
        <div className="product-card-row">
          <Link href={`/product/${product.slug}`} className="product-card-title-link">
            <h3 className="product-card-title">{product.title}</h3>
          </Link>
          <div className="product-card-price">
            <span>{formatPrice(product.price)}</span>
            {hasCompare && <s>{formatPrice(product.compareAtPrice!)}</s>}
          </div>
        </div>

        {cardReviews.length > 0 && (
          <span className="product-card-rating">
            <Star size={13} fill="#F2311B" color="#F2311B" />
            {rating.toFixed(1)} <span>({cardReviews.length})</span>
          </span>
        )}
      </div>
    </div>
  );
}
