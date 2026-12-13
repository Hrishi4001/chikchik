import { createHash, randomBytes } from 'node:crypto';
import { kvGet, kvSet } from './kv.server';

/**
 * Visitor analytics, cookie consents and phone leads, kept in the shared KV store
 * (Netlify Blobs in production). Visits are sharded by month so each page view rewrites one small blob.
 */
const STORE = 'visitors';
const RETENTION_DAYS = 180;
const MAX_VISITS_PER_MONTH = 50000;
const MAX_EVENTS_PER_MONTH = 100000;

export const BEHAVIOR_EVENT_TYPES = [
  'page_leave',
  'product_view',
  'quick_view',
  'add_to_cart',
  'remove_from_cart',
  'wishlist_add',
  'wishlist_remove',
  'search',
  'promo_apply',
  'begin_checkout',
  'purchase',
  'slot_spin',
  'custom_design_submit',
  'phone_lead',
] as const;

export type BehaviorEventType = (typeof BEHAVIOR_EVENT_TYPES)[number];

export interface Visit {
  t: number;
  /** Daily-rotating hash of IP + user agent; cannot be reversed or linked across days. */
  vh: string;
  /** Per-tab session id (sessionStorage) for grouping a visitor's journey. */
  sid?: string;
  /** Persistent visitor id, only present when analytics cookies were accepted. */
  vid?: string;
  path: string;
  country: string;
  region?: string;
  city?: string;
  device: string;
  browser?: string;
  referrer?: string;
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;
}

export interface BehaviorEvent {
  t: number;
  vh: string;
  sid?: string;
  type: BehaviorEventType;
  path: string;
  label?: string;
  value?: number;
  meta?: Record<string, string | number | boolean>;
}

export interface ConsentRecord {
  t: number;
  id: string;
  analytics: boolean;
  marketing: boolean;
  country: string;
}

export interface Lead {
  id: string;
  t: number;
  phone: string;
  name?: string;
  source: string;
  /** False when the visitor submitted their number without ticking the ping/marketing box. */
  marketingOptIn?: boolean;
  whatsappOptIn: boolean;
  country: string;
  policyVersion: string;
}

interface Db {
  salt: { day: string; value: string };
  visits: Visit[];
  events: BehaviorEvent[];
  consents: ConsentRecord[];
  leads: Lead[];
}

const monthStamp = (t: number) => new Date(t).toISOString().slice(0, 7);
const visitMonthKey = (t: number) => `visits-${monthStamp(t)}`;
const eventMonthKey = (t: number) => `events-${monthStamp(t)}`;

function retainedMonthStamps() {
  const stamps = new Set<string>();
  for (let t = Date.now() - RETENTION_DAYS * 86400000; t <= Date.now() + 86400000; t += 15 * 86400000) stamps.add(monthStamp(t));
  stamps.add(monthStamp(Date.now()));
  return [...stamps];
}

let queue: Promise<unknown> = Promise.resolve();

/** Serialise writes within this instance so concurrent requests don't clobber each other. */
function serial<T>(fn: () => Promise<T>): Promise<T> {
  const run = queue.then(fn);
  queue = run.catch(() => undefined);
  return run;
}

export async function readDb(): Promise<Db> {
  const cutoff = Date.now() - RETENTION_DAYS * 86400000;
  const stamps = retainedMonthStamps();
  const [salt, consents, leads, visitMonths, eventMonths] = await Promise.all([
    kvGet<Db['salt']>(STORE, 'salt'),
    kvGet<ConsentRecord[]>(STORE, 'consents'),
    kvGet<Lead[]>(STORE, 'leads'),
    Promise.all(stamps.map((s) => kvGet<Visit[]>(STORE, `visits-${s}`))),
    Promise.all(stamps.map((s) => kvGet<BehaviorEvent[]>(STORE, `events-${s}`)))
  ]);
  return {
    salt: salt ?? { day: '', value: '' },
    visits: visitMonths.flatMap((m) => m ?? []).filter((v) => v.t > cutoff).sort((a, b) => a.t - b.t),
    events: eventMonths.flatMap((m) => m ?? []).filter((e) => e.t > cutoff).sort((a, b) => a.t - b.t),
    consents: consents ?? [],
    leads: leads ?? []
  };
}

async function dailySalt() {
  const day = new Date().toISOString().slice(0, 10);
  const salt = await kvGet<Db['salt']>(STORE, 'salt');
  if (salt?.day === day) return salt.value;
  const fresh = { day, value: randomBytes(16).toString('hex') };
  await kvSet(STORE, 'salt', fresh);
  return fresh.value;
}

async function computeVisitorHash(ip: string, ua: string) {
  return createHash('sha256').update(`${await dailySalt()}|${ip}|${ua}`).digest('hex').slice(0, 16);
}

export function recordVisit(v: Omit<Visit, 'vh' | 't'> & { ip: string; ua: string }) {
  const { ip, ua, ...rest } = v;
  return serial(async () => {
    const vh = await computeVisitorHash(ip, ua);
    const key = visitMonthKey(Date.now());
    const visits = (await kvGet<Visit[]>(STORE, key)) ?? [];
    visits.push({ ...rest, vh, t: Date.now() });
    await kvSet(STORE, key, visits.slice(-MAX_VISITS_PER_MONTH));
  });
}

export function recordBehaviorEvent(e: Omit<BehaviorEvent, 'vh' | 't'> & { ip: string; ua: string }) {
  const { ip, ua, ...rest } = e;
  return serial(async () => {
    const vh = await computeVisitorHash(ip, ua);
    const key = eventMonthKey(Date.now());
    const events = (await kvGet<BehaviorEvent[]>(STORE, key)) ?? [];
    events.push({ ...rest, vh, t: Date.now() });
    await kvSet(STORE, key, events.slice(-MAX_EVENTS_PER_MONTH));
  });
}

export function recordConsent(c: Omit<ConsentRecord, 't'>) {
  return serial(async () => {
    const cutoff = Date.now() - RETENTION_DAYS * 86400000;
    const consents = ((await kvGet<ConsentRecord[]>(STORE, 'consents')) ?? []).filter((x) => x.t > cutoff);
    consents.push({ ...c, t: Date.now() });
    await kvSet(STORE, 'consents', consents);
  });
}

export function recordLead(l: Omit<Lead, 'id' | 't'>) {
  return serial(async () => {
    const leads = (await kvGet<Lead[]>(STORE, 'leads')) ?? [];
    let lead = leads.find((x) => x.phone === l.phone);
    if (lead) Object.assign(lead, l, { t: Date.now() });
    else {
      lead = { ...l, id: randomBytes(6).toString('hex'), t: Date.now() };
      leads.push(lead);
    }
    await kvSet(STORE, 'leads', leads);
    return lead;
  });
}

export function deleteLead(id: string) {
  return serial(async () => {
    const leads = (await kvGet<Lead[]>(STORE, 'leads')) ?? [];
    const kept = leads.filter((l) => l.id !== id);
    await kvSet(STORE, 'leads', kept);
    return kept.length !== leads.length;
  });
}

/** Location comes from CDN/proxy headers when present, with a cached IP-geo fallback for self-hosted servers. */
export function geoFromHeaders(h: Headers) {
  const decode = (s: string | null) => {
    if (!s) return undefined;
    try {
      return decodeURIComponent(s);
    } catch {
      return s;
    }
  };
  let nfCountry = '';
  let nfRegion: string | undefined;
  let nfCity: string | undefined;
  const nfGeo = h.get('x-nf-geo');
  if (nfGeo) {
    try {
      const parsed = JSON.parse(Buffer.from(nfGeo, 'base64').toString('utf8')) as {
        country?: { code?: string };
        subdivision?: { name?: string; code?: string };
        city?: string;
      };
      nfCountry = parsed.country?.code || '';
      nfRegion = parsed.subdivision?.name || parsed.subdivision?.code || undefined;
      nfCity = parsed.city || undefined;
    } catch {}
  }
  const country =
    nfCountry ||
    h.get('x-country') ||
    h.get('x-geo-country') ||
    h.get('x-vercel-ip-country') ||
    h.get('cf-ipcountry') ||
    '';
  return {
    country: /^[A-Za-z]{2}$/.test(country) && country.toUpperCase() !== 'XX' ? country.toUpperCase() : 'Unknown',
    region: nfRegion || decode(h.get('x-geo-region') || h.get('x-vercel-ip-country-region') || h.get('cf-region')),
    city: nfCity || decode(h.get('x-geo-city') || h.get('x-vercel-ip-city') || h.get('cf-ipcity')),
  };
}

interface GeoResult {
  country: string;
  region?: string;
  city?: string;
}

const geoCache = new Map<string, { value: GeoResult; expiresAt: number }>();

function isPrivateIp(ip: string): boolean {
  if (!ip || ip === 'unknown') return true;
  const clean = ip.replace(/^::ffff:/, '');
  return (
    clean === '127.0.0.1' ||
    clean === '::1' ||
    clean.startsWith('10.') ||
    clean.startsWith('192.168.') ||
    /^172\.(1[6-9]|2\d|3[01])\./.test(clean) ||
    clean.startsWith('fc') ||
    clean.startsWith('fd')
  );
}

/** Resolves visitor geo from headers first, then a fast cached IP lookup when self-hosted (e.g. nginx). */
export async function resolveGeo(h: Headers, ip: string): Promise<GeoResult> {
  const fromHeaders = geoFromHeaders(h);
  if (fromHeaders.country !== 'Unknown') return fromHeaders;
  if (isPrivateIp(ip)) return fromHeaders;

  const now = Date.now();
  const cached = geoCache.get(ip);
  if (cached && cached.expiresAt > now) return cached.value;

  try {
    const res = await fetch(`https://ipwho.is/${encodeURIComponent(ip)}?fields=success,country_code,region,city`, {
      signal: AbortSignal.timeout(700),
    });
    if (res.ok) {
      const data = (await res.json()) as { success?: boolean; country_code?: string; region?: string; city?: string };
      if (data.success && data.country_code && /^[A-Za-z]{2}$/.test(data.country_code)) {
        const value: GeoResult = {
          country: data.country_code.toUpperCase(),
          region: data.region || undefined,
          city: data.city || undefined,
        };
        if (geoCache.size > 5000) geoCache.clear();
        geoCache.set(ip, { value, expiresAt: now + 24 * 3600 * 1000 });
        return value;
      }
    }
  } catch {
    // Fall back to Unknown if geo lookup times out or fails
  }
  return fromHeaders;
}

export function clientIp(h: Headers) {
  return h.get('x-forwarded-for')?.split(',')[0].trim() || h.get('x-real-ip') || 'unknown';
}
