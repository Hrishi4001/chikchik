import { randomBytes } from 'node:crypto';
import { PINCODE_DATABASE } from './data';
import { listProducts } from './products.server';
import { PROMO_CODES, computeTotals } from './cartRewards';
import { kvGet, kvList, kvSet } from './kv.server';
import { recordPreorderForOrder } from './preorderCounts.server';
import { createGatewayOrder, fetchOrderCustomerDetails, fetchPaymentDetails, mergeRazorpayAddress, type RazorpayLineItem, type RazorpayShippingAddress } from './payments/razorpay.server';
import { getGatewayMode, isRazorpayOneClickEnabled as isOneClickEnabled, type GatewayMode } from './payments/razorpay.server';
import type { OneClickOrderInput, Order, OrderEvent, PaymentAttempt, PaymentMethod, PlaceOrderInput } from './types';

export type { PlaceOrderInput };

const STORE = 'orders';

export class OrderError extends Error {
  constructor(message: string, public readonly status = 400) {
    super(message);
  }
}

export interface GatewayStart {
  mode: GatewayMode;
  keyId: string | null;
  gatewayOrderId: string;
  amount: number; // paise
}

const str = (v: unknown, max = 200) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
export const normalisePhone = (phone: string) => phone.replace(/\D/g, '').replace(/^91(?=\d{10}$)/, '');

function pincodeInfo(pincode: string) {
  if (PINCODE_DATABASE[pincode]) return { ...PINCODE_DATABASE[pincode], serviceable: true };
  // Unlisted PINs ship via the national courier network
  return /^[1-9]\d{5}$/.test(pincode) ? { city: '', state: '', days: 4, serviceable: true } : null;
}

function addDays(days: number) {
  return new Date(Date.now() + days * 86400000).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
}

export const getOrder = (id: string) => kvGet<Order>(STORE, id);
export const saveOrder = (order: Order) => kvSet(STORE, order.id, order);

export async function listOrders() {
  return (await kvList<Order>(STORE)).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function findOrderByGatewayId(gatewayOrderId: string) {
  return (await listOrders()).find(
    (o) => o.payment?.gatewayOrderId === gatewayOrderId || o.payment?.attempts.some((a) => a.gatewayOrderId === gatewayOrderId)
  );
}

export async function findOrderByGatewayOrNote(gatewayOrderId?: string, noteOrderId?: string) {
  const orders = await listOrders();
  if (gatewayOrderId) {
    const byGw = orders.find(
      (o) => o.payment?.gatewayOrderId === gatewayOrderId || o.payment?.attempts.some((a) => a.gatewayOrderId === gatewayOrderId)
    );
    if (byGw) return byGw;
  }
  if (noteOrderId) {
    return orders.find((o) => o.id === noteOrderId || o.orderNumber === noteOrderId);
  }
  return undefined;
}

const withEvent = (order: Order, event: Omit<OrderEvent, 'at'>): Order => ({
  ...order,
  history: [...(order.history || []), { ...event, at: new Date().toISOString() }]
});

/** Validates the cart against the server catalog and prices it; the browser's numbers are never trusted. */
async function priceCart(rawItems: PlaceOrderInput['items'], promoCode: string | undefined, shippingMethod: 'standard' | 'express', phone: string) {
  const raw = { items: rawItems };
  if (!Array.isArray(raw?.items) || raw.items.length === 0 || raw.items.length > 30) throw new OrderError('Your bag is empty');
  const catalog = await listProducts();
  const items = raw.items.map((line) => {
    const product = catalog.find((p) => p.id === line?.productId);
    const quantity = Math.floor(Number(line?.quantity));
    if (!product) throw new OrderError('An item in your bag is no longer available');
    if (!product.inStock || product.stockCount <= 0) throw new OrderError(`"${product.title}" has sold out`);
    if (!(quantity >= 1 && quantity <= Math.min(10, product.stockCount))) throw new OrderError(`Choose a valid quantity for "${product.title}"`);
    const size = str(line.size, 20);
    const freeSize = product.sizes.length <= 1;
    if (!freeSize && !product.sizes.includes(size)) throw new OrderError(`Choose a size for "${product.title}"`);
    return {
      productId: product.id,
      productTitle: product.title,
      productImage: product.images[0],
      category: product.categoryLabel,
      size: freeSize ? product.sizes[0] || 'Free Size' : size,
      quantity,
      price: product.price
    };
  });

  if (promoCode) {
    const promo = PROMO_CODES[promoCode];
    if (!promo) throw new OrderError(`"${promoCode}" isn't a valid code`);
    if (promo.firstOrderOnly && phone) {
      const previous = (await listOrders()).some(
        (o) => normalisePhone(o.customerPhone) === phone && (o.paymentStatus === 'Paid' || (o.paymentMethod === 'COD' && o.fulfillmentStatus !== 'Cancelled'))
      );
      if (previous) throw new OrderError(`${promoCode} is for first orders only. Remove it to continue.`, 409);
    }
  }

  const subtotal = items.reduce((sum, i) => sum + i.price * i.quantity, 0);
  const itemCount = items.reduce((sum, i) => sum + i.quantity, 0);
  const totals = computeTotals(subtotal, itemCount, promoCode, shippingMethod);
  return { items, totals };
}

export async function placeOrder(raw: PlaceOrderInput, origin?: string): Promise<{ order: Order; gateway?: GatewayStart }> {
  const name = str(raw?.customer?.name, 80);
  const email = str(raw?.customer?.email, 120);
  const phone = normalisePhone(str(raw?.customer?.phone, 20));
  const street = str(raw?.address?.street, 200);
  const city = str(raw?.address?.city, 80);
  const state = str(raw?.address?.state, 80);
  const pincode = str(raw?.address?.pincode, 6);
  const shippingMethod = 'standard' as const;
  const promoCode = str(raw?.promoCode, 30).toUpperCase() || undefined;

  if (name.length < 2) throw new OrderError('Enter your full name');
  if (phone.length !== 10) throw new OrderError('Enter a 10-digit mobile number');
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new OrderError('Enter a valid email address');
  if (street.length < 5 || !city || !state) throw new OrderError('Enter your full delivery address');
  const pin = pincodeInfo(pincode);
  if (!pin) throw new OrderError('Enter a valid 6-digit pincode');

  const { items, totals } = await priceCart(raw.items, promoCode, shippingMethod, phone);

  const now = new Date();
  const order: Order = {
    id: `ord-${now.getTime().toString(36)}${randomBytes(3).toString('hex')}`,
    orderNumber: `RVN-${now.getFullYear()}-${randomBytes(3).toString('hex').toUpperCase()}`,
    date: now.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }),
    createdAt: now.toISOString(),
    customerName: name,
    customerEmail: email,
    customerPhone: phone,
    shippingAddress: { id: 'addr-1', fullName: name, phone, street, apartment: str(raw.address.apartment, 120), city, state, pincode, country: 'India' },
    items,
    subtotal: totals.subtotal,
    discount: totals.discount,
    promoCode,
    shippingFee: totals.shippingFee,
    shippingMethod,
    total: totals.total,
    currency: 'INR',
    paymentMethod: 'UPI',
    paymentStatus: 'Pending',
    payment: { provider: getGatewayMode(), attempts: [] },
    fulfillmentStatus: 'Processing',
    estimatedDelivery: addDays(pin.days + 2),
    history: [{ at: now.toISOString(), label: 'Order created' }]
  };

  return startPayment(order, origin);
}

/** Opens a gateway order for the stored total; reused for payment retries. */
export async function startPayment(order: Order, origin?: string): Promise<{ order: Order; gateway: GatewayStart }> {
  if (order.paymentStatus === 'Paid') throw new OrderError('This order is already paid', 409);
  const mode = getGatewayMode();
  const amount = Math.round(order.total * 100);

  const isRazorpayOneClick = Boolean(order.oneClick && mode === 'razorpay');
  // Razorpay Magic Checkout adds shipping_fee dynamically from /api/magic/shipping-info,
  // so send the discounted product subtotal as the base order amount to avoid double-charging shipping.
  const razorpayAmount = isRazorpayOneClick ? Math.max(0, Math.round((order.subtotal - order.discount) * 100)) : amount;
  const oneClickPayload = isRazorpayOneClick ? buildRazorpayLineItems(order, razorpayAmount, origin) : undefined;
  const gw = await createGatewayOrder(razorpayAmount, order.orderNumber, { order_id: order.id }, oneClickPayload);
  const gateway: GatewayStart = { mode, keyId: mode === 'razorpay' ? process.env.RAZORPAY_KEY_ID ?? null : null, gatewayOrderId: gw.id, amount: gw.amount };

  const attempt: PaymentAttempt = { id: `att-${Date.now()}`, at: new Date().toISOString(), status: 'Created', gatewayOrderId: gateway.gatewayOrderId };
  const updated: Order = {
    ...order,
    payment: { ...(order.payment || { provider: mode }), provider: mode, gatewayOrderId: gateway.gatewayOrderId, attempts: [...(order.payment?.attempts || []), attempt] }
  };
  await saveOrder(updated);
  return { order: updated, gateway };
}

export async function markPaid(order: Order, gatewayOrderId: string, paymentId: string, method: PaymentMethod = 'UPI') {
  if (order.paymentStatus === 'Paid') return order;
  const paidAt = new Date().toISOString();
  const existing = order.payment?.attempts || [];
  const hasPayment = existing.some((a) => a.gatewayPaymentId === paymentId);
  let consumedCreated = false;
  const attempts: PaymentAttempt[] = existing.map((a) => {
    if (a.gatewayPaymentId === paymentId) {
      return { ...a, at: paidAt, status: 'Captured' as const, gatewayPaymentId: paymentId, method };
    }
    if (!hasPayment && !consumedCreated && a.gatewayOrderId === gatewayOrderId && a.status === 'Created') {
      consumedCreated = true;
      return { ...a, at: paidAt, status: 'Captured' as const, gatewayPaymentId: paymentId, method };
    }
    return a;
  });
  if (!hasPayment && !consumedCreated) {
    attempts.push({ id: `att-${Date.now()}`, at: paidAt, status: 'Captured', gatewayOrderId, gatewayPaymentId: paymentId, method });
  }

  const updated = withEvent(
    {
      ...order,
      paymentStatus: 'Paid',
      paymentMethod: method,
      payment: {
        ...order.payment!,
        gatewayOrderId,
        gatewayPaymentId: paymentId,
        paidAt,
        attempts
      }
    },
    { label: 'Payment captured', note: `${method} · ${paymentId}` }
  );
  await saveOrder(updated);
  try {
    await recordPreorderForOrder(updated);
  } catch (err) {
    console.error('Failed to increment preorder counter for order', updated.id, err);
  }
  return updated;
}

export async function markPaymentFailed(order: Order, gatewayOrderId: string, reason: string, paymentId?: string) {
  if (!paymentId && order.paymentStatus === 'Paid') return order;
  const now = new Date().toISOString();
  const existing = order.payment?.attempts || [];
  if (paymentId && existing.some((a) => a.gatewayPaymentId === paymentId)) return order;

  let consumedCreated = false;
  const attempts: PaymentAttempt[] = existing.map((a) => {
    if (!consumedCreated && a.gatewayOrderId === gatewayOrderId && a.status === 'Created' && !a.gatewayPaymentId) {
      consumedCreated = true;
      return { ...a, at: now, status: 'Failed' as const, reason, gatewayPaymentId: paymentId };
    }
    return a;
  });
  if (paymentId && !consumedCreated) {
    attempts.push({ id: `att-${Date.now()}`, at: now, status: 'Failed', gatewayOrderId, gatewayPaymentId: paymentId, reason });
  } else if (!paymentId && !consumedCreated) {
    return order;
  }

  const updated = withEvent(
    {
      ...order,
      paymentStatus: order.paymentStatus === 'Paid' ? 'Paid' : 'Failed',
      payment: {
        ...order.payment!,
        attempts
      }
    },
    { label: 'Payment failed', note: reason }
  );
  await saveOrder(updated);
  return updated;
}

const PUBLIC_SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://chikchik.club').replace(/\/+$/, '');

function toPublicHttpsImageUrl(src: string | undefined, origin?: string): string | undefined {
  if (!src) return undefined;
  const trimmed = src.trim();
  if (!trimmed) return undefined;

  const isLocalHost = (host: string) =>
    /^(localhost|127\.0\.0\.1|0\.0\.0\.0|\d+\.\d+\.\d+\.\d+)$/i.test(host);

  try {
    let base = PUBLIC_SITE_URL;
    if (origin) {
      const originUrl = new URL(origin);
      if (originUrl.protocol === 'https:' && !isLocalHost(originUrl.hostname)) {
        base = originUrl.origin;
      }
    }

    const resolved = new URL(trimmed, base);
    if (resolved.protocol !== 'https:' && resolved.protocol !== 'http:') return undefined;
    if (isLocalHost(resolved.hostname)) {
      const pub = new URL(PUBLIC_SITE_URL);
      resolved.protocol = pub.protocol;
      resolved.host = pub.host;
    } else if (resolved.protocol === 'http:') {
      resolved.protocol = 'https:';
    }
    return resolved.toString();
  } catch {
    return undefined;
  }
}

function buildRazorpayLineItems(
  order: Order,
  productTotalPaise: number,
  origin?: string
): { lineItems: RazorpayLineItem[]; lineItemsTotal: number } {
  const targetProductPaise = Math.max(0, productTotalPaise);
  const rawProductPaise = order.items.reduce((sum, i) => sum + Math.round(i.price * 100) * i.quantity, 0);
  const ratio = rawProductPaise > 0 ? targetProductPaise / rawProductPaise : 1;

  const lineItems: RazorpayLineItem[] = [];
  let runningPaise = 0;

  for (const item of order.items) {
    const unitPrice = Math.round(item.price * 100);
    const offerUnit = Math.max(0, Math.round(unitPrice * ratio));
    const imageUrl = toPublicHttpsImageUrl(item.productImage, origin);
    lineItems.push({
      sku: `${item.productId}-${item.size}`.slice(0, 50),
      variant_id: item.size.slice(0, 50),
      name: item.productTitle.slice(0, 100),
      description: item.size,
      ...(imageUrl && { image_url: imageUrl }),
      price: unitPrice,
      offer_price: offerUnit,
      quantity: item.quantity
    });
    runningPaise += offerUnit * item.quantity;
  }

  // Reconcile any rounding remainder so sum(offer_price * quantity) === productTotalPaise exactly.
  const remainder = targetProductPaise - runningPaise;
  if (remainder !== 0 && lineItems.length > 0) {
    const first = lineItems[0];
    if (first.quantity === 1) {
      first.offer_price = Math.max(0, first.offer_price + remainder);
    } else {
      first.quantity -= 1;
      lineItems.splice(1, 0, { ...first, quantity: 1, offer_price: Math.max(0, first.offer_price + remainder) });
    }
  }

  return { lineItems, lineItemsTotal: targetProductPaise };
}

/**
 * One Click Checkout: Razorpay Magic Checkout handles mobile number,
 * OTP login, address and payment. Contact and address are filled in once paid.
 */
export async function placeOneClickOrder(raw: OneClickOrderInput, origin?: string): Promise<{ order: Order; gateway: GatewayStart }> {
  if (!isOneClickEnabled()) throw new OrderError('Express checkout is not available right now', 404);
  const mode = getGatewayMode();
  const phone = normalisePhone(str(raw?.phone, 20));
  if (phone && phone.length !== 10) {
    throw new OrderError('Enter a 10-digit mobile number');
  }
  const promoCode = str(raw?.promoCode, 30).toUpperCase() || undefined;
  const { items, totals } = await priceCart(raw.items, promoCode, 'standard', phone);

  const now = new Date();
  const order: Order = {
    id: `ord-${now.getTime().toString(36)}${randomBytes(3).toString('hex')}`,
    orderNumber: `RVN-${now.getFullYear()}-${randomBytes(3).toString('hex').toUpperCase()}`,
    date: now.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }),
    createdAt: now.toISOString(),
    customerName: 'Express checkout',
    customerEmail: '',
    customerPhone: phone,
    shippingAddress: { id: 'addr-1', fullName: '', phone, street: '', city: '', state: '', pincode: '', country: 'India' },
    items,
    subtotal: totals.subtotal,
    discount: totals.discount,
    promoCode,
    shippingFee: totals.shippingFee,
    shippingMethod: 'standard',
    total: totals.total,
    currency: 'INR',
    paymentMethod: 'UPI',
    paymentStatus: 'Pending',
    payment: { provider: mode, attempts: [] },
    fulfillmentStatus: 'Processing',
    estimatedDelivery: addDays(6),
    history: [{ at: now.toISOString(), label: 'Order created', note: 'Razorpay Magic Checkout' }],
    oneClick: true
  };
  return startPayment(order, origin);
}

export interface OrderContactDetails {
  name?: string;
  email?: string;
  contact?: string;
  shippingAddress?: RazorpayShippingAddress;
}

const isPlaceholderName = (name?: string) => !name || name.trim() === '' || name.trim() === 'Express checkout';

/** Backfills non-empty customer contact and delivery address onto an order without wiping existing values. */
export async function applyContactDetailsToOrder(
  order: Order,
  details: OrderContactDetails,
  eventLabel = 'Address received from Razorpay'
): Promise<Order> {
  const ship = details.shippingAddress;
  const rawPincode = str(ship?.zipcode, 6);
  const pincode = rawPincode || order.shippingAddress.pincode;
  const pin = pincodeInfo(pincode);

  const candidateName = str(ship?.name || details.name, 80);
  const name = !isPlaceholderName(candidateName) && isPlaceholderName(order.customerName)
    ? candidateName
    : (!isPlaceholderName(candidateName) ? candidateName : order.customerName);

  const candidateEmail = str(details.email, 120).toLowerCase();
  const email = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(candidateEmail) ? candidateEmail : order.customerEmail;

  const candidatePhone = normalisePhone(str(details.contact || ship?.contact, 20));
  const phone = candidatePhone.length >= 10 ? candidatePhone : order.customerPhone;

  const street = str(ship?.line1, 200) || order.shippingAddress.street;
  const apartment = str(ship?.line2, 120) || order.shippingAddress.apartment;
  const city = str(ship?.city, 80) || order.shippingAddress.city || pin?.city || '';
  const state = str(ship?.state, 80) || order.shippingAddress.state || pin?.state || '';
  const country = str(ship?.country, 60) || order.shippingAddress.country || 'India';
  const fullName = !isPlaceholderName(name) ? name : order.shippingAddress.fullName;

  const changed =
    name !== order.customerName ||
    email !== order.customerEmail ||
    phone !== order.customerPhone ||
    fullName !== order.shippingAddress.fullName ||
    street !== order.shippingAddress.street ||
    (apartment || '') !== (order.shippingAddress.apartment || '') ||
    city !== order.shippingAddress.city ||
    state !== order.shippingAddress.state ||
    pincode !== order.shippingAddress.pincode ||
    country !== order.shippingAddress.country;

  if (!changed) return order;

  const note = [
    !isPlaceholderName(name) ? name : '',
    [city, pincode].filter(Boolean).join(' ')
  ].filter(Boolean).join(' · ') || undefined;

  const updated = withEvent(
    {
      ...order,
      customerName: name,
      customerEmail: email,
      customerPhone: phone,
      shippingAddress: {
        ...order.shippingAddress,
        fullName,
        phone,
        street,
        apartment,
        city,
        state,
        pincode,
        country
      },
      ...(pin && rawPincode && { estimatedDelivery: addDays(pin.days + 2) })
    },
    { label: eventLabel, note }
  );
  await saveOrder(updated);
  return updated;
}

/** Copies the contact and delivery address captured by Razorpay Magic Checkout onto the order. */
export async function applyRazorpayOneClickDetails(
  order: Order,
  gatewayOrderId: string,
  paymentId?: string,
  fallback?: OrderContactDetails
): Promise<Order> {
  if (!order.oneClick) return order;
  const hasCompleteInfo =
    !isPlaceholderName(order.customerName) &&
    Boolean(order.customerPhone) &&
    Boolean(order.shippingAddress.street) &&
    Boolean(order.shippingAddress.pincode);
  if (hasCompleteInfo) return order;

  try {
    const [pay, ord] = await Promise.all([
      paymentId ? fetchPaymentDetails(paymentId) : Promise.resolve({} as Awaited<ReturnType<typeof fetchPaymentDetails>>),
      gatewayOrderId ? fetchOrderCustomerDetails(gatewayOrderId) : Promise.resolve({} as Awaited<ReturnType<typeof fetchOrderCustomerDetails>>)
    ]);
    const ship = mergeRazorpayAddress(pay.shippingAddress, ord.shippingAddress, fallback?.shippingAddress);
    return applyContactDetailsToOrder(order, {
      name: pay.customerName || ord.name || fallback?.name || ship?.name,
      email: pay.email || ord.email || fallback?.email,
      contact: pay.contact || ord.contact || fallback?.contact || ship?.contact,
      shippingAddress: ship
    });
  } catch (err) {
    console.error('[orders] razorpay one-click lookup failed', order.id, err);
    return order;
  }
}
