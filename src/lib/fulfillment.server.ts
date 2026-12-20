import { kvClaim, kvDelete } from './kv.server';
import { getOrder, saveOrder } from './orders.server';
import { isEmailConfigured } from './email.server';
import { sendAdminOrderAlert, sendDeliveredEmail, sendOrderConfirmation, sendShippedEmail } from './emails/orderEmails.server';
import { createDelhiveryShipment, getDelhiveryConfig, type CreateShipmentOptions } from './shipping/delhivery.server';
import { markAbandonedCartRecovered } from './abandoned.server';
import type { Order, OrderEvent } from './types';

type NotificationKey = keyof NonNullable<Order['notifications']>;

const addEvent = (order: Order, event: Omit<OrderEvent, 'at'>): Order => ({
  ...order,
  history: [...(order.history || []), { ...event, at: new Date().toISOString() }]
});

const errMsg = (err: unknown) => (err instanceof Error ? err.message : String(err)).slice(0, 200);

/** Sends one notification at most once per order; failures land on the order timeline. */
async function notifyOnce(order: Order, key: NotificationKey, label: string, send: (o: Order) => Promise<unknown>, needsCustomerEmail = true): Promise<Order> {
  if (order.notifications?.[key] || !isEmailConfigured()) return order;
  if (needsCustomerEmail && !order.customerEmail) return order;
  if (!(await kvClaim('order-locks', `${order.id}-${key}`))) return order;
  try {
    await send(order);
    return addEvent({ ...order, notifications: { ...order.notifications, [key]: new Date().toISOString() } }, { label });
  } catch (err) {
    console.error('[fulfillment]', key, order.id, err);
    await kvDelete('order-locks', `${order.id}-${key}`).catch(() => undefined); // let the next trigger retry
    return addEvent(order, { label: `${label} — failed`, note: errMsg(err) });
  }
}

export const isAutoShipEnabled = () => process.env.DELHIVERY_AUTO_SHIP === 'true' && getDelhiveryConfig().configured;

/** Creates the Delhivery shipment and records it on the order (no save). */
export async function createShipmentForOrder(order: Order, opts: CreateShipmentOptions = {}): Promise<Order> {
  const created = await createDelhiveryShipment(order, opts);
  return addEvent(
    {
      ...order,
      courier: 'Delhivery',
      trackingNumber: created.waybill,
      fulfillmentStatus: order.fulfillmentStatus === 'Processing' ? 'Packing' : order.fulfillmentStatus,
      delhivery: {
        waybill: created.waybill,
        pickupLocation: created.pickupLocation,
        shippingMode: created.shippingMode,
        status: created.status,
        createdAt: new Date().toISOString()
      }
    },
    { label: 'Delhivery shipment created', note: `AWB ${created.waybill} · ${created.shippingMode} · Pickup: ${created.pickupLocation}` }
  );
}

/** Customer "shipped" email once an AWB exists. */
export async function notifyShipped(order: Order): Promise<Order> {
  if (!order.delhivery?.waybill && !order.trackingNumber) return order;
  const updated = await notifyOnce(order, 'shippedAt', 'Shipping email sent', sendShippedEmail);
  if (updated !== order) await saveOrder(updated);
  return updated;
}

/** Customer "delivered" email the first time tracking reports delivery. */
export async function notifyDelivered(order: Order): Promise<Order> {
  if (order.fulfillmentStatus !== 'Delivered') return order;
  const updated = await notifyOnce(order, 'deliveredAt', 'Delivery email sent', sendDeliveredEmail);
  if (updated !== order) await saveOrder(updated);
  return updated;
}

/**
 * Everything that happens once a payment is captured: confirmation email, admin alert,
 * optional automatic Delhivery shipment + shipped email, and abandoned-cart recovery.
 * Safe to call from both the browser verify call and the Razorpay webhook.
 */
export async function afterOrderPaid(orderId: string): Promise<Order | null> {
  let order = await getOrder(orderId);
  if (!order || order.paymentStatus !== 'Paid') return order;
  const start = order;

  order = await notifyOnce(order, 'confirmationAt', 'Order confirmation emailed', sendOrderConfirmation);

  let shipNote: string | undefined;
  const hasAddress = Boolean(order.shippingAddress.street && /^\d{6}$/.test(order.shippingAddress.pincode));
  if (isAutoShipEnabled() && !order.delhivery?.waybill && (await kvClaim('order-locks', `${order.id}-autoship`))) {
    if (!hasAddress) {
      shipNote = 'Auto-ship skipped: delivery address incomplete — create the shipment from admin.';
      order = addEvent(order, { label: 'Auto-ship skipped', note: 'Delivery address incomplete' });
    } else {
      try {
        order = await createShipmentForOrder(order);
      } catch (err) {
        console.error('[fulfillment] auto-ship failed', order.id, err);
        shipNote = `Auto-ship failed: ${errMsg(err)} — create the shipment from admin.`;
        order = addEvent(order, { label: 'Delhivery auto-ship failed', note: errMsg(err) });
      }
    }
  }

  order = await notifyOnce(order, 'adminAlertAt', 'Admin alert emailed', (o) => sendAdminOrderAlert(o, shipNote), false);
  if (order.delhivery?.waybill) order = await notifyOnce(order, 'shippedAt', 'Shipping email sent', sendShippedEmail);

  if (order !== start) await saveOrder(order);
  await markAbandonedCartRecovered({
    phone: order.customerPhone,
    email: order.customerEmail,
    orderId: order.id,
    orderNumber: order.orderNumber,
    gatewayOrderId: order.payment?.gatewayOrderId
  }).catch((err) => console.error('[fulfillment] abandoned recovery', err));
  return order;
}
