import crypto from 'node:crypto';

/**
 * Razorpay server helpers.
 *
 * Live mode turns on automatically when RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET are set.
 * Without them the gateway runs in "mock" mode so the full checkout flow can be exercised locally.
 */

const RAZORPAY_API = 'https://api.razorpay.com/v1';

export type GatewayMode = 'razorpay' | 'mock';

function isRazorpayConfigured(): boolean {
  return Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET);
}

/** Magic Checkout (1-Click Checkout) must also be enabled on the Razorpay account before setting this. */
export function isRazorpayOneClickEnabled(): boolean {
  return isRazorpayConfigured() && process.env.RAZORPAY_ONE_CLICK === 'true';
}

export function getGatewayMode(): GatewayMode {
  return isRazorpayConfigured() ? 'razorpay' : 'mock';
}

function authHeader() {
  const token = Buffer.from(`${process.env.RAZORPAY_KEY_ID}:${process.env.RAZORPAY_KEY_SECRET}`).toString('base64');
  return `Basic ${token}`;
}

export interface RazorpayLineItem {
  sku: string;
  variant_id: string;
  name: string;
  description?: string;
  image_url?: string;
  price: number; // paise
  offer_price: number; // paise
  quantity: number;
}

export interface GatewayOrder {
  id: string;
  amount: number; // paise
  currency: 'INR';
  receipt: string;
}

export async function createGatewayOrder(
  amountInPaise: number,
  receipt: string,
  notes: Record<string, string> = {},
  oneClick?: { lineItems: RazorpayLineItem[]; lineItemsTotal: number }
): Promise<GatewayOrder> {
  if (getGatewayMode() === 'mock') {
    return { id: `order_mock_${crypto.randomBytes(7).toString('hex')}`, amount: amountInPaise, currency: 'INR', receipt };
  }

  const payload: Record<string, unknown> = {
    amount: amountInPaise,
    currency: 'INR',
    receipt,
    notes,
    ...(oneClick && {
      line_items_total: oneClick.lineItemsTotal,
      line_items: oneClick.lineItems
    })
  };

  const res = await fetch(`${RAZORPAY_API}/orders`, {
    method: 'POST',
    headers: { Authorization: authHeader(), 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
    cache: 'no-store'
  });
  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Razorpay order creation failed (${res.status}): ${body}`);
  }
  return res.json();
}

function safeEqualHex(a: string, b: string) {
  const ab = Buffer.from(a, 'utf8');
  const bb = Buffer.from(b, 'utf8');
  return ab.length === bb.length && crypto.timingSafeEqual(ab, bb);
}

/** Verifies the signature Razorpay Checkout returns to the browser after a successful payment. */
export function verifyPaymentSignature(gatewayOrderId: string, paymentId: string, signature: string): boolean {
  const secret = getGatewayMode() === 'mock' ? 'mock_secret' : process.env.RAZORPAY_KEY_SECRET!;
  const expected = crypto.createHmac('sha256', secret).update(`${gatewayOrderId}|${paymentId}`).digest('hex');
  return safeEqualHex(expected, signature);
}

/** Mock-mode only: produce the signature Razorpay would have produced. */
export function signMockPayment(gatewayOrderId: string, paymentId: string): string {
  return crypto.createHmac('sha256', 'mock_secret').update(`${gatewayOrderId}|${paymentId}`).digest('hex');
}

/** Verifies the X-Razorpay-Signature header on webhook deliveries. */
export function verifyWebhookSignature(rawBody: string, signature: string): boolean {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!secret) return false;
  const expected = crypto.createHmac('sha256', secret).update(rawBody).digest('hex');
  return safeEqualHex(expected, signature);
}

const METHOD_MAP: Record<string, 'UPI' | 'Card' | 'NetBanking' | 'Wallet'> = {
  upi: 'UPI',
  card: 'Card',
  netbanking: 'NetBanking',
  wallet: 'Wallet'
};

export interface RazorpayShippingAddress {
  name?: string;
  line1?: string;
  line2?: string;
  city?: string;
  state?: string;
  zipcode?: string;
  country?: string;
  contact?: string;
}

export interface RazorpayPaymentDetails {
  method?: 'UPI' | 'Card' | 'NetBanking' | 'Wallet';
  email?: string;
  contact?: string;
  customerName?: string;
  shippingAddress?: RazorpayShippingAddress;
}

/** Merges multiple Razorpay address objects, keeping the first non-empty value for each field. */
export function mergeRazorpayAddress(...sources: (RazorpayShippingAddress | undefined)[]): RazorpayShippingAddress | undefined {
  const keys: (keyof RazorpayShippingAddress)[] = ['name', 'line1', 'line2', 'city', 'state', 'zipcode', 'country', 'contact'];
  const merged: RazorpayShippingAddress = {};
  for (const key of keys) {
    for (const src of sources) {
      const val = src?.[key];
      if (typeof val === 'string' && val.trim()) {
        merged[key] = val.trim();
        break;
      }
    }
  }
  return Object.keys(merged).length > 0 ? merged : undefined;
}

/** Fetches the full Razorpay payment record (method, contact, email, and any Magic Checkout address). */
export async function fetchPaymentDetails(paymentId: string): Promise<RazorpayPaymentDetails> {
  if (getGatewayMode() === 'mock' || !paymentId) return {};
  const res = await fetch(`${RAZORPAY_API}/payments/${paymentId}`, {
    headers: { Authorization: authHeader() },
    cache: 'no-store'
  });
  if (!res.ok) return {};
  const payment = (await res.json()) as {
    method?: string;
    email?: string;
    contact?: string;
    notes?: Record<string, string>;
    customer_details?: {
      name?: string;
      email?: string;
      contact?: string;
      shipping_address?: RazorpayShippingAddress;
      billing_address?: RazorpayShippingAddress;
    };
  };
  const shippingAddress = mergeRazorpayAddress(
    payment.customer_details?.shipping_address,
    payment.customer_details?.billing_address
  );
  return {
    method: METHOD_MAP[payment.method as string],
    email: payment.customer_details?.email || payment.email,
    contact: payment.customer_details?.contact || payment.contact || shippingAddress?.contact,
    customerName: payment.customer_details?.name || shippingAddress?.name,
    shippingAddress
  };
}

/** Fetches the Razorpay order record to read customer_details / shipping_address captured by Magic Checkout. */
export async function fetchOrderCustomerDetails(gatewayOrderId: string): Promise<{
  name?: string;
  email?: string;
  contact?: string;
  shippingAddress?: RazorpayShippingAddress;
}> {
  if (getGatewayMode() === 'mock' || !gatewayOrderId) return {};
  const res = await fetch(`${RAZORPAY_API}/orders/${gatewayOrderId}`, {
    headers: { Authorization: authHeader() },
    cache: 'no-store'
  });
  if (!res.ok) return {};
  const order = (await res.json()) as {
    customer_details?: {
      name?: string;
      email?: string;
      contact?: string;
      shipping_address?: RazorpayShippingAddress;
      billing_address?: RazorpayShippingAddress;
    };
  };
  const shippingAddress = mergeRazorpayAddress(
    order.customer_details?.shipping_address,
    order.customer_details?.billing_address
  );
  return {
    name: order.customer_details?.name || shippingAddress?.name,
    email: order.customer_details?.email,
    contact: order.customer_details?.contact || shippingAddress?.contact,
    shippingAddress
  };
}

export interface RazorpayOrderSummary {
  id: string;
  amount: number; // paise
  status: 'created' | 'attempted' | 'paid';
  receipt?: string;
  notes?: Record<string, string> | unknown[];
  created_at: number; // unix seconds
}

/** Lists Razorpay orders created since `fromUnix` (newest first), up to `max`. */
export async function listGatewayOrders(fromUnix: number, max = 500): Promise<RazorpayOrderSummary[]> {
  if (getGatewayMode() === 'mock') return [];
  const out: RazorpayOrderSummary[] = [];
  for (let skip = 0; skip < max; skip += 100) {
    const res = await fetch(`${RAZORPAY_API}/orders?from=${fromUnix}&count=100&skip=${skip}`, {
      headers: { Authorization: authHeader() },
      cache: 'no-store'
    });
    if (!res.ok) throw new Error(`Razorpay order list failed (${res.status})`);
    const page = (await res.json()) as { items?: RazorpayOrderSummary[] };
    const items = page.items || [];
    out.push(...items);
    if (items.length < 100) break;
  }
  return out;
}

/** Looks up the method the customer actually used inside Razorpay Checkout. */
export async function fetchPaymentMethod(paymentId: string) {
  const details = await fetchPaymentDetails(paymentId);
  return details.method;
}
