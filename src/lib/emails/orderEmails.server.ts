import { LEGAL } from '../legal';
import { escapeHtml as esc, sendEmail } from '../email.server';
import type { Order } from '../types';

const ACCENT = '#EA5B29';
const inr = (n: number) => `₹${n.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;

export const siteUrl = () => (process.env.SITE_URL?.trim() || `https://${LEGAL.website}`).replace(/\/$/, '');

/** Admin recipients for new-order alerts (comma separated). */
export const adminRecipients = () =>
  (process.env.ORDER_ALERT_EMAIL?.trim() || process.env.ADMIN_EMAIL?.trim() || LEGAL.email)
    .split(',')
    .map((a) => a.trim())
    .filter(Boolean);

function layout(title: string, body: string) {
  return `<!DOCTYPE html><html><body style="margin:0;background:#f6f3ee;padding:24px 12px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#18181b;line-height:1.5">
<div style="max-width:560px;margin:0 auto;background:#fff;border:1px solid #e7e1d8">
  <div style="padding:20px 24px;border-bottom:3px solid ${ACCENT}"><strong style="font-size:20px;letter-spacing:.02em">${esc(LEGAL.brand)}</strong></div>
  <div style="padding:24px">
    <h1 style="margin:0 0 12px;font-size:20px">${esc(title)}</h1>
    ${body}
  </div>
  <div style="padding:16px 24px;background:#faf8f5;font-size:12px;color:#71717a">
    Questions? Reply to this email or WhatsApp us at ${esc(LEGAL.whatsapp)}.<br>${esc(LEGAL.website)}
  </div>
</div></body></html>`;
}

const button = (href: string, label: string) =>
  `<p style="margin:20px 0"><a href="${esc(href)}" style="display:inline-block;background:${ACCENT};color:#fff;text-decoration:none;padding:12px 22px;font-weight:600">${esc(label)}</a></p>`;

function itemsTable(order: Order) {
  const rows = order.items
    .map(
      (i) => `<tr>
  <td style="padding:8px 0;border-bottom:1px solid #eee">${esc(i.productTitle)}<br><span style="color:#71717a;font-size:12px">Size ${esc(String(i.size))} · Qty ${i.quantity}</span></td>
  <td style="padding:8px 0;border-bottom:1px solid #eee;text-align:right;white-space:nowrap">${inr(i.price * i.quantity)}</td></tr>`
    )
    .join('');
  const line = (label: string, value: string, bold = false) =>
    `<tr><td style="padding:4px 0;${bold ? 'font-weight:700' : 'color:#52525b'}">${label}</td><td style="padding:4px 0;text-align:right;${bold ? 'font-weight:700' : ''}">${value}</td></tr>`;
  return `<table style="width:100%;border-collapse:collapse;font-size:14px;margin:16px 0">${rows}
${line('Subtotal', inr(order.subtotal))}
${order.discount ? line(`Discount${order.promoCode ? ` (${esc(order.promoCode)})` : ''}`, `−${inr(order.discount)}`) : ''}
${line('Shipping', order.shippingFee ? inr(order.shippingFee) : 'Free')}
${line('Total paid', inr(order.total), true)}</table>`;
}

function addressBlock(order: Order) {
  const a = order.shippingAddress;
  if (!a.street) return '';
  return `<p style="margin:0 0 4px;font-weight:600;font-size:14px">Delivering to</p>
<p style="margin:0;font-size:14px;color:#52525b">${esc(a.fullName)}<br>${esc(a.street)}${a.apartment ? `, ${esc(a.apartment)}` : ''}<br>${esc(a.city)}, ${esc(a.state)} ${esc(a.pincode)}<br>${esc(a.phone)}</p>`;
}

const itemsText = (order: Order) =>
  order.items.map((i) => `- ${i.productTitle} (Size ${i.size}) x${i.quantity}: ${inr(i.price * i.quantity)}`).join('\n');

export function sendOrderConfirmation(order: Order) {
  const url = `${siteUrl()}/order-success/${order.id}`;
  return sendEmail({
    to: order.customerEmail,
    replyTo: LEGAL.email,
    subject: `Order confirmed — ${order.orderNumber}`,
    html: layout(
      `Thanks${order.customerName && order.customerName !== 'Express checkout' ? `, ${order.customerName.split(' ')[0]}` : ''}! Your order is confirmed.`,
      `<p style="margin:0;font-size:14px;color:#52525b">Order <strong>${esc(order.orderNumber)}</strong> · Estimated delivery ${esc(order.estimatedDelivery)}</p>
${itemsTable(order)}${addressBlock(order)}
<p style="font-size:14px;color:#52525b">We'll email you the tracking number as soon as it ships.</p>${button(url, 'View your order')}`
    ),
    text: `Your ${LEGAL.brand} order ${order.orderNumber} is confirmed.\n\n${itemsText(order)}\nTotal paid: ${inr(order.total)}\nEstimated delivery: ${order.estimatedDelivery}\n\nView order: ${url}`
  });
}

export function sendAdminOrderAlert(order: Order, note?: string) {
  const url = `${siteUrl()}/admin/orders/${order.id}`;
  return sendEmail({
    to: adminRecipients(),
    ...(order.customerEmail && { replyTo: order.customerEmail }),
    subject: `New order ${order.orderNumber} — ${inr(order.total)}`,
    html: layout(
      `New paid order ${order.orderNumber}`,
      `<p style="margin:0;font-size:14px">${esc(order.customerName)} · ${esc(order.customerPhone)}${order.customerEmail ? ` · ${esc(order.customerEmail)}` : ''}<br>
${esc(order.paymentMethod)} · ${esc(order.payment?.gatewayPaymentId || '')}${order.oneClick ? ' · Magic Checkout' : ''}</p>
${itemsTable(order)}${addressBlock(order)}${note ? `<p style="font-size:14px;color:#B3261E">${esc(note)}</p>` : ''}${button(url, 'Open in admin')}`
    ),
    text: `New order ${order.orderNumber} (${inr(order.total)})\n${order.customerName} ${order.customerPhone} ${order.customerEmail}\n\n${itemsText(order)}\n${note ? `\n${note}\n` : ''}\n${url}`
  });
}

export function sendShippedEmail(order: Order) {
  const awb = order.delhivery?.waybill || order.trackingNumber || '';
  const url = `${siteUrl()}/order-success/${order.id}`;
  const trackUrl = `https://www.delhivery.com/track-v2/package/${encodeURIComponent(awb)}`;
  return sendEmail({
    to: order.customerEmail,
    replyTo: LEGAL.email,
    subject: `Your order ${order.orderNumber} is on its way`,
    html: layout(
      'Your order has shipped',
      `<p style="margin:0;font-size:14px;color:#52525b">Order <strong>${esc(order.orderNumber)}</strong> is with ${esc(order.courier || 'Delhivery')}.<br>Tracking number (AWB): <strong>${esc(awb)}</strong></p>
${button(trackUrl, 'Track shipment')}${addressBlock(order)}<p style="font-size:13px;color:#71717a"><a href="${esc(url)}" style="color:#52525b">Order details</a></p>`
    ),
    text: `Your ${LEGAL.brand} order ${order.orderNumber} has shipped with ${order.courier || 'Delhivery'}.\nAWB: ${awb}\nTrack: ${trackUrl}\nOrder: ${url}`
  });
}

export function sendDeliveredEmail(order: Order) {
  const url = `${siteUrl()}/order-success/${order.id}`;
  return sendEmail({
    to: order.customerEmail,
    replyTo: LEGAL.email,
    subject: `Delivered — ${order.orderNumber}`,
    html: layout(
      'Your order was delivered',
      `<p style="font-size:14px;color:#52525b">Order <strong>${esc(order.orderNumber)}</strong> has been delivered. We hope you love it!</p>
<p style="font-size:14px;color:#52525b">Something not right? You can request a return or exchange within ${LEGAL.returnWindowDays} days of delivery — just reply to this email.</p>${button(url, 'View order')}`
    ),
    text: `Your ${LEGAL.brand} order ${order.orderNumber} was delivered. Returns/exchanges within ${LEGAL.returnWindowDays} days — reply to this email.\n${url}`
  });
}

export function sendAbandonedCartEmail(cart: {
  email: string;
  name?: string;
  items: { name: string; quantity: number; price?: number; imageUrl?: string }[];
  total?: number;
  checkoutUrl?: string;
}) {
  const url = cart.checkoutUrl || `${siteUrl()}/cart`;
  const rows = cart.items
    .map(
      (i) => `<tr>${i.imageUrl ? `<td style="padding:6px 8px 6px 0;width:56px"><img src="${esc(i.imageUrl)}" width="56" alt="" style="display:block"></td>` : ''}
<td style="padding:6px 0;font-size:14px">${esc(i.name)} × ${i.quantity}</td><td style="padding:6px 0;text-align:right;font-size:14px">${i.price ? inr(i.price * i.quantity) : ''}</td></tr>`
    )
    .join('');
  return sendEmail({
    to: cart.email,
    replyTo: LEGAL.email,
    subject: 'You left something in your bag',
    html: layout(
      `${cart.name ? `${cart.name.split(' ')[0]}, your` : 'Your'} bag is waiting`,
      `<p style="font-size:14px;color:#52525b">You were almost done! Your items are saved — complete checkout before they sell out.</p>
<table style="width:100%;border-collapse:collapse;margin:12px 0">${rows}</table>${cart.total ? `<p style="font-size:14px"><strong>Total: ${inr(cart.total)}</strong></p>` : ''}${button(url, 'Complete my order')}`
    ),
    text: `Your ${LEGAL.brand} bag is waiting:\n${cart.items.map((i) => `- ${i.name} x${i.quantity}`).join('\n')}\n\nComplete your order: ${url}`
  });
}
