import { NextResponse } from 'next/server';
import { CONSENT_VERSION } from '@/lib/consent';
import { geoFromHeaders, recordLead } from '@/lib/visitors.server';

export const runtime = 'nodejs';

function normalisePhone(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const digits = raw.replace(/[^\d+]/g, '');
  const local = digits.replace(/^\+?91(?=\d{10}$)/, '').replace(/^0(?=\d{10}$)/, '');
  if (/^[6-9]\d{9}$/.test(local)) return `+91${local}`;
  if (/^\+\d{8,15}$/.test(digits)) return digits;
  return null;
}

/**
 * Razorpay Magic Checkout — Abandoned Cart Webhook.
 * Dashboard → Magic Checkout → Checkout Setup → Enable the Abandoned webhook to track:
 *   https://<your-domain>/api/magic/abandoned
 */
export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as {
    phone?: string;
    email?: string;
    cart_token?: string;
    token?: string;
    abandoned_checkout_url?: string;
    line_items?: Array<{ name?: string; quantity?: number }>;
  } | null;

  if (!body) {
    return NextResponse.json({ ok: false, error: 'Invalid JSON' }, { status: 400 });
  }

  const phone = normalisePhone(body.phone);
  console.info('[magic] abandoned', {
    hasPhone: Boolean(phone),
    hasEmail: Boolean(body.email),
    items: body.line_items?.length ?? 0,
    cartToken: body.cart_token || body.token
  });

  if (phone) {
    await recordLead({
      phone,
      source: 'magic_abandoned',
      whatsappOptIn: false,
      country: geoFromHeaders(request.headers).country,
      policyVersion: CONSENT_VERSION
    });
  }

  return NextResponse.json({ ok: true });
}
