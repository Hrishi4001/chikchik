import { listAbandonedCarts, markAbandonedCartRecovered, normaliseAbandonedPhone, saveAbandonedCart, type AbandonedCart } from './abandoned.server';
import { listOrders } from './orders.server';
import { fetchOrderCustomerDetails, getGatewayMode, listGatewayOrders } from './payments/razorpay.server';
import type { Order } from './types';

/** Checkouts younger than this may still be paid, so they aren't treated as abandoned yet. */
const GRACE_MS = 30 * 60 * 1000;
/** Max Razorpay order lookups per sync, to stay well inside API rate limits. */
const MAX_LOOKUPS = 60;

const tail10 = (phone?: string) => (phone || '').replace(/\D/g, '').slice(-10);
const noteOrderId = (notes: unknown) =>
  notes && typeof notes === 'object' && !Array.isArray(notes) ? (notes as Record<string, string>).order_id : undefined;

export interface AbandonedSyncResult {
  scanned: number;
  added: number;
  updated: number;
  recovered: number;
  skippedNoContact: number;
}

/**
 * Pulls unpaid Razorpay orders from the last `days` days into abandoned carts, and marks open carts
 * recovered when the same customer has a paid order. Complements the Magic Checkout abandoned webhook,
 * which only fires once the shopper has entered a phone number.
 */
export async function syncAbandonedFromRazorpay(days = 7): Promise<AbandonedSyncResult> {
  if (getGatewayMode() === 'mock') throw new Error('Razorpay keys are not configured');

  const result: AbandonedSyncResult = { scanned: 0, added: 0, updated: 0, recovered: 0, skippedNoContact: 0 };
  const since = Math.floor(Date.now() / 1000) - days * 86400;
  const [gatewayOrders, orders, carts] = await Promise.all([listGatewayOrders(since), listOrders(), listAbandonedCarts()]);
  result.scanned = gatewayOrders.length;

  const byId = new Map<string, Order>(orders.map((o) => [o.id, o]));
  const byGatewayId = new Map<string, Order>();
  for (const o of orders) {
    if (o.payment?.gatewayOrderId) byGatewayId.set(o.payment.gatewayOrderId, o);
    for (const a of o.payment?.attempts || []) if (a.gatewayOrderId) byGatewayId.set(a.gatewayOrderId, o);
  }
  const localOrderFor = (id: string, notes: unknown) => byGatewayId.get(id) || byId.get(noteOrderId(notes) || '');
  const cartByGateway = new Map(carts.filter((c) => c.gatewayOrderId).map((c) => [c.gatewayOrderId!, c]));

  // Phones/emails that went on to pay in this window: those carts are recovered, not abandoned.
  const paidPhones = new Set<string>();
  const paidEmails = new Set<string>();
  const openBefore = carts.filter((c) => c.status === 'open').length;
  for (const g of gatewayOrders.filter((g) => g.status === 'paid')) {
    const local = localOrderFor(g.id, g.notes);
    if (!local) continue;
    if (tail10(local.customerPhone)) paidPhones.add(tail10(local.customerPhone));
    if (local.customerEmail) paidEmails.add(local.customerEmail.toLowerCase());
    await markAbandonedCartRecovered({ phone: local.customerPhone, email: local.customerEmail, orderId: local.id });
  }
  if (paidPhones.size || paidEmails.size) {
    result.recovered = openBefore - (await listAbandonedCarts()).filter((c) => c.status === 'open').length;
  }

  const candidates = gatewayOrders
    .filter((g) => g.status !== 'paid' && Date.now() - g.created_at * 1000 > GRACE_MS)
    .slice(0, MAX_LOOKUPS);

  for (const g of candidates) {
    const local = localOrderFor(g.id, g.notes);
    if (local && (local.paymentStatus === 'Paid' || local.paymentMethod === 'COD')) continue;

    const existing = cartByGateway.get(g.id);
    if (existing?.status === 'recovered' || existing?.status === 'dismissed') continue;

    const rp = await fetchOrderCustomerDetails(g.id).catch(() => ({}) as Awaited<ReturnType<typeof fetchOrderCustomerDetails>>);
    const phone = normaliseAbandonedPhone(rp.contact || local?.customerPhone || rp.shippingAddress?.contact);
    const emailRaw = (rp.email || local?.customerEmail || '').trim().toLowerCase();
    const email = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailRaw) ? emailRaw : undefined;
    if (!phone && !email) {
      result.skippedNoContact++;
      continue;
    }
    if ((phone && paidPhones.has(tail10(phone))) || (email && paidEmails.has(email))) continue;

    // The Magic Checkout webhook may already have this shopper's cart: don't duplicate it.
    const createdMs = g.created_at * 1000;
    const dup = carts.find(
      (c) =>
        c.source === 'razorpay_magic' &&
        ((phone && tail10(c.phone) === tail10(phone)) || (email && c.email === email)) &&
        Math.abs(new Date(c.updatedAt).getTime() - createdMs) < 24 * 3600 * 1000
    );
    if (dup) continue;

    const name = rp.name || rp.shippingAddress?.name || (local?.customerName && local.customerName !== 'Express checkout' ? local.customerName : undefined);
    const cart: AbandonedCart = {
      ...(existing || {}),
      id: existing?.id || `ac-rzp-${g.id.replace(/^order_/, '')}`,
      createdAt: existing?.createdAt || new Date(createdMs).toISOString(),
      updatedAt: existing?.updatedAt || new Date(createdMs).toISOString(),
      source: 'razorpay_sync',
      gatewayOrderId: g.id,
      phone,
      email,
      name: name || undefined,
      city: rp.shippingAddress?.city || local?.shippingAddress.city || undefined,
      pincode: rp.shippingAddress?.zipcode || local?.shippingAddress.pincode || undefined,
      items: local?.items.map((i) => ({
        name: i.productTitle,
        quantity: i.quantity,
        price: i.price,
        productId: i.productId,
        variant: i.size ? String(i.size) : undefined,
        imageUrl: /^https:\/\//.test(i.productImage || '') ? i.productImage : undefined
      })) || existing?.items || [],
      total: local?.total ?? g.amount / 100,
      currency: 'INR',
      status: 'open'
    };
    await saveAbandonedCart(cart);
    if (existing) result.updated++;
    else result.added++;
  }

  return result;
}
