import { NextResponse } from 'next/server';
import { PROMO_CODES } from '@/lib/cartRewards';
import { findOrderByGatewayId, listOrders } from '@/lib/orders.server';

export const runtime = 'nodejs';

function normaliseDigits(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw.replace(/\D/g, '').slice(-10);
}

/**
 * Razorpay Magic Checkout — Apply Promotions API.
 * Dashboard → Magic Checkout → Checkout Setup → URL for apply promotions:
 *   https://<your-domain>/api/magic/apply-promotion
 */
export async function POST(request: Request) {
  const body = (await request.json().catch(() => ({}))) as {
    order_id?: string;
    contact?: string;
    email?: string;
    code?: string;
  };

  const code = typeof body.code === 'string' ? body.code.trim().toUpperCase() : '';
  const promo = code ? PROMO_CODES[code] : undefined;
  if (!promo) {
    return NextResponse.json(
      {
        failure_code: 'INVALID_COUPON',
        failure_reason: code ? `"${code}" isn't a valid promo code` : 'Enter a promo code'
      },
      { status: 400 }
    );
  }

  const phone = normaliseDigits(body.contact);
  if (promo.firstOrderOnly && phone.length === 10) {
    const orders = await listOrders();
    const previous = orders.some(
      (o) =>
        normaliseDigits(o.customerPhone) === phone &&
        (o.paymentStatus === 'Paid' || (o.paymentMethod === 'COD' && o.fulfillmentStatus !== 'Cancelled'))
    );
    if (previous) {
      return NextResponse.json(
        {
          failure_code: 'INVALID_COUPON',
          failure_reason: `${code} is for first orders only`
        },
        { status: 400 }
      );
    }
  }

  const orderId = typeof body.order_id === 'string' ? body.order_id : '';
  const order = orderId ? await findOrderByGatewayId(orderId) : undefined;

  if (order) {
    const discountInr = Math.round(order.subtotal * promo.pct);
    return NextResponse.json({
      promotion: {
        reference_id: code,
        type: 'offer',
        code,
        value: discountInr * 100,
        value_type: 'fixed_amount',
        description: promo.message
      }
    });
  }

  return NextResponse.json({
    promotion: {
      reference_id: code,
      type: 'offer',
      code,
      value: Math.round(promo.pct * 100),
      value_type: 'percentage',
      description: promo.message
    }
  });
}
