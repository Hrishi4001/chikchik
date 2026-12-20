import { upsertAbandonedCartFromOrder } from '@/lib/abandoned.server';
import { fetchPaymentMethod, mergeRazorpayAddress, verifyWebhookSignature, type RazorpayShippingAddress } from '@/lib/payments/razorpay.server';
import { afterOrderPaid } from '@/lib/fulfillment.server';
import { applyRazorpayOneClickDetails, findOrderByGatewayOrNote, markPaid, markPaymentFailed, saveOrder, type OrderContactDetails } from '@/lib/orders.server';

export const runtime = 'nodejs';

interface WebhookCustomerDetails {
  name?: string;
  email?: string;
  contact?: string;
  shipping_address?: RazorpayShippingAddress;
  billing_address?: RazorpayShippingAddress;
}

/**
 * Razorpay webhook endpoint (configure in Dashboard → Webhooks, set RAZORPAY_WEBHOOK_SECRET).
 * Webhooks are the source of truth for payment.captured / payment.failed / order.paid / refund.processed,
 * covering cases where the customer closes the browser before the client-side verify call.
 */
export async function POST(request: Request) {
  const raw = await request.text();
  const signature = request.headers.get('x-razorpay-signature') ?? '';

  if (!verifyWebhookSignature(raw, signature)) {
    return Response.json({ ok: false }, { status: 401 });
  }

  const event = JSON.parse(raw) as {
    event: string;
    payload?: {
      payment?: {
        entity?: {
          id: string;
          order_id: string;
          status: string;
          error_description?: string;
          email?: string;
          contact?: string;
          notes?: Record<string, string>;
          customer_details?: WebhookCustomerDetails;
        };
      };
      order?: {
        entity?: {
          id: string;
          status: string;
          notes?: Record<string, string>;
          customer_details?: WebhookCustomerDetails;
        };
      };
      refund?: { entity?: { amount: number } };
    };
  };
  const payment = event.payload?.payment?.entity;
  const rpOrder = event.payload?.order?.entity;
  const gatewayOrderId = payment?.order_id || rpOrder?.id;
  const noteOrderId = payment?.notes?.order_id || rpOrder?.notes?.order_id;
  console.info('[payments] webhook', event.event, gatewayOrderId, payment?.id, payment?.status || rpOrder?.status);
  if (!gatewayOrderId) return Response.json({ ok: true });

  const order = await findOrderByGatewayOrNote(gatewayOrderId, noteOrderId);
  if (!order) return Response.json({ ok: true });

  const mergedAddress = mergeRazorpayAddress(
    payment?.customer_details?.shipping_address,
    rpOrder?.customer_details?.shipping_address,
    payment?.customer_details?.billing_address,
    rpOrder?.customer_details?.billing_address
  );
  const webhookContact: OrderContactDetails = {
    name: payment?.customer_details?.name || rpOrder?.customer_details?.name || mergedAddress?.name,
    email: payment?.customer_details?.email || rpOrder?.customer_details?.email || payment?.email,
    contact: payment?.customer_details?.contact || rpOrder?.customer_details?.contact || payment?.contact || mergedAddress?.contact,
    shippingAddress: mergedAddress
  };

  if (event.event === 'payment.captured' || event.event === 'order.paid') {
    const paymentId = payment?.id || order.payment?.gatewayPaymentId || '';
    const method = (paymentId ? await fetchPaymentMethod(paymentId) : undefined) || 'UPI';
    const paid = paymentId ? await markPaid(order, gatewayOrderId, paymentId, method) : order;
    if (paid.oneClick) await applyRazorpayOneClickDetails(paid, gatewayOrderId, paymentId || undefined, webhookContact);
    // Covers shoppers who closed the browser before /api/payments/verify ran.
    await afterOrderPaid(order.id).catch((err) => console.error('[payments] webhook afterOrderPaid failed', err));
  } else if (event.event === 'payment.failed') {
    const reason = payment?.error_description || 'Payment failed';
    let failed = await markPaymentFailed(order, gatewayOrderId, reason, payment?.id);
    if (failed.oneClick) {
      failed = await applyRazorpayOneClickDetails(failed, gatewayOrderId, payment?.id, webhookContact);
    }
    const cart = await upsertAbandonedCartFromOrder(failed, {
      failureReason: reason,
      gatewayOrderId,
      source: 'checkout_failed'
    }).catch((err) => {
      console.error('[payments] webhook abandoned upsert failed', failed.id, err);
      return null;
    });
    if (cart && failed.abandonedCartId !== cart.id) {
      await saveOrder({ ...failed, abandonedCartId: cart.id });
    }
  } else if (event.event === 'refund.processed' && order.paymentStatus !== 'Refunded') {
    const at = new Date().toISOString();
    await saveOrder({
      ...order,
      paymentStatus: 'Refunded',
      payment: { ...order.payment!, refundedAt: at, refundAmount: (event.payload?.refund?.entity?.amount ?? order.total * 100) / 100 },
      history: [...(order.history || []), { at, label: 'Refund processed' }]
    });
  }
  return Response.json({ ok: true });
}
