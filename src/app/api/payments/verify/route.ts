import { upsertAbandonedCartFromOrder } from '@/lib/abandoned.server';
import { fetchPaymentMethod, getGatewayMode, signMockPayment, verifyPaymentSignature } from '@/lib/payments/razorpay.server';
import { applyRazorpayOneClickDetails, getOrder, markPaid, markPaymentFailed, saveOrder } from '@/lib/orders.server';
import { afterOrderPaid } from '@/lib/fulfillment.server';
import type { PaymentMethod } from '@/lib/types';

export const runtime = 'nodejs';

export async function POST(request: Request) {
  let body: { orderId?: string; gatewayOrderId?: string; paymentId?: string; signature?: string; mockOutcome?: 'success'; mockMethod?: PaymentMethod; failureReason?: string };
  try {
    body = await request.json();
  } catch {
    return Response.json({ verified: false, error: 'Invalid JSON body' }, { status: 400 });
  }

  const { orderId, gatewayOrderId, paymentId } = body;
  if (!orderId || !gatewayOrderId) {
    return Response.json({ verified: false, error: 'Missing payment identifiers' }, { status: 400 });
  }
  const order = await getOrder(orderId).catch(() => null);
  if (!order || !order.payment?.attempts.some((a) => a.gatewayOrderId === gatewayOrderId)) {
    return Response.json({ verified: false, error: 'Order not found' }, { status: 404 });
  }

  // Browser reports a failed/abandoned attempt so the admin sees it; never trusted to mark anything paid.
  if (body.failureReason) {
    const reason = body.failureReason.slice(0, 200);
    let failed = await markPaymentFailed(order, gatewayOrderId, reason, paymentId);
    if (failed.oneClick) {
      failed = await applyRazorpayOneClickDetails(failed, gatewayOrderId, paymentId);
    }
    const cart = await upsertAbandonedCartFromOrder(failed, {
      failureReason: reason,
      gatewayOrderId,
      source: 'checkout_failed'
    }).catch((err) => {
      console.error('[payments] failed checkout abandoned upsert failed', failed.id, err);
      return null;
    });
    if (cart && failed.abandonedCartId !== cart.id) {
      await saveOrder({ ...failed, abandonedCartId: cart.id });
    }
    return Response.json({ verified: false });
  }
  if (!paymentId) return Response.json({ verified: false, error: 'Missing payment identifiers' }, { status: 400 });

  let { signature } = body;
  // Mock gateway: the server plays Razorpay and signs the simulated payment itself.
  if (getGatewayMode() === 'mock' && body.mockOutcome === 'success' && gatewayOrderId.startsWith('order_mock_')) {
    signature = signMockPayment(gatewayOrderId, paymentId);
  }

  if (!signature || !verifyPaymentSignature(gatewayOrderId, paymentId, signature)) {
    return Response.json({ verified: false, error: 'Payment signature mismatch' }, { status: 400 });
  }

  const method = (await fetchPaymentMethod(paymentId)) || (getGatewayMode() === 'mock' ? body.mockMethod : undefined) || 'UPI';
  let updated = await markPaid(order, gatewayOrderId, paymentId, method);
  if (updated.oneClick) {
    updated = await applyRazorpayOneClickDetails(updated, gatewayOrderId, paymentId);
  }
  // Confirmation + admin emails, optional Delhivery auto-ship; never blocks the shopper on failure.
  updated = (await afterOrderPaid(updated.id).catch((err) => {
    console.error('[payments] afterOrderPaid failed', err);
    return null;
  })) ?? updated;
  return Response.json({ verified: true, paymentId, method, order: updated });
}
