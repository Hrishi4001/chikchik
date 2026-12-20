import { createHash } from 'node:crypto';
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { CONSENT_VERSION } from '@/lib/consent';
import { kvSet } from '@/lib/kv.server';

export const runtime = 'nodejs';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i;

export async function POST(request: NextRequest) {
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const email = String(body?.email ?? '').trim().toLowerCase().slice(0, 120);
  if (!EMAIL_RE.test(email)) {
    return NextResponse.json({ error: 'Enter a valid email address' }, { status: 400 });
  }

  const key = createHash('sha256').update(email).digest('hex').slice(0, 24);
  await kvSet('newsletter', key, {
    email,
    source: 'footer',
    policyVersion: CONSENT_VERSION,
    subscribedAt: new Date().toISOString(),
  });

  return NextResponse.json({ ok: true });
}
