import { createHash } from 'node:crypto';
import { kvClaim, kvGet, kvList, kvSet } from './kv.server';
import type { Order } from './types';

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
  source: 'razorpay_magic' | 'razorpay_sync' | 'checkout_failed';
  /** Razorpay order id, when the cart is linked to a Razorpay order. */
  gatewayOrderId?: string;
  /** Local order id / number when linked to an order record. */
  orderId?: string;
  orderNumber?: string;
  paymentStatus?: Order['paymentStatus'];
  failureReason?: string;
  phone?: string;
  email?: string;
  name?: string;
  street?: string;
  apartment?: string;
  city?: string;
  state?: string;
  pincode?: string;
  country?: string;
  items: AbandonedCartItem[];
  total?: number;
  currency: string;
  promoCodes?: string[];
  checkoutUrl?: string;
  cartToken?: string;
  utm?: Record<string, string>;
  status: 'open' | 'recovered' | 'dismissed';
  recoveredOrderId?: string;
  recoveredOrderNumber?: string;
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

  const street = str(pick(ship, 'Address1', 'address1', 'line1', 'street'), 200) || undefined;
  const apartment = str(pick(ship, 'Address2', 'address2', 'line2', 'apartment'), 120) || undefined;
  const city = str(pick(ship, 'City', 'city'), 80) || undefined;
  const state = str(pick(ship, 'Province', 'province', 'State', 'state'), 80) || undefined;
  const pincode = str(pick(ship, 'Zip', 'zip', 'zipcode', 'pincode'), 10) || undefined;
  const country = str(pick(ship, 'Country', 'country'), 60) || undefined;

  return {
    source: 'razorpay_magic',
    phone: normaliseAbandonedPhone(body.phone || pick(ship, 'Phone', 'phone', 'contact')),
    email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? email : undefined,
    name: [first, last].filter(Boolean).join(' ') || str(pick(ship, 'Name', 'name'), 80) || undefined,
    street,
    apartment,
    city,
    state,
    pincode,
    country,
    items,
    total: rupees(body.line_items_total) ?? (itemsTotal || undefined),
    currency: str(body.currency, 3) || 'INR',
    promoCodes: promos.length ? promos : undefined,
    checkoutUrl: /^https:\/\//.test(checkoutUrl) ? checkoutUrl : undefined,
    cartToken: str(body.cart_token || body.token, 120) || undefined,
    utm: Object.keys(utm).length ? utm : undefined
  };
}

const keyFor = (c: { cartToken?: string; gatewayOrderId?: string; phone?: string; email?: string }) =>
  `ac-${createHash('sha256').update(c.cartToken || c.gatewayOrderId || c.phone || c.email || String(Date.now())).digest('hex').slice(0, 24)}`;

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

/** Creates or updates an abandoned cart linked to a failed/pending local order. */
export async function upsertAbandonedCartFromOrder(
  order: Order,
  opts: { failureReason?: string; gatewayOrderId?: string; source?: AbandonedCart['source'] } = {}
): Promise<AbandonedCart> {
  const gatewayOrderId = opts.gatewayOrderId || order.payment?.gatewayOrderId;
  const phone = normaliseAbandonedPhone(order.customerPhone || order.shippingAddress.phone);
  const emailRaw = (order.customerEmail || '').trim().toLowerCase();
  const email = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailRaw) ? emailRaw : undefined;
  const addr = order.shippingAddress;
  const name = order.customerName && order.customerName !== 'Express checkout' ? order.customerName : addr.fullName || undefined;

  const all = await listAbandonedCarts();
  const existing = all.find(
    (c) =>
      (order.abandonedCartId && c.id === order.abandonedCartId) ||
      (c.orderId && c.orderId === order.id) ||
      (gatewayOrderId && c.gatewayOrderId === gatewayOrderId) ||
      (c.status === 'open' &&
        ((phone && tail10(c.phone) === tail10(phone)) || (email && c.email === email)) &&
        Math.abs(new Date(c.updatedAt).getTime() - new Date(order.createdAt).getTime()) < 24 * 3600 * 1000)
  );

  const id = existing?.id || (gatewayOrderId ? `ac-rzp-${gatewayOrderId.replace(/^order_/, '')}` : `ac-ord-${order.id}`);
  const now = new Date().toISOString();
  const isPaid = order.paymentStatus === 'Paid';

  const cart: AbandonedCart = {
    ...(existing || {}),
    id,
    createdAt: existing?.createdAt || order.createdAt || now,
    updatedAt: now,
    source: existing?.source === 'razorpay_magic' ? 'razorpay_magic' : (opts.source || existing?.source || 'checkout_failed'),
    gatewayOrderId: gatewayOrderId || existing?.gatewayOrderId,
    orderId: order.id,
    orderNumber: order.orderNumber,
    paymentStatus: order.paymentStatus,
    failureReason: opts.failureReason || existing?.failureReason,
    phone: phone || existing?.phone,
    email: email || existing?.email,
    name: name || existing?.name,
    street: addr.street || existing?.street,
    apartment: addr.apartment || existing?.apartment,
    city: addr.city || existing?.city,
    state: addr.state || existing?.state,
    pincode: addr.pincode || existing?.pincode,
    country: addr.country || existing?.country || 'India',
    items: order.items.length
      ? order.items.map((i) => ({
          name: i.productTitle,
          quantity: i.quantity,
          price: i.price,
          productId: i.productId,
          variant: i.size ? String(i.size) : undefined,
          imageUrl: /^https:\/\//.test(i.productImage || '') ? i.productImage : undefined
        }))
      : existing?.items || [],
    total: order.total ?? existing?.total,
    currency: order.currency || existing?.currency || 'INR',
    promoCodes: order.promoCode ? [order.promoCode] : existing?.promoCodes,
    status: isPaid || existing?.status === 'recovered' ? 'recovered' : existing?.status === 'dismissed' ? 'dismissed' : 'open',
    ...(isPaid && { recoveredOrderId: order.id, recoveredOrderNumber: order.orderNumber, recoveredAt: existing?.recoveredAt || order.payment?.paidAt || now })
  };

  await kvSet(STORE, id, cart);
  return cart;
}

export const getAbandonedCart = (id: string) => kvGet<AbandonedCart>(STORE, id);
export const saveAbandonedCart = (cart: AbandonedCart) => kvSet(STORE, cart.id, cart);
export const claimAbandonedReminder = (id: string) => kvClaim('order-locks', `${id}-reminder`);

export async function listAbandonedCarts() {
  return (await kvList<AbandonedCart>(STORE)).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

/** Closes any open abandoned cart from the same customer or order once they pay. */
export async function markAbandonedCartRecovered(match: {
  phone?: string;
  email?: string;
  orderId: string;
  orderNumber?: string;
  gatewayOrderId?: string;
}) {
  const phone = tail10(match.phone);
  const email = match.email?.toLowerCase();
  if (!phone && !email && !match.orderId && !match.gatewayOrderId) return;
  const open = (await listAbandonedCarts()).filter(
    (c) =>
      c.status === 'open' &&
      (c.orderId === match.orderId ||
        (match.gatewayOrderId && c.gatewayOrderId === match.gatewayOrderId) ||
        (phone && tail10(c.phone) === phone) ||
        (email && c.email === email))
  );
  const now = new Date().toISOString();
  await Promise.all(
    open.map((c) =>
      saveAbandonedCart({
        ...c,
        status: 'recovered',
        orderId: c.orderId || match.orderId,
        orderNumber: c.orderNumber || match.orderNumber,
        paymentStatus: 'Paid',
        recoveredOrderId: match.orderId,
        recoveredOrderNumber: match.orderNumber || c.orderNumber,
        recoveredAt: now
      })
    )
  );
}
