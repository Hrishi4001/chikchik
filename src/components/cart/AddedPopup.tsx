'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useStore } from '@/context/StoreContext';
import FlameIcon from '@/components/ui/FlameIcon';
import { triggerCrackerBurst } from '@/components/ui/CrackerBurst';

/** Pops in after "Add to cart" (instead of opening the bag), with Open bag and Buy Now actions. */
export default function AddedPopup() {
  const router = useRouter();
  const { lastAdded, clearLastAdded, setIsCartOpen, cart } = useStore();

  useEffect(() => {
    if (!lastAdded) return;
    const t = window.setTimeout(clearLastAdded, 3500);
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
        <span>Packed in your bag · {count} {count === 1 ? 'piece' : 'pieces'}</span>
      </span>
      <div className="added-popup-actions">
        <button
          type="button"
          className="added-popup-view"
          onClick={() => {
            clearLastAdded();
            setIsCartOpen(true);
          }}
        >
          View Cart
        </button>
        <button
          type="button"
          className="added-popup-buy"
          onClick={(e) => {
            triggerCrackerBurst({ x: e.clientX, y: e.clientY });
            clearLastAdded();
            router.push('/checkout');
          }}
        >
          Buy Now
        </button>
      </div>
    </div>
  );
}
