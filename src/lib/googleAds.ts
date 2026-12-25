'use client';

import type { CartItem, Order, Product } from '@/lib/types';
import { trackBehavior } from '@/lib/behavior';
import {
  trackMetaAddToCart,
  trackMetaInitiateCheckout,
  trackMetaPurchase,
  trackMetaViewContent,
} from '@/lib/metaPixel';

export const GOOGLE_ADS_ID =
  process.env.NEXT_PUBLIC_GOOGLE_ADS_ID?.trim() || 'AW-18631348420';

export const GOOGLE_ADS_PURCHASE_LABEL =
  process.env.NEXT_PUBLIC_GOOGLE_ADS_PURCHASE_LABEL?.trim() || '63A0CIDbyMsdEMShj7RF';

export const GOOGLE_ADS_PURCHASE_SEND_TO = GOOGLE_ADS_PURCHASE_LABEL
  ? `${GOOGLE_ADS_ID}/${GOOGLE_ADS_PURCHASE_LABEL}`
  : '';

export const GOOGLE_MERCHANT_ID = 5930758151;

type GtagCommand = 'js' | 'config' | 'event' | 'set' | 'consent';

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (command: GtagCommand, ...args: unknown[]) => void;
  }
}

function getGtag(): ((command: GtagCommand, ...args: unknown[]) => void) | null {
  if (typeof window === 'undefined' || !GOOGLE_ADS_ID) return null;
  window.dataLayer = window.dataLayer || [];
  if (typeof window.gtag !== 'function') {
    window.gtag = function gtag() {
      // eslint-disable-next-line prefer-rest-params
      window.dataLayer?.push(arguments);
    };
  }
  return window.gtag;
}

/** Syncs cookie preferences with Google Consent Mode v2. */
export function updateGoogleConsent(choice: { analytics: boolean; marketing: boolean }) {
  const gtag = getGtag();
  if (!gtag) return;
  const adState = choice.marketing ? 'granted' : 'denied';
  const analyticsState = choice.analytics ? 'granted' : 'denied';
  gtag('consent', 'update', {
    ad_storage: adState,
    ad_user_data: adState,
    ad_personalization: adState,
    analytics_storage: analyticsState
  });
}

/** Records a storefront SPA route change in Google Ads (admin pages are excluded). */
export function trackGoogleAdsPageView(path: string) {
  if (!path || path.startsWith('/admin')) return;
  const gtag = getGtag();
  if (!gtag) return;
  gtag('event', 'page_view', {
    send_to: GOOGLE_ADS_ID,
    page_path: path,
    page_location: window.location.href,
    page_title: document.title
  });
}

/** Fires view_item + retail dynamic remarketing parameters matching Merchant Center <g:id>. */
export function trackViewItem(product: Product) {
  trackBehavior('product_view', {
    label: product.title,
    value: product.price,
    meta: { productId: product.id, category: product.categoryLabel || product.category },
  });
  trackMetaViewContent(product);
  const gtag = getGtag();
  if (!gtag) return;
  gtag('event', 'view_item', {
    send_to: GOOGLE_ADS_ID,
    currency: 'INR',
    value: product.price,
    ecomm_prodid: product.id,
    ecomm_pagetype: 'product',
    ecomm_totalvalue: product.price,
    items: [
      {
        id: product.id,
        google_business_vertical: 'retail',
        item_id: product.id,
        item_name: product.title,
        item_brand: 'Chikchik',
        item_category: product.categoryLabel || product.category,
        price: product.price,
        quantity: 1
      }
    ]
  });
}

/** Fires add_to_cart + retail remarketing parameters. */
export function trackAddToCart(product: Product, quantity: number, unitPrice: number) {
  const value = Math.round(unitPrice * quantity * 100) / 100;
  trackBehavior('add_to_cart', {
    label: product.title,
    value,
    meta: { productId: product.id, quantity, unitPrice },
  });
  trackMetaAddToCart(product, quantity, unitPrice);
  const gtag = getGtag();
  if (!gtag) return;
  gtag('event', 'add_to_cart', {
    send_to: GOOGLE_ADS_ID,
    currency: 'INR',
    value,
    ecomm_prodid: product.id,
    ecomm_pagetype: 'cart',
    ecomm_totalvalue: value,
    items: [
      {
        id: product.id,
        google_business_vertical: 'retail',
        item_id: product.id,
        item_name: product.title,
        item_brand: 'Chikchik',
        item_category: product.categoryLabel || product.category,
        price: unitPrice,
        quantity
      }
    ]
  });
}

/** Fires begin_checkout when a shopper starts regular or Express checkout. */
export function trackBeginCheckout(cart: CartItem[], total: number, coupon?: string) {
  if (!cart.length) return;
  trackBehavior('begin_checkout', {
    label: `${cart.length} item${cart.length === 1 ? '' : 's'}`,
    value: Math.round(total * 100) / 100,
    meta: {
      items: cart.reduce((s, i) => s + i.quantity, 0),
      ...(coupon ? { coupon } : {}),
    },
  });
  trackMetaInitiateCheckout(cart, total);
  const gtag = getGtag();
  if (!gtag) return;
  const items = cart.map((item) => ({
    id: item.product.id,
    google_business_vertical: 'retail',
    item_id: item.product.id,
    item_name: item.product.title,
    item_brand: 'Chikchik',
    item_category: item.product.categoryLabel || item.product.category,
    price: item.unitPrice,
    quantity: item.quantity
  }));
  gtag('event', 'begin_checkout', {
    send_to: GOOGLE_ADS_ID,
    currency: 'INR',
    value: Math.round(total * 100) / 100,
    coupon: coupon || undefined,
    ecomm_prodid: cart.map((i) => i.product.id),
    ecomm_pagetype: 'cart',
    ecomm_totalvalue: Math.round(total * 100) / 100,
    items
  });
}

function normalizeIndianPhone(phone?: string): string | undefined {
  if (!phone) return undefined;
  const digits = phone.replace(/\D/g, '');
  if (digits.length === 10) return `+91${digits}`;
  if (digits.length === 12 && digits.startsWith('91')) return `+${digits}`;
  if (digits.length >= 10 && phone.trim().startsWith('+')) return `+${digits}`;
  return undefined;
}

function buildEnhancedUserData(order: Order): Record<string, unknown> | null {
  const userData: Record<string, unknown> = {};
  const email = order.customerEmail?.trim().toLowerCase();
  if (email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    userData.email = email;
  }
  const phone = normalizeIndianPhone(order.customerPhone || order.shippingAddress?.phone);
  if (phone) {
    userData.phone_number = phone;
  }

  const fullName = (order.shippingAddress?.fullName || order.customerName || '').trim();
  const [firstName, ...restName] = fullName.split(/\s+/).filter(Boolean);
  const lastName = restName.join(' ');

  const address: Record<string, string> = {};
  if (firstName) address.first_name = firstName;
  if (lastName) address.last_name = lastName;
  if (order.shippingAddress?.street?.trim()) address.street = order.shippingAddress.street.trim();
  if (order.shippingAddress?.city?.trim()) address.city = order.shippingAddress.city.trim();
  if (order.shippingAddress?.state?.trim()) address.region = order.shippingAddress.state.trim();
  if (order.shippingAddress?.pincode?.trim()) address.postal_code = order.shippingAddress.pincode.trim();
  if (Object.keys(address).length > 0) {
    address.country = 'IN';
    userData.address = address;
  }

  return Object.keys(userData).length > 0 ? userData : null;
}

const PURCHASE_DEDUPE_PREFIX = 'chikchik_gads_purchase_';

/**
 * Fires Google Ads Purchase conversion + Enhanced Conversions user_data + Cart Data.
 * Deduplicated per order ID in localStorage so page reloads never double-count conversions.
 */
export function trackPurchaseConversion(order: Order) {
  if (typeof window === 'undefined' || !order || order.isSample) return;

  const dedupeKey = `${PURCHASE_DEDUPE_PREFIX}${order.id}`;
  try {
    if (window.localStorage.getItem(dedupeKey)) return;
    window.localStorage.setItem(dedupeKey, new Date().toISOString());
  } catch {
    // Proceed even if storage is unavailable
  }

  const transactionId = order.orderNumber || order.id;
  const value = Math.round(Number(order.total || 0) * 100) / 100;

  trackBehavior('purchase', {
    label: transactionId,
    value,
    meta: {
      items: (order.items || []).reduce((s, i) => s + i.quantity, 0),
      paymentMethod: order.paymentMethod || 'Prepaid',
      ...(order.promoCode ? { coupon: order.promoCode } : {}),
    },
  });
  trackMetaPurchase(order);

  const gtag = getGtag();
  if (!gtag) return;

  const userData = buildEnhancedUserData(order);
  if (userData) {
    gtag('set', 'user_data', userData);
  }

  const items = (order.items || []).map((item) => ({
    id: item.productId,
    google_business_vertical: 'retail',
    item_id: item.productId,
    item_name: item.productTitle,
    item_brand: 'Chikchik',
    price: item.price,
    quantity: item.quantity
  }));

  if (GOOGLE_ADS_PURCHASE_SEND_TO) {
    gtag('event', 'conversion', {
      send_to: GOOGLE_ADS_PURCHASE_SEND_TO,
      value,
      currency: 'INR',
      transaction_id: transactionId,
      aw_merchant_id: GOOGLE_MERCHANT_ID,
      aw_feed_country: 'IN',
      aw_feed_language: 'EN',
      discount: Number(order.discount || 0),
      items
    });
  }

  gtag('event', 'purchase', {
    send_to: GOOGLE_ADS_ID,
    transaction_id: transactionId,
    value,
    shipping: Number(order.shippingFee || 0),
    currency: 'INR',
    coupon: order.promoCode || undefined,
    ecomm_prodid: items.map((i) => i.id),
    ecomm_pagetype: 'purchase',
    ecomm_totalvalue: value,
    items
  });
}
