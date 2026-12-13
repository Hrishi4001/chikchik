import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { SESSION_COOKIE, verifySessionToken } from '@/lib/auth';
import { getAbandonedCart, listAbandonedCarts, saveAbandonedCart, type AbandonedCart } from '@/lib/abandoned.server';
import { isEmailConfigured } from '@/lib/email.server';
import { sendAbandonedCartEmail } from '@/lib/emails/orderEmails.server';
import { syncAbandonedFromRazorpay } from '@/lib/abandonedSync.server';

export const runtime = 'nodejs';

async function authorised() {
  // Proxy already gates this route; re-check here since route handlers must not rely on proxy alone
  return verifySessionToken((await cookies()).get(SESSION_COOKIE)?.value);
}

export async function GET() {
  if (!(await authorised())) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  return NextResponse.json({ carts: await listAbandonedCarts(), emailConfigured: isEmailConfigured() });
}

/** Sync: pull unpaid Razorpay orders from the last 7 days into abandoned carts. */
export async function POST() {
  if (!(await authorised())) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  try {
    const result = await syncAbandonedFromRazorpay(7);
    return NextResponse.json({ result, carts: await listAbandonedCarts() });
  } catch (err) {
    console.error('[admin] abandoned sync failed', err);
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Sync failed' }, { status: 502 });
  }
}

type Action = 'email' | 'recovered' | 'dismissed' | 'open' | 'contacted';

export async function PATCH(request: Request) {
  if (!(await authorised())) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const { id, action } = ((await request.json().catch(() => ({}))) || {}) as { id?: string; action?: Action };
  if (!id || !action) return NextResponse.json({ error: 'id and action are required' }, { status: 400 });

  const cart = await getAbandonedCart(id);
  if (!cart) return NextResponse.json({ error: 'Cart not found' }, { status: 404 });
  const now = new Date().toISOString();
  let next: AbandonedCart;

  switch (action) {
    case 'email':
      if (!cart.email) return NextResponse.json({ error: 'This cart has no email address' }, { status: 400 });
      if (!isEmailConfigured()) return NextResponse.json({ error: 'Email is not configured (RESEND_API_KEY missing)' }, { status: 400 });
      try {
        await sendAbandonedCartEmail({ email: cart.email, name: cart.name, items: cart.items, total: cart.total, checkoutUrl: cart.checkoutUrl });
      } catch (err) {
        return NextResponse.json({ error: err instanceof Error ? err.message : 'Email failed' }, { status: 502 });
      }
      next = { ...cart, reminderSentAt: now };
      break;
    case 'contacted':
      next = { ...cart, contactedAt: now };
      break;
    case 'recovered':
      next = { ...cart, status: 'recovered', recoveredAt: now };
      break;
    case 'dismissed':
    case 'open':
      next = { ...cart, status: action };
      break;
    default:
      return NextResponse.json({ error: 'Unknown action' }, { status: 400 });
  }

  await saveAbandonedCart(next);
  return NextResponse.json({ cart: next });
}
