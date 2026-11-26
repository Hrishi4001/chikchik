'use client';

import React from 'react';
import Link from 'next/link';
import FlameIcon from '@/components/ui/FlameIcon';
import { useStore } from '@/context/StoreContext';
import { cutoutFor } from '@/lib/cutouts';
import type { Product } from '@/lib/types';

/** Shop-wall display: every lighter sealed in its own blister pack, hanging on a peg above a shelf. */
export default function BlisterWall({ title, products }: { title: string; products: Product[] }) {
  return (
    <section className="blister-section" aria-labelledby="blister-title">
      <div className="container">
        <h2 id="blister-title" className="blister-title">{title}</h2>
      </div>
      <div className="blister-wall">
        <div className="blister-grid">
          {products.map((p, i) => (
            <BlisterPack key={p.id} product={p} featured={i === 0} rot={[-1.2, 0.8, -0.4, 1.3, 0.3, -0.9, 1, -1.4][i % 8]} />
          ))}
        </div>
      </div>
    </section>
  );
}

function BlisterPack({ product, featured, rot }: { product: Product; featured: boolean; rot: number }) {
  const { formatPrice, addToCart, setQuickViewProduct, cart } = useStore();
  const inBag = cart.filter((item) => item.product.id === product.id).reduce((n, item) => n + item.quantity, 0);
  const isSoldOut = !product.inStock || product.stockCount <= 0;
  const singleSize = product.sizes.length === 1;

  const handleAdd = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (singleSize) addToCart(product, product.sizes[0]);
    else setQuickViewProduct(product);
  };

  return (
    <div className="blister-cell">
      <span className="blister-peg" aria-hidden="true" />
      <div className="blister-hang" style={{ '--rot': `${rot}deg` } as React.CSSProperties}>
      <Link href={`/product/${product.slug}`} className={`blister-pack${featured ? ' is-featured' : ''}${isSoldOut ? ' is-soldout' : ''}`}>
        <span className="blister-hole" aria-hidden="true" />
        <span className="blister-brand" aria-hidden="true">
          chikchik <span>designer lighters</span>
        </span>

        <span className="blister-edge" aria-hidden="true" />
        <span className="blister-bubble">
          <span className="blister-step" aria-hidden="true" />
          <img src={cutoutFor(product)} alt={`${product.title} lighter`} className="blister-lighter" loading="lazy" />
          <span className="blister-gloss" aria-hidden="true" />
        </span>

        <span className="blister-label">
          <span className="blister-name">{product.title}</span>
          <span className="blister-price">{isSoldOut ? 'Sold out' : formatPrice(product.price)}</span>
        </span>
      </Link>

      {!isSoldOut && (
        <button
          type="button"
          className="blister-add"
          onClick={handleAdd}
          aria-label={singleSize ? `Add ${product.title} to bag` : `Choose a size for ${product.title}`}
          title="Add to bag"
        >
          <FlameIcon count={inBag} size={16} />
        </button>
      )}
      </div>
      <span className="blister-shelf" aria-hidden="true" />
    </div>
  );
}
