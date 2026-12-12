import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { SESSION_COOKIE, verifySessionToken } from '@/lib/auth';
import { getDelhiveryConfig } from '@/lib/shipping/delhivery.server';

export const runtime = 'nodejs';

export async function GET() {
  if (!(await verifySessionToken((await cookies()).get(SESSION_COOKIE)?.value))) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const cfg = getDelhiveryConfig();
  return NextResponse.json({
    configured: cfg.configured,
    env: cfg.env,
    pickupLocation: cfg.pickupLocation,
    originPincode: cfg.originPincode,
    pickupLocations: Array.from(new Set([cfg.pickupLocation, 'Home', 'THE BABY WORLD B2C'].filter(Boolean)))
  });
}
