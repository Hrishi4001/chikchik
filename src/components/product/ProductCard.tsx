'use client';

import React from 'react';
import Link from 'next/link';
import { Heart, Plus, Droplet } from 'lucide-react';
import FlameIcon from '@/components/ui/FlameIcon';
import { Product } from '@/lib/types';
import { useStore } from '@/context/StoreContext';
import { usePreorderCounts } from '@/lib/usePreorderCounts';

interface ProductCardProps {
  product: Product;
  priority?: boolean;
}

/** Minimal product card: clean 4:5 photo, discreet wishlist toggle, title, price, and compact quick-add. */
export default function ProductCard({ product, priority = false }: ProductCardProps) {
  const { formatPrice, addToCart, setQuickViewProduct, cart, toggleWishlist, isInWishlist } = useStore();
  const preorderCounts = usePreorderCounts();
  const productCount = preorderCounts?.byProduct[product.id];
  const editionSize = product.editionSize ?? 500;
  const claimedUnits = productCount?.units ?? 0;
  const claimedPct = Math.min(100, Math.round((claimedUnits / editionSize) * 100));
  const isPreorder = !!product.isPreorder;
  const inBag = cart.filter((item) => item.product.id === product.id).reduce((n, item) => n + item.quantity, 0);
  const wished = isInWishlist(product.id);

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
    : isPreorder
      ? { label: 'Pre-order', tone: 'is-new' }
      : discountPct >= 10
        ? { label: `${discountPct}% off`, tone: 'is-sale' }
        : product.isNewArrival
          ? { label: 'New', tone: 'is-new' }
          : null;

  return (
    <article className={`product-card${isSoldOut ? ' is-soldout' : ''}`}>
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
            size={15}
            strokeWidth={1.9}
            fill={wished ? '#F2311B' : 'none'}
            color={wished ? '#F2311B' : '#111111'}
          />
        </button>
      </div>

      <div className="product-card-info">
        {product.editionNumber && (
          <span className="product-card-edition">Drop 01 &middot; {product.editionNumber}</span>
        )}
        <Link href={`/product/${product.slug}`} className="product-card-title-link">
          <h3 className="product-card-title">{product.title}</h3>
        </Link>
        {product.tagline && (
          <p className="product-card-tagline">{product.tagline}</p>
        )}

        <p className="product-card-included">
          <Droplet size={12} strokeWidth={2.2} aria-hidden="true" />
          <span>5 ml liquid bottle in package</span>
        </p>

        {isPreorder && (
          <div className="product-card-preorder" aria-label={`${claimedUnits} of ${editionSize} claimed`}>
            <div className="product-card-preorder-bar">
              <span style={{ width: `${claimedUnits > 0 ? Math.max(2, claimedPct) : 0}%` }} />
            </div>
            <span className="product-card-preorder-meta">
              {claimedUnits >= editionSize
                ? `Batch locked · ${claimedUnits}/${editionSize}`
                : claimedUnits > 0
                  ? `${claimedUnits}/${editionSize} locked · ${Math.max(0, editionSize - claimedUnits)} left`
                  : `Goal: ${editionSize} to unlock`}
            </span>
          </div>
        )}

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
              {inBag > 0 ? (
                <>
                  <FlameIcon count={inBag} size={13} strokeWidth={2} color="currentColor" />
                  <span>{inBag}</span>
                </>
              ) : (
                <Plus size={15} strokeWidth={2} />
              )}
            </button>
          ) : (
            <span className="product-card-soldout-pill">Sold out</span>
          )}
        </div>
      </div>
    </article>
  );
}
