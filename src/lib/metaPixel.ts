'use client';

import { getConsent } from '@/lib/consent';
import type { CartItem, Order, Product } from '@/lib/types';

export type MetaFbq = ((...args: unknown[]) => void) & {
  callMethod?: (...args: unknown[]) => void;
  queue?: unknown[][];
  loaded?: boolean;
  version?: string;
  push?: (...args: unknown[]) => void;
};

declare global {
  interface Window {
    fbq?: MetaFbq;
    _fbq?: unknown;
  }
}

export function ensureFbqStub(): MetaFbq | null {
  if (typeof window === 'undefined') return null;
  if (!window.fbq) {
    const fbq = function (...args: unknown[]) {
      if (fbq.callMethod) fbq.callMethod(...args);
      else fbq.queue?.push(args);
    } as MetaFbq;
    fbq.queue = [];
    fbq.loaded = true;
    fbq.version = '2.0';
    fbq.push = fbq;
    window.fbq = fbq;
    window._fbq = fbq;
  }
  return window.fbq;
}

function getFbq(): MetaFbq | null {
  if (typeof window === 'undefined') return null;
  if (!getConsent()?.marketing) return null;
  return ensureFbqStub();
}

/** Fires Meta Pixel ViewContent on product detail page views. */
export function trackMetaViewContent(product: Product) {
  const fbq = getFbq();
  if (!fbq) return;
  fbq('track', 'ViewContent', {
    content_ids: [product.id],
    content_name: product.title,
    content_category: product.categoryLabel || product.category,
    content_type: 'product',
    currency: 'INR',
    value: product.price,
  });
}

/** Fires Meta Pixel AddToCart when a shopper adds an item to their bag. */
export function trackMetaAddToCart(product: Product, quantity: number, unitPrice: number) {
  const fbq = getFbq();
  if (!fbq) return;
  const value = Math.round(unitPrice * quantity * 100) / 100;
  fbq('track', 'AddToCart', {
    content_ids: [product.id],
    content_name: product.title,
    content_type: 'product',
    contents: [{ id: product.id, quantity, item_price: unitPrice }],
    num_items: quantity,
    currency: 'INR',
    value,
  });
}

/** Fires Meta Pixel InitiateCheckout when a shopper starts checkout. */
export function trackMetaInitiateCheckout(cart: CartItem[], total: number) {
  if (!cart.length) return;
  const fbq = getFbq();
  if (!fbq) return;
  const value = Math.round(total * 100) / 100;
  fbq('track', 'InitiateCheckout', {
    content_ids: cart.map((item) => item.product.id),
    content_type: 'product',
    contents: cart.map((item) => ({
      id: item.product.id,
      quantity: item.quantity,
      item_price: item.unitPrice,
    })),
    num_items: cart.reduce((sum, item) => sum + item.quantity, 0),
    currency: 'INR',
    value,
  });
}

const META_PURCHASE_DEDUPE_PREFIX = 'chikchik_meta_purchase_';

/** Fires Meta Pixel Purchase conversion, deduplicated per order ID. */
export function trackMetaPurchase(order: Order) {
  if (typeof window === 'undefined' || !order || order.isSample) return;
  const fbq = getFbq();
  if (!fbq) return;

  const dedupeKey = `${META_PURCHASE_DEDUPE_PREFIX}${order.id}`;
  try {
    if (window.localStorage.getItem(dedupeKey)) return;
    window.localStorage.setItem(dedupeKey, new Date().toISOString());
  } catch {
    // Proceed even if storage is unavailable
  }

  const items = order.items || [];
  const value = Math.round(Number(order.total || 0) * 100) / 100;
  const transactionId = order.orderNumber || order.id;

  fbq(
    'track',
    'Purchase',
    {
      content_ids: items.map((item) => item.productId),
      content_type: 'product',
      contents: items.map((item) => ({
        id: item.productId,
        quantity: item.quantity,
        item_price: item.price,
      })),
      num_items: items.reduce((sum, item) => sum + item.quantity, 0),
      currency: 'INR',
      value,
    },
    { eventID: transactionId }
  );
}
