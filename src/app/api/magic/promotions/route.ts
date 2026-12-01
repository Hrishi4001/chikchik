import { NextResponse } from 'next/server';
import { PROMO_CODES } from '@/lib/cartRewards';
import { listOrders } from '@/lib/orders.server';

export const runtime = 'nodejs';

function normaliseDigits(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw.replace(/\D/g, '').slice(-10);
}

/**
 * Razorpay Magic Checkout — Get Promotions API.
 * Dashboard → Magic Checkout → Checkout Setup → URL for get promotions:
 *   https://<your-domain>/api/magic/promotions
 */
export async function POST(request: Request) {
  const body = (await request.json().catch(() => ({}))) as {
    order_id?: string;
    contact?: string;
    email?: string;
  };

  const phone = normaliseDigits(body.contact);
  let hasPreviousOrder = false;
  if (phone.length === 10) {
    const orders = await listOrders();
    hasPreviousOrder = orders.some(
      (o) =>
        normaliseDigits(o.customerPhone) === phone &&
        (o.paymentStatus === 'Paid' || (o.paymentMethod === 'COD' && o.fulfillmentStatus !== 'Cancelled'))
    );
  }

  const promotions = Object.entries(PROMO_CODES)
    .filter(([, promo]) => !(promo.firstOrderOnly && hasPreviousOrder))
    .map(([code, promo]) => ({
      code,
      summary: `${Math.round(promo.pct * 100)}% off`,
      description: promo.message
    }));

  return NextResponse.json({ promotions });
}
