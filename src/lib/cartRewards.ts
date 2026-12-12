export interface CartMilestone {
  minQuantity: number; // total items in cart
  label: string;
  perk: string; // only what this milestone adds over the previous one
  discountPct: number; // e.g. 0.1 for 10% off
  freeShipping: boolean;
}

export const CART_MILESTONES: CartMilestone[] = [
  { minQuantity: 2, label: 'Free Shipping', perk: 'free shipping', discountPct: 0, freeShipping: true },
  { minQuantity: 3, label: '10% Off + Free Shipping', perk: '10% off + free shipping', discountPct: 0.1, freeShipping: true }
];

export const STANDARD_SHIPPING_FEE = 60;
export const EXPRESS_SHIPPING_FEE = 149;

export const PROMO_CODES: Record<string, { pct: number; message: string; firstOrderOnly?: boolean }> = {
  CHIKCHIK10: { pct: 0.1, message: 'Promo code applied: 10% off' },
  NATURE10: { pct: 0.1, message: 'Promo code applied: 10% off' },
  FIRST15: { pct: 0.15, message: 'First order special: 15% off applied', firstOrderOnly: true }
};

export function getCartRewards(subtotal: number, itemCount: number) {
  const unlocked = [...CART_MILESTONES].reverse().find((m) => itemCount >= m.minQuantity);
  const next = CART_MILESTONES.find((m) => itemCount < m.minQuantity);
  const discountPct = unlocked?.discountPct ?? 0;
  return {
    unlocked,
    next,
    remainingForNext: next ? next.minQuantity - itemCount : 0,
    discountPct,
    discount: Math.round(subtotal * discountPct),
    freeShipping: !!unlocked?.freeShipping
  };
}

/** Single source of truth for order totals; the server re-runs this against its own catalog prices. */
export function computeTotals(subtotal: number, itemCount: number, promoCode: string | undefined, shippingMethod: 'standard' | 'express') {
  const rewards = getCartRewards(subtotal, itemCount);
  const promoDiscount = Math.round(subtotal * (PROMO_CODES[promoCode || '']?.pct ?? 0));
  const milestoneDiscount = rewards.discount;
  const shippingFee = shippingMethod === 'express' ? EXPRESS_SHIPPING_FEE : rewards.freeShipping ? 0 : STANDARD_SHIPPING_FEE;
  const discount = promoDiscount + milestoneDiscount;
  return {
    subtotal,
    promoDiscount,
    milestoneDiscount,
    discountPct: rewards.discountPct,
    discount,
    shippingFee,
    freeShipping: rewards.freeShipping,
    total: Math.max(0, subtotal - discount + shippingFee)
  };
}
