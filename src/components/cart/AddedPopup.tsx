'use client';

import React, { useEffect } from 'react';
import { useStore } from '@/context/StoreContext';
import FlameIcon from '@/components/ui/FlameIcon';

/** Pops in after "Add to cart" (instead of opening the bag), then fades away on its own. */
export default function AddedPopup() {
  const { lastAdded, clearLastAdded, setIsCartOpen, cart } = useStore();

  useEffect(() => {
    if (!lastAdded) return;
    const t = window.setTimeout(clearLastAdded, 2600);
    return () => window.clearTimeout(t);
  }, [lastAdded, clearLastAdded]);

  if (!lastAdded) return null;
  const { product, key } = lastAdded;
  const count = cart.reduce((n, item) => n + item.quantity, 0);

  return (
    <div key={key} className="added-popup" role="status" aria-live="polite">
      <span className="added-popup-burst" aria-hidden="true">
        <FlameIcon count={2} size={22} />
      </span>
      <img src={product.images[0]} alt="" className="added-popup-thumb" />
      <span className="added-popup-text">
        <strong>{product.title}</strong>
        <span>Added to your bag · {count} {count === 1 ? 'item' : 'items'}</span>
      </span>
      <button
        type="button"
        className="added-popup-view"
        onClick={() => {
          clearLastAdded();
          setIsCartOpen(true);
        }}
      >
        View bag
      </button>
    </div>
  );
}
