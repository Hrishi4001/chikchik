import { NextResponse } from 'next/server';
import { timingSafeEqual } from 'node:crypto';
import { CONSENT_VERSION } from '@/lib/consent';
import { geoFromHeaders, recordLead } from '@/lib/visitors.server';
import { verifyWebhookSignature } from '@/lib/payments/razorpay.server';
import { claimAbandonedReminder, parseMagicAbandoned, saveAbandonedCart, upsertAbandonedCart } from '@/lib/abandoned.server';
import { isEmailConfigured } from '@/lib/email.server';
import { sendAbandonedCartEmail } from '@/lib/emails/orderEmails.server';

export const runtime = 'nodejs';

const safeEqual = (a: string, b: string) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));

/**
 * Razorpay Magic Checkout — Abandoned Cart Webhook.
 * Dashboard → Magic Checkout → Setup & Settings → Platform Settings → Custom E-Commerce Platform →
 * Checkout Setup → "Enable the Abandoned webhook to track":
 *   https://<your-domain>/api/magic/abandoned?key=<MAGIC_ABANDONED_WEBHOOK_KEY>
 * Razorpay does not document a signature for this webhook, so the shared key in the URL authenticates it
 * (an X-Razorpay-Signature header, if present, is also accepted).
 */
export async function POST(request: Request) {
  const raw = await request.text();
  const expectedKey = process.env.MAGIC_ABANDONED_WEBHOOK_KEY?.trim();
  const key = new URL(request.url).searchParams.get('key') ?? '';
  const signature = request.headers.get('x-razorpay-signature');
  const authorised = !expectedKey || safeEqual(key, expectedKey) || Boolean(signature && verifyWebhookSignature(raw, signature));
  if (!authorised) return NextResponse.json({ ok: false }, { status: 401 });

  let body: Record<string, unknown>;
  try {
    body = JSON.parse(raw);
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid JSON' }, { status: 400 });
  }

  const parsed = parseMagicAbandoned(body);
  if (!parsed.phone && !parsed.email) return NextResponse.json({ ok: true, stored: false });

  let cart = await upsertAbandonedCart(parsed);
  console.info('[magic] abandoned', { id: cart.id, hasPhone: Boolean(cart.phone), hasEmail: Boolean(cart.email), items: cart.items.length });

  if (cart.phone) {
    await recordLead({
      phone: cart.phone,
      name: cart.name,
      source: 'magic_abandoned',
      whatsappOptIn: false,
      country: geoFromHeaders(request.headers).country,
      policyVersion: CONSENT_VERSION
    }).catch((err) => console.error('[magic] lead', err));
  }

  // Optional automatic reminder email, sent once per cart.
  if (
    process.env.ABANDONED_CART_EMAIL === 'true' &&
    isEmailConfigured() &&
    cart.email &&
    cart.status === 'open' &&
    !cart.reminderSentAt &&
    (await claimAbandonedReminder(cart.id))
  ) {
    try {
      await sendAbandonedCartEmail({ email: cart.email, name: cart.name, items: cart.items, total: cart.total, checkoutUrl: cart.checkoutUrl });
      cart = { ...cart, reminderSentAt: new Date().toISOString() };
      await saveAbandonedCart(cart);
    } catch (err) {
      console.error('[magic] abandoned reminder failed', cart.id, err);
    }
  }

  return NextResponse.json({ ok: true, stored: true });
}
