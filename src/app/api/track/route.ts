import { NextResponse, userAgent } from 'next/server';
import type { NextRequest } from 'next/server';
import { CONSENT_COOKIE, VISITOR_COOKIE, parseConsent } from '@/lib/consent';
import {
  BEHAVIOR_EVENT_TYPES,
  type BehaviorEventType,
  clientIp,
  recordBehaviorEvent,
  recordVisit,
  resolveGeo,
} from '@/lib/visitors.server';

export const runtime = 'nodejs';

const EVENT_TYPE_SET = new Set<string>(BEHAVIOR_EVENT_TYPES);

function cleanStr(v: unknown, maxLen: number): string | undefined {
  if (typeof v !== 'string') return undefined;
  const trimmed = v.trim();
  return trimmed ? trimmed.slice(0, maxLen) : undefined;
}

function cleanMeta(raw: unknown): Record<string, string | number | boolean> | undefined {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined;
  const out: Record<string, string | number | boolean> = {};
  let count = 0;
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (count >= 6) break;
    const key = k.trim().slice(0, 32);
    if (!key) continue;
    if (typeof v === 'string') {
      out[key] = v.trim().slice(0, 120);
      count++;
    } else if (typeof v === 'number' && Number.isFinite(v)) {
      out[key] = Math.round(v * 100) / 100;
      count++;
    } else if (typeof v === 'boolean') {
      out[key] = v;
      count++;
    }
  }
  return count > 0 ? out : undefined;
}

async function readBody(request: NextRequest): Promise<Record<string, unknown> | null> {
  try {
    const text = await request.text();
    if (!text) return null;
    const parsed = JSON.parse(text);
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

/** Records one page view or user behavior event. Persistent visitor id is only kept with analytics consent. */
export async function POST(request: NextRequest) {
  const ua = userAgent(request);
  if (ua.isBot || ua.browser.name?.includes('Headless')) return new NextResponse(null, { status: 204 });

  const body = await readBody(request);
  if (!body) return new NextResponse(null, { status: 204 });

  const rawPath = typeof body.path === 'string' ? body.path.slice(0, 200) : '';
  const pagePath = rawPath.split('?')[0];
  if (!pagePath.startsWith('/') || pagePath.startsWith('/admin')) return new NextResponse(null, { status: 204 });

  const sid = cleanStr(body.sid, 40);
  const ip = clientIp(request.headers);

  if (body.kind === 'event') {
    const eventType = typeof body.event === 'string' ? body.event : '';
    if (!EVENT_TYPE_SET.has(eventType)) return new NextResponse(null, { status: 204 });

    const label = cleanStr(body.label, 140);
    const value = typeof body.value === 'number' && Number.isFinite(body.value) ? Math.round(body.value * 100) / 100 : undefined;
    const meta = cleanMeta(body.meta);

    await recordBehaviorEvent({
      sid,
      type: eventType as BehaviorEventType,
      path: pagePath,
      label,
      value,
      meta,
      ip,
      ua: ua.ua,
    });
    return new NextResponse(null, { status: 204 });
  }

  let referrer: string | undefined;
  if (typeof body.referrer === 'string' && body.referrer) {
    try {
      const refHost = new URL(body.referrer).hostname.replace(/^www\./, '').toLowerCase();
      const rawSiteHost =
        request.headers.get('x-forwarded-host') ||
        request.headers.get('host') ||
        request.nextUrl.hostname;
      const siteHost = rawSiteHost.split(',')[0].trim().split(':')[0].replace(/^www\./, '').toLowerCase();
      if (refHost && refHost !== siteHost) referrer = refHost;
    } catch {}
  }

  const consent = parseConsent(request.cookies.get(CONSENT_COOKIE)?.value);
  const vid = consent?.analytics ? request.cookies.get(VISITOR_COOKIE)?.value?.slice(0, 64) : undefined;

  await recordVisit({
    ...(await resolveGeo(request.headers, ip)),
    sid,
    path: pagePath,
    vid,
    device: ua.device.type || 'desktop',
    browser: ua.browser.name,
    referrer,
    utmSource: cleanStr(body.utmSource, 64),
    utmMedium: cleanStr(body.utmMedium, 64),
    utmCampaign: cleanStr(body.utmCampaign, 80),
    ip,
    ua: ua.ua,
  });
  return new NextResponse(null, { status: 204 });
}
