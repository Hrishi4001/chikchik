import { createHash } from 'node:crypto';
import { kvGet, kvSet } from '@/lib/kv.server';

export const runtime = 'nodejs';

const MAX_SPINS = 3;
const WINDOW_MS = 24 * 60 * 60 * 1000;
const STORE = 'slot-spins';

interface SpinRecord {
  firstAt: number;
  used: number;
}

/** Spins are counted per network address, so a new browser or incognito window doesn't reset them. */
function visitorKey(h: Headers) {
  const ip = h.get('x-nf-client-connection-ip') || h.get('x-forwarded-for')?.split(',')[0].trim() || h.get('x-real-ip') || 'unknown';
  const salt = process.env.ADMIN_SESSION_SECRET || 'slot';
  return `s-${createHash('sha256').update(`${salt}:${ip}`).digest('hex').slice(0, 32)}`;
}

async function current(key: string): Promise<SpinRecord | null> {
  const rec = await kvGet<SpinRecord>(STORE, key).catch(() => null);
  return rec && Date.now() - rec.firstAt < WINDOW_MS ? rec : null;
}

const state = (rec: SpinRecord | null) => ({
  max: MAX_SPINS,
  used: Math.min(MAX_SPINS, rec?.used ?? 0),
  resetAt: rec ? rec.firstAt + WINDOW_MS : null
});

export async function GET(request: Request) {
  return Response.json(state(await current(visitorKey(request.headers))), { headers: { 'Cache-Control': 'no-store' } });
}

/** Uses one spin; 429 once all spins in the 24-hour window are gone. */
export async function POST(request: Request) {
  const key = visitorKey(request.headers);
  const rec = await current(key);
  if (rec && rec.used >= MAX_SPINS) return Response.json({ ok: false, ...state(rec) }, { status: 429 });
  const next: SpinRecord = rec ? { ...rec, used: rec.used + 1 } : { firstAt: Date.now(), used: 1 };
  await kvSet(STORE, key, next);
  return Response.json({ ok: true, ...state(next) }, { headers: { 'Cache-Control': 'no-store' } });
}
