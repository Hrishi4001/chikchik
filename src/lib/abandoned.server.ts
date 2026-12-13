import { createHash } from 'node:crypto';
import { kvClaim, kvGet, kvList, kvSet } from './kv.server';

const STORE = 'abandoned-carts';

export interface AbandonedCartItem {
  name: string;
  quantity: number;
  price?: number; // INR per unit
  sku?: string;
  productId?: string;
  variant?: string;
  imageUrl?: string;
}

export interface AbandonedCart {
  id: string;
  createdAt: string;
  updatedAt: string;
  source: 'razorpay_magic' | 'razorpay_sync';
  /** Razorpay order id, when the cart came from a sync. */
  gatewayOrderId?: string;
  phone?: string;
  email?: string;
  name?: string;
  city?: string;
  pincode?: string;
  items: AbandonedCartItem[];
  total?: number;
  currency: string;
  promoCodes?: string[];
  checkoutUrl?: string;
  cartToken?: string;
  utm?: Record<string, string>;
  status: 'open' | 'recovered' | 'dismissed';
  recoveredOrderId?: string;
  recoveredAt?: string;
  reminderSentAt?: string;
  /** Last time an admin opened a WhatsApp recovery message for this cart. */
  contactedAt?: string;
}

const str = (v: unknown, max = 200) => (typeof v === 'string' ? v.trim().slice(0, max) : typeof v === 'number' ? String(v) : '');
const num = (v: unknown) => {
  const n = typeof v === 'number' ? v : parseFloat(String(v ?? ''));
  return Number.isFinite(n) ? n : undefined;
};
/** Razorpay API numbers are paise; the abandoned-cart sample sends some totals as rupee strings. */
const rupees = (v: unknown) => {
  const n = num(v);
  if (n === undefined) return undefined;
  return typeof v === 'number' ? n / 100 : n;
};

export function normaliseAbandonedPhone(raw: unknown): string | undefined {
  const digits = str(raw, 20).replace(/[^\d+]/g, '');
  const local = digits.replace(/^\+?91(?=\d{10}$)/, '').replace(/^0(?=\d{10}$)/, '');
  if (/^[6-9]\d{9}$/.test(local)) return `+91${local}`;
  return /^\+\d{8,15}$/.test(digits) ? digits : undefined;
}

const tail10 = (phone?: string) => (phone || '').replace(/\D/g, '').slice(-10);

/** Maps a Razorpay Magic Checkout abandoned-cart webhook body onto our record. */
export function parseMagicAbandoned(body: Record<string, unknown>): Omit<AbandonedCart, 'id' | 'createdAt' | 'updatedAt' | 'status'> {
  const customer = (body.customer || {}) as Record<string, unknown>;
  const ship = (customer.Shipping_address || customer.shipping_address || {}) as Record<string, unknown>;
  const pick = (o: Record<string, unknown>, ...keys: string[]) => keys.map((k) => o[k]).find((v) => v !== undefined && v !== '');
  const lineItems = Array.isArray(body.line_items) ? (body.line_items as Record<string, unknown>[]) : [];
  const items: AbandonedCartItem[] = lineItems.slice(0, 50).map((li) => ({
    name: str(li.title || li.name, 120) || 'Item',
    quantity: Math.max(1, Math.round(num(li.quantity) ?? 1)),
    price: rupees(li.variant_price ?? li.price),
    sku: str(li.sku, 60) || undefined,
    productId: str(li.product_id, 60) || undefined,
    variant: str(li.variant_title, 60) || undefined,
    imageUrl: /^https:\/\//.test(str(li.image_url, 500)) ? str(li.image_url, 500) : undefined
  }));
  const itemsTotal = items.reduce((s, i) => s + (i.price ?? 0) * i.quantity, 0);
  const first = str(pick(customer, 'first_name') ?? pick(ship, 'First_name', 'first_name'), 60);
  const last = str(pick(customer, 'last_name') ?? pick(ship, 'Last_name', 'last_name'), 60);
  const utmRaw = (body.utm_parameters || {}) as Record<string, unknown>;
  const utm = Object.fromEntries(Object.entries(utmRaw).map(([k, v]) => [k, str(v, 120)]).filter(([, v]) => v));
  const promos = Array.isArray(body.promotions) ? (body.promotions as Record<string, unknown>[]).map((p) => str(p.code, 30)).filter(Boolean) : [];
  const email = str(body.email || customer.email, 120).toLowerCase();
  const checkoutUrl = str(body.abandoned_checkout_url, 500);

  return {
    source: 'razorpay_magic',
    phone: normaliseAbandonedPhone(body.phone || pick(ship, 'Phone', 'phone')),
    email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? email : undefined,
    name: [first, last].filter(Boolean).join(' ') || str(pick(ship, 'Name', 'name'), 80) || undefined,
    city: str(pick(ship, 'City', 'city'), 80) || undefined,
    pincode: str(pick(ship, 'Zip', 'zip', 'zipcode'), 10) || undefined,
    items,
    total: rupees(body.line_items_total) ?? (itemsTotal || undefined),
    currency: str(body.currency, 3) || 'INR',
    promoCodes: promos.length ? promos : undefined,
    checkoutUrl: /^https:\/\//.test(checkoutUrl) ? checkoutUrl : undefined,
    cartToken: str(body.cart_token || body.token, 120) || undefined,
    utm: Object.keys(utm).length ? utm : undefined
  };
}

const keyFor = (c: { cartToken?: string; phone?: string; email?: string }) =>
  `ac-${createHash('sha256').update(c.cartToken || c.phone || c.email || String(Date.now())).digest('hex').slice(0, 24)}`;

/** Inserts or refreshes the abandoned cart (same cart token / contact = same record). */
export async function upsertAbandonedCart(data: ReturnType<typeof parseMagicAbandoned>): Promise<AbandonedCart> {
  const id = keyFor(data);
  const now = new Date().toISOString();
  const existing = await kvGet<AbandonedCart>(STORE, id);
  const cart: AbandonedCart = existing
    ? { ...existing, ...Object.fromEntries(Object.entries(data).filter(([, v]) => v !== undefined)), updatedAt: now, status: existing.status === 'recovered' ? 'recovered' : 'open' }
    : { ...data, id, createdAt: now, updatedAt: now, status: 'open' };
  await kvSet(STORE, id, cart);
  return cart;
}

export const getAbandonedCart = (id: string) => kvGet<AbandonedCart>(STORE, id);
export const saveAbandonedCart = (cart: AbandonedCart) => kvSet(STORE, cart.id, cart);
export const claimAbandonedReminder = (id: string) => kvClaim('order-locks', `${id}-reminder`);

export async function listAbandonedCarts() {
  return (await kvList<AbandonedCart>(STORE)).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

/** Closes any open abandoned cart from the same customer once they pay. */
export async function markAbandonedCartRecovered(match: { phone?: string; email?: string; orderId: string }) {
  const phone = tail10(match.phone);
  const email = match.email?.toLowerCase();
  if (!phone && !email) return;
  const open = (await listAbandonedCarts()).filter(
    (c) => c.status === 'open' && ((phone && tail10(c.phone) === phone) || (email && c.email === email))
  );
  const now = new Date().toISOString();
  await Promise.all(open.map((c) => saveAbandonedCart({ ...c, status: 'recovered', recoveredOrderId: match.orderId, recoveredAt: now })));
}
