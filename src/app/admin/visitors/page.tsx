'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  ChevronDown,
  ChevronRight,
  Clock,
  Download,
  Eye,
  MessageCircle,
  MousePointerClick,
  ShoppingCart,
  Trash2,
  Users,
} from 'lucide-react';
import { BarList, Badge, ColumnChart, PageHeader, Segmented, StatTile } from '@/components/admin/ui';
import { useAdminDateRange } from '@/components/admin/DateRangeFilter';
import { downloadCsv, formatDateTime, groupSum, inDateRange, inr, pctChange, toLocalDateKey } from '@/lib/admin';
import type { BehaviorEventType } from '@/lib/behavior';
import { buildWhatsAppSendUrl } from '@/lib/whatsappTemplates';
import styles from '../admin.module.css';

type Tab = 'overview' | 'behaviors' | 'journeys' | 'leads';
type SessionFilter = 'all' | 'high_intent' | 'purchased' | 'engaged' | 'bounced';

interface Visit {
  t: number;
  vh: string;
  sid?: string;
  returning: boolean;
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

interface BehaviorEvent {
  t: number;
  vh: string;
  sid?: string;
  type: BehaviorEventType;
  path: string;
  label?: string;
  value?: number;
  meta?: Record<string, string | number | boolean>;
}

interface ConsentRecord {
  t: number;
  analytics: boolean;
  marketing: boolean;
  country: string;
}

interface Lead {
  id: string;
  t: number;
  phone: string;
  name?: string;
  source: string;
  marketingOptIn?: boolean;
  whatsappOptIn: boolean;
  country: string;
  policyVersion: string;
}

interface Data {
  visits: Visit[];
  events: BehaviorEvent[];
  consents: ConsentRecord[];
  leads: Lead[];
}

interface JourneyStep {
  t: number;
  kind: 'visit' | 'event';
  title: string;
  detail?: string;
  tone: 'neutral' | 'action' | 'conversion';
}

interface VisitorSession {
  id: string;
  startedAt: number;
  lastAt: number;
  country: string;
  region?: string;
  city?: string;
  device: string;
  browser: string;
  source: string;
  returning: boolean;
  pageCount: number;
  entryPath: string;
  exitPath: string;
  totalDurationSec: number;
  maxScroll: number;
  viewedProduct: boolean;
  addedToCart: boolean;
  beganCheckout: boolean;
  purchased: boolean;
  searched: boolean;
  spunSlot: boolean;
  submittedLead: boolean;
  actionCount: number;
  bounced: boolean;
  steps: JourneyStep[];
}

const EVENT_LABELS: Record<BehaviorEventType, string> = {
  page_leave: 'Page exit',
  product_view: 'Viewed product',
  quick_view: 'Quick view',
  add_to_cart: 'Added to cart',
  remove_from_cart: 'Removed from cart',
  wishlist_add: 'Saved to wishlist',
  wishlist_remove: 'Removed from wishlist',
  search: 'Searched',
  promo_apply: 'Applied promo',
  begin_checkout: 'Started checkout',
  purchase: 'Completed purchase',
  slot_spin: 'Spun slot machine',
  custom_design_submit: 'Uploaded custom design',
  phone_lead: 'Submitted phone',
};

const regionNames =
  typeof Intl !== 'undefined' && 'DisplayNames' in Intl
    ? new Intl.DisplayNames(['en'], { type: 'region' })
    : null;

function countryName(code: string) {
  if (code === 'Unknown') return 'Unknown (local / no CDN)';
  try {
    return regionNames?.of(code) || code;
  } catch {
    return code;
  }
}

/** Unique visitors are counted per local day: the anonymous visit hash rotates daily. */
function uniqueVisitors(visits: Visit[]) {
  return new Set(visits.map((v) => `${toLocalDateKey(v.t)}|${v.vh}`)).size;
}

function sessionKeyFor(row: { t: number; vh: string; sid?: string }) {
  if (row.sid) return `sid:${row.sid}`;
  return `day:${toLocalDateKey(row.t)}|${row.vh}`;
}

function fmtDuration(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds <= 0) return '—';
  const s = Math.round(seconds);
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return rem ? `${m}m ${rem}s` : `${m}m`;
}

function fmtClock(t: number): string {
  try {
    return new Date(t).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });
  } catch {
    return '';
  }
}

function describeEvent(e: BehaviorEvent): { title: string; detail?: string; tone: 'neutral' | 'action' | 'conversion' } {
  const base = EVENT_LABELS[e.type] || e.type;
  if (e.type === 'page_leave') {
    const dur = typeof e.meta?.durationSec === 'number' ? e.meta.durationSec : e.value || 0;
    const scroll = typeof e.meta?.scrollDepth === 'number' ? e.meta.scrollDepth : undefined;
    const parts = [];
    if (dur > 0) parts.push(fmtDuration(dur));
    if (scroll !== undefined) parts.push(`${scroll}% scroll`);
    return { title: `Left ${e.path}`, detail: parts.join(' · ') || undefined, tone: 'neutral' };
  }
  if (e.type === 'add_to_cart' || e.type === 'remove_from_cart') {
    const qty = typeof e.meta?.quantity === 'number' ? `${e.meta.quantity}× ` : '';
    const val = typeof e.value === 'number' ? ` (${inr(e.value)})` : '';
    return { title: `${base}: ${qty}${e.label || e.path}${val}`, tone: e.type === 'add_to_cart' ? 'action' : 'neutral' };
  }
  if (e.type === 'purchase') {
    const val = typeof e.value === 'number' ? inr(e.value) : '';
    const method = typeof e.meta?.paymentMethod === 'string' ? ` · ${e.meta.paymentMethod}` : '';
    return { title: `Purchased ${e.label || ''}`, detail: `${val}${method}`.trim() || undefined, tone: 'conversion' };
  }
  if (e.type === 'begin_checkout') {
    const val = typeof e.value === 'number' ? inr(e.value) : '';
    return { title: base, detail: [e.label, val].filter(Boolean).join(' · ') || undefined, tone: 'conversion' };
  }
  if (e.type === 'search') {
    const hits = typeof e.meta?.results === 'number' ? `${e.meta.results} results` : undefined;
    return { title: `Searched “${e.label || ''}”`, detail: hits, tone: 'action' };
  }
  if (e.type === 'promo_apply') {
    const valid = e.meta?.valid === true ? 'Applied' : 'Invalid';
    return { title: `Promo “${e.label || ''}”`, detail: valid, tone: e.meta?.valid === true ? 'action' : 'neutral' };
  }
  const detail = typeof e.value === 'number' && (e.type === 'product_view' || e.type === 'quick_view' || e.type === 'wishlist_add') ? inr(e.value) : undefined;
  return {
    title: e.label ? `${base}: ${e.label}` : base,
    detail,
    tone: e.type === 'phone_lead' || e.type === 'custom_design_submit' ? 'conversion' : 'action',
  };
}

function leadThankYouMessage(lead: Lead): string {
  const firstName = lead.name?.trim().split(/\s+/)[0];
  const greeting = firstName ? `Hey ${firstName}! 👋` : 'Hey! 👋';
  return `${greeting}\n\nThank you so much for showing up — we really appreciate your time and energy! 🙌\n\nCheck out the link below:\n👉 https://chikchik.club/`;
}

export default function AdminVisitorsPage() {
  const { range } = useAdminDateRange();
  const [tab, setTab] = useState<Tab>('overview');
  const [sessionFilter, setSessionFilter] = useState<SessionFilter>('all');
  const [expandedSession, setExpandedSession] = useState<string | null>(null);
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    const res = await fetch(`/api/admin/visitors?from=${range.start}&to=${range.end}`, { cache: 'no-store' }).catch(() => null);
    if (!res?.ok) return setError('Could not load visitor data');
    setError('');
    const json = (await res.json()) as Partial<Data>;
    setData({
      visits: json.visits ?? [],
      events: json.events ?? [],
      consents: json.consents ?? [],
      leads: json.leads ?? [],
    });
  }, [range.start, range.end]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- fetch on mount / range change
    load();
  }, [load]);

  const stats = useMemo(() => {
    if (!data) return null;
    const visits = data.visits.filter((r) => inDateRange(r.t, range.start, range.end));
    const prev = data.visits.filter((r) => inDateRange(r.t, range.prevStart, range.prevEnd));
    const events = data.events.filter((r) => inDateRange(r.t, range.start, range.end));
    const consents = data.consents.filter((r) => inDateRange(r.t, range.start, range.end));
    const visitors = uniqueVisitors(visits);
    const prevVisitors = uniqueVisitors(prev);

    // First view of each visitor per local day decides their country/device so they're counted once
    const firstViews = new Map<string, Visit>();
    for (const v of visits) {
      const key = `${toLocalDateKey(v.t)}|${v.vh}`;
      if (!firstViews.has(key)) firstViews.set(key, v);
    }
    const people = [...firstViews.values()];

    const daily: { key: string; label: string; visitors: number; views: number }[] = [];
    if (range.isSingleDay) {
      for (let h = 0; h < 24; h++) {
        daily.push({ key: String(h), label: `${String(h).padStart(2, '0')}:00`, visitors: 0, views: 0 });
      }
      for (const v of visits) daily[new Date(v.t).getHours()].views += 1;
      for (const p of people) daily[new Date(p.t).getHours()].visitors += 1;
    } else {
      const cursor = new Date(range.start);
      cursor.setHours(0, 0, 0, 0);
      let count = 0;
      while (cursor.getTime() <= range.end && count < 366) {
        daily.push({
          key: toLocalDateKey(cursor),
          label: cursor.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }),
          visitors: 0,
          views: 0
        });
        cursor.setDate(cursor.getDate() + 1);
        count += 1;
      }
      const byDay = new Map(daily.map((d) => [d.key, d]));
      for (const v of visits) {
        const b = byDay.get(toLocalDateKey(v.t));
        if (b) b.views += 1;
      }
      for (const p of people) {
        const b = byDay.get(toLocalDateKey(p.t));
        if (b) b.visitors += 1;
      }
    }

    // Build visitor sessions (combining page views + behavior events)
    const sessionVisits = new Map<string, Visit[]>();
    const sessionEvents = new Map<string, BehaviorEvent[]>();
    for (const v of visits) {
      const k = sessionKeyFor(v);
      const arr = sessionVisits.get(k);
      if (arr) arr.push(v);
      else sessionVisits.set(k, [v]);
    }
    for (const e of events) {
      const k = sessionKeyFor(e);
      const arr = sessionEvents.get(k);
      if (arr) arr.push(e);
      else sessionEvents.set(k, [e]);
    }

    const sessions: VisitorSession[] = [];
    for (const [key, sVisits] of sessionVisits) {
      const sEvents = sessionEvents.get(key) ?? [];
      const first = sVisits[0];
      const lastVisit = sVisits[sVisits.length - 1];
      const lastEvent = sEvents[sEvents.length - 1];
      const startedAt = first.t;
      const lastAt = Math.max(lastVisit.t, lastEvent?.t ?? 0);

      let totalDurationSec = 0;
      let maxScroll = 0;
      let viewedProduct = sVisits.some((v) => v.path.startsWith('/product/'));
      let addedToCart = false;
      let beganCheckout = sVisits.some((v) => v.path.startsWith('/checkout'));
      let purchased = sVisits.some((v) => v.path.startsWith('/order-success'));
      let searched = false;
      let spunSlot = false;
      let submittedLead = false;
      let actionCount = 0;

      for (const e of sEvents) {
        if (e.type === 'page_leave') {
          const dur = typeof e.meta?.durationSec === 'number' ? e.meta.durationSec : e.value || 0;
          const sc = typeof e.meta?.scrollDepth === 'number' ? e.meta.scrollDepth : 0;
          totalDurationSec += dur;
          if (sc > maxScroll) maxScroll = sc;
        } else {
          actionCount += 1;
          if (e.type === 'product_view' || e.type === 'quick_view') viewedProduct = true;
          if (e.type === 'add_to_cart') addedToCart = true;
          if (e.type === 'begin_checkout') beganCheckout = true;
          if (e.type === 'purchase') purchased = true;
          if (e.type === 'search') searched = true;
          if (e.type === 'slot_spin') spunSlot = true;
          if (e.type === 'phone_lead' || e.type === 'custom_design_submit') submittedLead = true;
        }
      }

      if (totalDurationSec === 0 && lastAt > startedAt) {
        totalDurationSec = Math.min(3600, Math.round((lastAt - startedAt) / 1000));
      }

      const source = first.utmSource
        ? [first.utmSource, first.utmMedium].filter(Boolean).join(' / ')
        : first.referrer || 'Direct';

      const steps: JourneyStep[] = [
        ...sVisits.map((v): JourneyStep => ({
          t: v.t,
          kind: 'visit',
          title: `Viewed ${v.path}`,
          detail: v.utmCampaign ? `campaign: ${v.utmCampaign}` : undefined,
          tone: 'neutral',
        })),
        ...sEvents.map((e): JourneyStep => {
          const d = describeEvent(e);
          return { t: e.t, kind: 'event', title: d.title, detail: d.detail, tone: d.tone };
        }),
      ].sort((a, b) => a.t - b.t);

      const bounced = sVisits.length <= 1 && actionCount === 0 && totalDurationSec < 10;

      sessions.push({
        id: key,
        startedAt,
        lastAt,
        country: first.country,
        region: first.region,
        city: first.city,
        device: first.device[0].toUpperCase() + first.device.slice(1),
        browser: first.browser || 'Other',
        source,
        returning: sVisits.some((v) => v.returning),
        pageCount: sVisits.length,
        entryPath: first.path,
        exitPath: lastVisit.path,
        totalDurationSec,
        maxScroll,
        viewedProduct,
        addedToCart,
        beganCheckout,
        purchased,
        searched,
        spunSlot,
        submittedLead,
        actionCount,
        bounced,
        steps,
      });
    }
    sessions.sort((a, b) => b.lastAt - a.lastAt);

    // Engagement metrics from page_leave events
    const leaveEvents = events.filter((e) => e.type === 'page_leave');
    const durations = leaveEvents
      .map((e) => (typeof e.meta?.durationSec === 'number' ? e.meta.durationSec : e.value || 0))
      .filter((n) => n > 0);
    const scrolls = leaveEvents
      .map((e) => (typeof e.meta?.scrollDepth === 'number' ? e.meta.scrollDepth : -1))
      .filter((n) => n >= 0);

    const avgTimeOnPage = durations.length ? durations.reduce((s, n) => s + n, 0) / durations.length : 0;
    const avgScrollDepth = scrolls.length ? Math.round(scrolls.reduce((s, n) => s + n, 0) / scrolls.length) : 0;
    const bounceRate = sessions.length ? Math.round((sessions.filter((s) => s.bounced).length / sessions.length) * 100) : 0;

    // Funnel metrics (counted by unique sessions)
    const totalSessions = sessions.length;
    const fProduct = sessions.filter((s) => s.viewedProduct).length;
    const fCart = sessions.filter((s) => s.addedToCart).length;
    const fCheckout = sessions.filter((s) => s.beganCheckout).length;
    const fPurchase = sessions.filter((s) => s.purchased).length;
    const funnel = [
      { label: 'All sessions', count: totalSessions },
      { label: 'Viewed product', count: fProduct },
      { label: 'Added to cart', count: fCart },
      { label: 'Started checkout', count: fCheckout },
      { label: 'Purchased', count: fPurchase },
    ];

    // Page-level engagement table
    const pageStatsMap = new Map<string, { path: string; views: number; durSum: number; durCount: number; scrollSum: number; scrollCount: number; exits: number }>();
    const ensurePage = (path: string) => {
      let row = pageStatsMap.get(path);
      if (!row) {
        row = { path, views: 0, durSum: 0, durCount: 0, scrollSum: 0, scrollCount: 0, exits: 0 };
        pageStatsMap.set(path, row);
      }
      return row;
    };
    for (const v of visits) ensurePage(v.path).views += 1;
    for (const e of leaveEvents) {
      const row = ensurePage(e.path);
      const dur = typeof e.meta?.durationSec === 'number' ? e.meta.durationSec : e.value || 0;
      if (dur > 0) {
        row.durSum += dur;
        row.durCount += 1;
      }
      if (typeof e.meta?.scrollDepth === 'number') {
        row.scrollSum += e.meta.scrollDepth;
        row.scrollCount += 1;
      }
    }
    for (const s of sessions) ensurePage(s.exitPath).exits += 1;
    const pageEngagement = [...pageStatsMap.values()]
      .sort((a, b) => b.views - a.views)
      .slice(0, 12)
      .map((p) => ({
        path: p.path,
        views: p.views,
        avgDuration: p.durCount ? p.durSum / p.durCount : 0,
        avgScroll: p.scrollCount ? Math.round(p.scrollSum / p.scrollCount) : null,
        exits: p.exits,
      }));

    // Behavior event breakdowns (excluding page_leave)
    const actionEvents = events.filter((e) => e.type !== 'page_leave');
    const actionCounts = groupSum(actionEvents, (e) => EVENT_LABELS[e.type] || e.type, () => 1);
    const viewedProducts = groupSum(
      actionEvents.filter((e) => (e.type === 'product_view' || e.type === 'quick_view') && e.label),
      (e) => e.label!,
      () => 1
    );
    const cartedProducts = groupSum(
      actionEvents.filter((e) => e.type === 'add_to_cart' && e.label),
      (e) => e.label!,
      (e) => (typeof e.meta?.quantity === 'number' ? e.meta.quantity : 1)
    );
    const searchMap = new Map<string, { query: string; count: number; resultsSum: number }>();
    for (const e of actionEvents) {
      if (e.type !== 'search' || !e.label) continue;
      const key = e.label.toLowerCase();
      const prevSearch = searchMap.get(key) || { query: e.label, count: 0, resultsSum: 0 };
      prevSearch.count += 1;
      prevSearch.resultsSum += typeof e.meta?.results === 'number' ? e.meta.results : 0;
      searchMap.set(key, prevSearch);
    }
    const searches = [...searchMap.values()]
      .sort((a, b) => b.count - a.count)
      .slice(0, 10)
      .map((s) => ({ label: s.query, value: s.count, avgResults: Math.round(s.resultsSum / s.count) }));

    const promos = groupSum(
      actionEvents.filter((e) => e.type === 'promo_apply' && e.label),
      (e) => `${e.label} (${e.meta?.valid === true ? 'valid' : 'invalid'})`,
      () => 1
    );

    const utmCampaigns = groupSum(
      people.filter((p) => p.utmSource || p.utmCampaign),
      (p) => [p.utmSource, p.utmMedium, p.utmCampaign].filter(Boolean).join(' · '),
      () => 1
    );

    const returningIds = new Set(visits.filter((v) => v.returning).map((v) => v.vh));
    const consentTotal = consents.length;
    const acceptedAll = consents.filter((c) => c.analytics && c.marketing).length;
    const rejected = consents.filter((c) => !c.analytics && !c.marketing).length;

    return {
      visitors,
      prevVisitors,
      views: visits.length,
      prevViews: prev.length,
      returning: returningIds.size,
      avgTimeOnPage,
      avgScrollDepth,
      bounceRate,
      conversionRate: totalSessions ? ((fPurchase / totalSessions) * 100).toFixed(1) : '0.0',
      totalActions: actionEvents.length,
      daily,
      funnel,
      pageEngagement,
      actionCounts,
      viewedProducts,
      cartedProducts,
      searches,
      promos,
      utmCampaigns,
      sessions,
      countries: groupSum(people, (p) => countryName(p.country), () => 1),
      cities: groupSum(
        people.filter((p) => p.city),
        (p) => [p.city, p.region, p.country].filter(Boolean).join(', '),
        () => 1
      ),
      pages: groupSum(visits, (v) => v.path, () => 1),
      devices: groupSum(people, (p) => p.device[0].toUpperCase() + p.device.slice(1), () => 1),
      browsers: groupSum(people, (p) => p.browser || 'Other', () => 1),
      referrers: groupSum(people, (p) => p.referrer || 'Direct / none', () => 1),
      consentRows: [
        { label: 'Accepted all', value: acceptedAll },
        { label: 'Customised', value: consentTotal - acceptedAll - rejected },
        { label: 'Rejected non-essential', value: rejected },
      ].filter((r) => r.value),
      consentTotal,
      analyticsRate: consentTotal ? Math.round((consents.filter((c) => c.analytics).length / consentTotal) * 100) : 0,
      marketingRate: consentTotal ? Math.round((consents.filter((c) => c.marketing).length / consentTotal) * 100) : 0,
      newLeads: data.leads.filter((l) => inDateRange(l.t, range.start, range.end)).length,
    };
  }, [data, range]);

  const filteredSessions = useMemo(() => {
    if (!stats) return [];
    const list = stats.sessions;
    switch (sessionFilter) {
      case 'high_intent':
        return list.filter((s) => s.addedToCart || s.beganCheckout || s.purchased);
      case 'purchased':
        return list.filter((s) => s.purchased);
      case 'engaged':
        return list.filter((s) => s.pageCount >= 2 || s.actionCount > 0);
      case 'bounced':
        return list.filter((s) => s.bounced);
      default:
        return list;
    }
  }, [stats, sessionFilter]);

  const removeLead = async (lead: Lead) => {
    if (!window.confirm(`Delete ${lead.phone}? Do this when the customer asks to be removed.`)) return;
    const res = await fetch(`/api/admin/visitors?lead=${lead.id}`, { method: 'DELETE' });
    if (res.ok) load();
  };

  const exportLeads = () => {
    if (!data) return;
    downloadCsv(`chikchik-phone-leads-${new Date().toISOString().slice(0, 10)}.csv`, [
      ['Phone', 'Name', 'Ping allowed', 'WhatsApp opt-in', 'Source', 'Country', 'Saved at', 'Policy version'],
      ...data.leads.map((l) => [
        l.phone,
        l.name || '',
        l.marketingOptIn === false ? 'No (Do not ping)' : 'Yes',
        l.whatsappOptIn ? 'Yes' : 'No',
        l.source,
        l.country,
        new Date(l.t).toISOString(),
        l.policyVersion,
      ]),
    ]);
  };

  const pct = (n: number, total: number) => `${total ? Math.round((n / total) * 100) : 0}%`;

  return (
    <>
      <PageHeader
        title="Visitors & Behavior"
        subtitle={`Traffic, user actions, shopping funnel, session journeys and leads — ${range.label}`}
      />

      {error && <div className={styles.empty}>{error}</div>}
      {!stats ? (
        !error && <div className={styles.empty}>Loading…</div>
      ) : (
        <>
          <div className={styles.kpis}>
            <StatTile
              label="Visitors"
              value={stats.visitors.toLocaleString('en-IN')}
              delta={pctChange(stats.visitors, stats.prevVisitors)}
              hint={`${stats.sessions.length} sessions`}
              icon={<Users size={16} />}
            />
            <StatTile
              label="Page views"
              value={stats.views.toLocaleString('en-IN')}
              delta={pctChange(stats.views, stats.prevViews)}
              hint={stats.visitors ? `${(stats.views / stats.visitors).toFixed(1)} per visitor` : undefined}
              icon={<Eye size={16} />}
            />
            <StatTile
              label="Avg. time on page"
              value={fmtDuration(stats.avgTimeOnPage)}
              hint={stats.avgScrollDepth ? `${stats.avgScrollDepth}% avg scroll` : 'Tracked on exit'}
              icon={<Clock size={16} />}
            />
            <StatTile
              label="Bounce rate"
              value={`${stats.bounceRate}%`}
              hint={`${stats.returning} returning`}
              icon={<Activity size={16} />}
            />
            <StatTile
              label="User actions"
              value={stats.totalActions.toLocaleString('en-IN')}
              hint="Views, cart, search, spin"
              icon={<MousePointerClick size={16} />}
            />
            <StatTile
              label="Session conv. rate"
              value={`${stats.conversionRate}%`}
              hint={`${stats.newLeads} new phone leads`}
              icon={<ShoppingCart size={16} />}
            />
          </div>

          <div className={styles.tabBar} role="tablist" aria-label="Visitor analytics sections">
            {(
              [
                ['overview', 'Overview & Traffic'],
                ['behaviors', 'Behaviors & Funnel'],
                ['journeys', `Visitor Journeys (${stats.sessions.length})`],
                ['leads', `Leads & Consent (${data!.leads.length})`],
              ] as [Tab, string][]
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={tab === id}
                className={`${styles.tabBtn} ${tab === id ? styles.tabBtnActive : ''}`}
                onClick={() => setTab(id)}
              >
                {label}
              </button>
            ))}
          </div>

          {tab === 'overview' && (
            <>
              <section className={styles.card} style={{ marginBottom: '1rem' }}>
                <div className={styles.cardHeader}>
                  <h2>{range.isSingleDay ? 'Visitors by hour' : 'Visitors per day'}</h2>
                </div>
                <ColumnChart
                  data={stats.daily}
                  value={(d) => d.visitors}
                  label={(d) => d.label}
                  formatValue={(v) => `${v} visitor${v === 1 ? '' : 's'}`}
                  formatAxis={(v) => String(Math.round(v * 10) / 10)}
                  tooltipExtra={(d) => `${d.views} page views`}
                  height={240}
                  caption={`Unique visitors ${range.isSingleDay ? 'by hour' : 'per day'}, ${range.label}`}
                />
              </section>

              <section className={styles.card} style={{ marginBottom: '1rem' }}>
                <div className={styles.cardHeader}>
                  <h2>Shopping funnel</h2>
                  <button type="button" className={styles.btn} onClick={() => setTab('behaviors')}>
                    Full behavior breakdown →
                  </button>
                </div>
                <div className={styles.funnelGrid}>
                  {stats.funnel.map((step, i) => {
                    const top = stats.funnel[0].count || 1;
                    const prevCount = i > 0 ? stats.funnel[i - 1].count : step.count;
                    const ofTotal = Math.round((step.count / top) * 100);
                    const ofPrev = prevCount ? Math.round((step.count / prevCount) * 100) : 0;
                    return (
                      <div key={step.label} className={styles.funnelStep}>
                        <span className={styles.funnelStepLabel}>{step.label}</span>
                        <span className={styles.funnelStepCount}>{step.count.toLocaleString('en-IN')}</span>
                        <span className={styles.funnelStepMeta}>
                          {i === 0 ? '100% of sessions' : `${ofPrev}% from prev · ${ofTotal}% overall`}
                        </span>
                        <div className={styles.funnelBar}>
                          <div className={styles.funnelBarFill} style={{ width: `${Math.min(100, ofTotal)}%` }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>

              <div className={styles.halves}>
                <section className={styles.card}>
                  <div className={styles.cardHeader}>
                    <h2>Where visitors are from</h2>
                  </div>
                  <BarList rows={stats.countries} formatValue={(v) => `${v}`} secondary={(r) => pct(r.value, stats.visitors)} limit={10} />
                </section>
                <section className={styles.card}>
                  <div className={styles.cardHeader}>
                    <h2>Top cities</h2>
                  </div>
                  <BarList
                    rows={stats.cities}
                    formatValue={(v) => `${v}`}
                    limit={10}
                    empty="City data appears once deployed behind Netlify, Vercel or Cloudflare"
                  />
                </section>
                <section className={styles.card}>
                  <div className={styles.cardHeader}>
                    <h2>Top pages</h2>
                  </div>
                  <BarList rows={stats.pages} formatValue={(v) => `${v} view${v === 1 ? '' : 's'}`} limit={10} />
                </section>
                <section className={styles.card}>
                  <div className={styles.cardHeader}>
                    <h2>Traffic sources</h2>
                  </div>
                  <BarList rows={stats.referrers} formatValue={(v) => `${v}`} secondary={(r) => pct(r.value, stats.visitors)} limit={8} />
                </section>
                <section className={styles.card}>
                  <div className={styles.cardHeader}>
                    <h2>Devices</h2>
                  </div>
                  <BarList rows={stats.devices} formatValue={(v) => `${v}`} secondary={(r) => pct(r.value, stats.visitors)} />
                </section>
                <section className={styles.card}>
                  <div className={styles.cardHeader}>
                    <h2>Browsers</h2>
                  </div>
                  <BarList rows={stats.browsers} formatValue={(v) => `${v}`} secondary={(r) => pct(r.value, stats.visitors)} />
                </section>
                {stats.utmCampaigns.length > 0 && (
                  <section className={styles.card}>
                    <div className={styles.cardHeader}>
                      <h2>UTM campaigns</h2>
                    </div>
                    <BarList rows={stats.utmCampaigns} formatValue={(v) => `${v}`} limit={8} />
                  </section>
                )}
              </div>
            </>
          )}

          {tab === 'behaviors' && (
            <>
              <section className={styles.card} style={{ marginBottom: '1rem' }}>
                <div className={styles.cardHeader}>
                  <h2>Conversion funnel (by session)</h2>
                  <span className={styles.muted}>{stats.sessions.length} total sessions</span>
                </div>
                <div className={styles.funnelGrid}>
                  {stats.funnel.map((step, i) => {
                    const top = stats.funnel[0].count || 1;
                    const prevCount = i > 0 ? stats.funnel[i - 1].count : step.count;
                    const ofTotal = Math.round((step.count / top) * 100);
                    const dropOff = i > 0 && prevCount ? Math.round(((prevCount - step.count) / prevCount) * 100) : 0;
                    return (
                      <div key={step.label} className={styles.funnelStep}>
                        <span className={styles.funnelStepLabel}>{step.label}</span>
                        <span className={styles.funnelStepCount}>{step.count.toLocaleString('en-IN')}</span>
                        <span className={styles.funnelStepMeta}>
                          {i === 0 ? 'Entry point' : `${dropOff}% drop-off · ${ofTotal}% of total`}
                        </span>
                        <div className={styles.funnelBar}>
                          <div className={styles.funnelBarFill} style={{ width: `${Math.min(100, ofTotal)}%` }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>

              <section className={styles.card} style={{ marginBottom: '1rem' }}>
                <div className={styles.cardHeader}>
                  <h2>Page engagement</h2>
                  <span className={styles.muted}>Time on page &amp; scroll depth</span>
                </div>
                {stats.pageEngagement.length === 0 ? (
                  <div className={styles.empty}>No page views recorded in this period.</div>
                ) : (
                  <div className={styles.tableWrap}>
                    <table className={styles.table}>
                      <thead>
                        <tr>
                          <th>Page</th>
                          <th className={styles.num}>Views</th>
                          <th className={styles.num}>Avg. time</th>
                          <th className={styles.num}>Avg. scroll</th>
                          <th className={styles.num}>Session exits</th>
                        </tr>
                      </thead>
                      <tbody>
                        {stats.pageEngagement.map((p) => (
                          <tr key={p.path}>
                            <td className={styles.mono}>{p.path}</td>
                            <td className={styles.num}>{p.views.toLocaleString('en-IN')}</td>
                            <td className={styles.num}>{fmtDuration(p.avgDuration)}</td>
                            <td className={styles.num}>{p.avgScroll !== null ? `${p.avgScroll}%` : '—'}</td>
                            <td className={styles.num}>{p.exits}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>

              <div className={styles.halves}>
                <section className={styles.card}>
                  <div className={styles.cardHeader}>
                    <h2>User interactions</h2>
                    <span className={styles.muted}>{stats.totalActions} events</span>
                  </div>
                  <BarList
                    rows={stats.actionCounts}
                    formatValue={(v) => `${v}`}
                    limit={12}
                    empty="Interactions (product views, cart adds, searches, slot spins) appear here as visitors browse."
                  />
                </section>

                <section className={styles.card}>
                  <div className={styles.cardHeader}>
                    <h2>Most viewed products</h2>
                  </div>
                  <BarList
                    rows={stats.viewedProducts}
                    formatValue={(v) => `${v} view${v === 1 ? '' : 's'}`}
                    limit={10}
                    empty="No product view events recorded yet."
                  />
                </section>

                <section className={styles.card}>
                  <div className={styles.cardHeader}>
                    <h2>Most added to cart</h2>
                  </div>
                  <BarList
                    rows={stats.cartedProducts}
                    formatValue={(v) => `${v} added`}
                    limit={10}
                    empty="No add-to-cart events recorded yet."
                  />
                </section>

                <section className={styles.card}>
                  <div className={styles.cardHeader}>
                    <h2>Top search queries</h2>
                  </div>
                  <BarList
                    rows={stats.searches}
                    formatValue={(v) => `${v}×`}
                    secondary={(r) => {
                      const match = stats.searches.find((s) => s.label === r.label);
                      return match ? `${match.avgResults} results` : '';
                    }}
                    limit={10}
                    empty="No storefront searches recorded yet."
                  />
                </section>

                {stats.promos.length > 0 && (
                  <section className={styles.card}>
                    <div className={styles.cardHeader}>
                      <h2>Promo codes tried</h2>
                    </div>
                    <BarList rows={stats.promos} formatValue={(v) => `${v}×`} limit={10} />
                  </section>
                )}
              </div>
            </>
          )}

          {tab === 'journeys' && (
            <section className={styles.card}>
              <div className={styles.cardHeader}>
                <div>
                  <h2>Recent visitor sessions</h2>
                  <p className={styles.muted} style={{ fontSize: '0.8rem', marginTop: '0.15rem' }}>
                    Click any visitor row to inspect their full step-by-step journey
                  </p>
                </div>
                <Segmented
                  label="Filter sessions"
                  value={sessionFilter}
                  onChange={setSessionFilter}
                  options={[
                    { value: 'all', label: 'All' },
                    { value: 'high_intent', label: 'High intent' },
                    { value: 'purchased', label: 'Buyers' },
                    { value: 'engaged', label: 'Engaged' },
                    { value: 'bounced', label: 'Bounced' },
                  ]}
                />
              </div>

              {filteredSessions.length === 0 ? (
                <div className={styles.empty}>No visitor sessions match this filter yet.</div>
              ) : (
                <div className={styles.tableWrap}>
                  <table className={styles.table}>
                    <thead>
                      <tr>
                        <th style={{ width: 28 }} aria-label="Expand" />
                        <th>Last active</th>
                        <th>Visitor</th>
                        <th>Path</th>
                        <th className={styles.num}>Duration</th>
                        <th className={styles.num}>Scroll</th>
                        <th>Behaviors</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredSessions.slice(0, 100).map((s) => {
                        const isOpen = expandedSession === s.id;
                        const loc = s.city ? `${s.city}, ${s.country}` : countryName(s.country);
                        return (
                          <React.Fragment key={s.id}>
                            <tr
                              className={styles.sessionRow}
                              onClick={() => setExpandedSession(isOpen ? null : s.id)}
                            >
                              <td>{isOpen ? <ChevronDown size={15} /> : <ChevronRight size={15} />}</td>
                              <td>
                                <div>{formatDateTime(new Date(s.lastAt).toISOString())}</div>
                                <div className={styles.muted}>{s.source}</div>
                              </td>
                              <td>
                                <div>{loc}</div>
                                <div className={styles.muted}>
                                  {s.device} · {s.browser}
                                </div>
                              </td>
                              <td>
                                <div className={styles.mono}>{s.entryPath}</div>
                                <div className={styles.muted}>
                                  {s.pageCount} page{s.pageCount === 1 ? '' : 's'}
                                  {s.exitPath !== s.entryPath ? ` → ${s.exitPath}` : ''}
                                </div>
                              </td>
                              <td className={styles.num}>{fmtDuration(s.totalDurationSec)}</td>
                              <td className={styles.num}>{s.maxScroll > 0 ? `${s.maxScroll}%` : '—'}</td>
                              <td>
                                <div className={styles.badgeRow}>
                                  {s.purchased && <Badge tone="good">Purchased</Badge>}
                                  {!s.purchased && s.beganCheckout && <Badge tone="warning">Checkout</Badge>}
                                  {s.addedToCart && <Badge tone="info">Cart</Badge>}
                                  {s.viewedProduct && !s.addedToCart && <Badge tone="neutral">Product</Badge>}
                                  {s.searched && <Badge tone="neutral">Search</Badge>}
                                  {s.spunSlot && <Badge tone="neutral">Slot</Badge>}
                                  {s.submittedLead && <Badge tone="good">Lead</Badge>}
                                  {s.returning && <Badge tone="info">Returning</Badge>}
                                  {s.bounced && <Badge tone="neutral">Bounced</Badge>}
                                </div>
                              </td>
                            </tr>
                            {isOpen && (
                              <tr>
                                <td colSpan={7} className={styles.sessionDetailCell}>
                                  <div className={styles.journeyList}>
                                    {s.steps.map((step, idx) => (
                                      <div
                                        key={`${s.id}-${idx}`}
                                        className={`${styles.journeyItem} ${
                                          step.tone === 'conversion'
                                            ? styles.journeyItemConversion
                                            : step.tone === 'action'
                                            ? styles.journeyItemAction
                                            : ''
                                        }`}
                                      >
                                        <span className={styles.journeyTime}>{fmtClock(step.t)}</span>
                                        <strong>{step.title}</strong>
                                        {step.detail && <span className={styles.muted}>· {step.detail}</span>}
                                      </div>
                                    ))}
                                  </div>
                                </td>
                              </tr>
                            )}
                          </React.Fragment>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          )}

          {tab === 'leads' && (
            <>
              <section className={styles.card} style={{ marginBottom: '1rem' }}>
                <div className={styles.cardHeader}>
                  <h2>Cookie consent</h2>
                  <span className={styles.muted}>{stats.consentTotal} choices</span>
                </div>
                <BarList
                  rows={stats.consentRows}
                  formatValue={(v) => `${v}`}
                  secondary={(r) => pct(r.value, stats.consentTotal)}
                  empty="No cookie choices recorded in this period"
                />
                {stats.consentTotal > 0 && (
                  <p className={styles.muted} style={{ marginTop: '0.75rem', fontSize: '0.8rem' }}>
                    Analytics allowed by {stats.analyticsRate}% · Marketing allowed by {stats.marketingRate}%
                  </p>
                )}
              </section>

              <section className={styles.card}>
                <div className={styles.cardHeader}>
                  <h2>Phone sign-ups</h2>
                  <button type="button" className={styles.btn} onClick={exportLeads} disabled={!data!.leads.length}>
                    <Download size={15} /> Export CSV
                  </button>
                </div>
                {data!.leads.length === 0 ? (
                  <div className={styles.empty}>
                    No phone numbers collected yet. The sign-up prompt shows to visitors who allow marketing cookies.
                  </div>
                ) : (
                  <div className={styles.tableWrap}>
                    <table className={styles.table}>
                      <thead>
                        <tr>
                          <th>Phone</th>
                          <th>Name</th>
                          <th>Channel</th>
                          <th>Country</th>
                          <th>Consented</th>
                          <th aria-label="Actions" />
                        </tr>
                      </thead>
                      <tbody>
                        {data!.leads.map((l) => {
                          const waHref =
                            l.marketingOptIn !== false
                              ? buildWhatsAppSendUrl(l.phone, leadThankYouMessage(l))
                              : '';
                          return (
                            <tr key={l.id}>
                              <td className={styles.mono}>{l.phone}</td>
                              <td>{l.name || <span className={styles.muted}>—</span>}</td>
                              <td>
                                {l.marketingOptIn === false ? (
                                  <Badge tone="warning">Do not ping</Badge>
                                ) : (
                                  <Badge tone={l.whatsappOptIn ? 'good' : 'neutral'}>
                                    {l.whatsappOptIn ? 'WhatsApp + SMS' : 'SMS'}
                                  </Badge>
                                )}
                              </td>
                              <td>{countryName(l.country)}</td>
                              <td>
                                {formatDateTime(new Date(l.t).toISOString())}
                                <div className={styles.muted}>policy {l.policyVersion}</div>
                              </td>
                              <td className={styles.num}>
                                <div className={styles.actions} style={{ justifyContent: 'flex-end', gap: '0.35rem' }}>
                                  {waHref && (
                                    <a
                                      href={waHref}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className={`${styles.btn} ${styles.btnPrimary}`}
                                      aria-label={`Send WhatsApp message to ${l.phone}`}
                                      title="Open WhatsApp with thank-you message"
                                    >
                                      <MessageCircle size={14} /> WhatsApp
                                    </a>
                                  )}
                                  <button
                                    type="button"
                                    className={styles.iconBtn}
                                    aria-label={`Delete ${l.phone}`}
                                    onClick={() => removeLead(l)}
                                  >
                                    <Trash2 size={15} />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            </>
          )}
        </>
      )}
    </>
  );
}
