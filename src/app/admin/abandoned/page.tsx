'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Copy, Mail, MessageCircle, RefreshCw, Search, CheckCircle2, XCircle, RotateCcw, CloudDownload } from 'lucide-react';
import { Badge, PageHeader, StatTile } from '@/components/admin/ui';
import { useAdminDateRange } from '@/components/admin/DateRangeFilter';
import { formatAddressLines, formatDateTime, inDateRange, inr } from '@/lib/admin';
import { buildWhatsAppSendUrl } from '@/lib/whatsappTemplates';
import type { AbandonedCart } from '@/lib/abandoned.server';
import styles from '../admin.module.css';

type Tab = 'open' | 'recovered' | 'dismissed';
const TABS: { id: Tab; label: string }[] = [
  { id: 'open', label: 'Open' },
  { id: 'recovered', label: 'Recovered' },
  { id: 'dismissed', label: 'Dismissed' }
];

const cartValue = (c: AbandonedCart) => c.total ?? c.items.reduce((s, i) => s + (i.price ?? 0) * i.quantity, 0);

function recoveryMessage(c: AbandonedCart) {
  const first = c.name?.split(' ')[0];
  const items = c.items.map((i) => `• ${i.name}${i.variant ? ` (${i.variant})` : ''} × ${i.quantity}`).join('\n');
  const link = c.checkoutUrl || 'https://chikchik.club/cart';
  return `Hi${first ? ` ${first}` : ''}! 👋 This is Chikchik. You left these in your bag:\n\n${items}\n\nComplete your order here: ${link}\n\nNeed help or a quick discount? Just reply to this message.`;
}

export default function AdminAbandonedPage() {
  const { range } = useAdminDateRange();
  const [carts, setCarts] = useState<AbandonedCart[]>([]);
  const [emailConfigured, setEmailConfigured] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState('');
  const [syncing, setSyncing] = useState(false);

  const syncRazorpay = async () => {
    setSyncing(true);
    setNotice('');
    try {
      const res = await fetch('/api/admin/abandoned', { method: 'POST' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || `Sync failed (${res.status})`);
      setCarts(data.carts || []);
      const r = data.result as { scanned: number; added: number; updated: number; recovered: number; skippedNoContact: number };
      setNotice(
        `Synced with Razorpay: checked ${r.scanned} orders from the last 7 days — ${r.added} new, ${r.updated} updated, ${r.recovered} marked recovered` +
          (r.skippedNoContact ? `, ${r.skippedNoContact} skipped (no phone or email)` : '')
      );
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Sync failed');
    } finally {
      setSyncing(false);
    }
  };
  const [tab, setTab] = useState<Tab>('open');
  const [query, setQuery] = useState('');

  const fetchCarts = useCallback(async () => {
    try {
      const res = await fetch('/api/admin/abandoned', { cache: 'no-store' });
      if (!res.ok) throw new Error(`Failed to load (${res.status})`);
      const data = await res.json();
      setCarts(data.carts || []);
      setEmailConfigured(Boolean(data.emailConfigured));
      setError('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load');
    } finally {
      setLoading(false);
    }
  }, []);

  const load = () => {
    setLoading(true);
    fetchCarts();
  };

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- fetch on mount
    fetchCarts();
  }, [fetchCarts]);

  const act = async (id: string, action: 'email' | 'recovered' | 'dismissed' | 'open' | 'contacted', okMsg?: string) => {
    setBusy(`${id}:${action}`);
    setNotice('');
    try {
      const res = await fetch('/api/admin/abandoned', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, action })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || `Failed (${res.status})`);
      setCarts((cs) => cs.map((c) => (c.id === id ? data.cart : c)));
      if (okMsg) setNotice(okMsg);
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Action failed');
    } finally {
      setBusy('');
    }
  };

  const copyLink = async (c: AbandonedCart) => {
    try {
      await navigator.clipboard.writeText(c.checkoutUrl || 'https://chikchik.club/cart');
      setNotice('Checkout link copied');
    } catch {
      setNotice('Could not copy the link');
    }
  };

  const scopedCarts = useMemo(
    () => carts.filter((c) => inDateRange(new Date(c.updatedAt || c.createdAt).getTime(), range.start, range.end)),
    [carts, range.start, range.end]
  );

  const counts = useMemo(() => {
    const by = (s: Tab) => scopedCarts.filter((c) => c.status === s);
    return {
      open: by('open').length,
      recovered: by('recovered').length,
      dismissed: by('dismissed').length,
      openValue: by('open').reduce((s, c) => s + cartValue(c), 0),
      recoveredValue: by('recovered').reduce((s, c) => s + cartValue(c), 0)
    };
  }, [scopedCarts]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return scopedCarts
      .filter((c) => c.status === tab)
      .filter(
        (c) =>
          !q ||
          [c.name, c.phone, c.email, c.street, c.apartment, c.city, c.state, c.pincode, c.orderNumber, c.gatewayOrderId, ...c.items.map((i) => i.name)]
            .filter(Boolean)
            .some((v) => v!.toLowerCase().includes(q))
      );
  }, [scopedCarts, tab, query]);

  const recoveryRate = counts.open + counts.recovered ? Math.round((counts.recovered / (counts.open + counts.recovered)) * 100) : 0;

  return (
    <>
      <PageHeader
        title="Abandoned carts"
        subtitle={`Shoppers who started Magic Checkout but didn't pay · ${range.label}`}
        actions={
          <>
            <button className={`${styles.btn} ${styles.btnPrimary}`} onClick={syncRazorpay} disabled={syncing} title="Pull unpaid Razorpay orders from the last 7 days">
              <CloudDownload size={15} className={syncing ? styles.spin : undefined} /> {syncing ? 'Syncing…' : 'Sync with Razorpay'}
            </button>
            <button className={styles.btn} onClick={load} disabled={loading}>
              <RefreshCw size={15} className={loading ? styles.spin : undefined} /> Refresh
            </button>
          </>
        }
      />

      <div className={styles.kpis}>
        <StatTile label="Open carts" value={String(counts.open)} />
        <StatTile label="Value at risk" value={inr(counts.openValue)} />
        <StatTile label="Recovered" value={String(counts.recovered)} />
        <StatTile label="Recovered value" value={inr(counts.recoveredValue)} />
        <StatTile label="Recovery rate" value={`${recoveryRate}%`} />
      </div>

      {!emailConfigured && (
        <div className={styles.banner}>Email reminders are off until RESEND_API_KEY is set on the server. WhatsApp recovery works now.</div>
      )}
      {notice && <div className={styles.banner}>{notice}</div>}
      {error && <div className={styles.banner}>{error}</div>}

      <div className={styles.tabBar} role="tablist" aria-label="Abandoned cart status">
        {TABS.map(({ id, label }) => (
          <button
            key={id}
            role="tab"
            aria-selected={tab === id}
            className={`${styles.tabBtn} ${tab === id ? styles.tabBtnActive : ''}`}
            onClick={() => setTab(id)}
          >
            {label} ({counts[id]})
          </button>
        ))}
      </div>

      <div className={styles.toolbar}>
        <label className={styles.search}>
          <Search size={15} color="#616161" />
          <input placeholder="Search name, phone, email, address, order #, product" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search abandoned carts" />
        </label>
      </div>

      <section className={styles.card}>
        {loading && !carts.length ? (
          <div className={styles.empty}>Loading…</div>
        ) : filtered.length === 0 ? (
          <div className={styles.empty}>{carts.length ? 'No carts here' : 'No abandoned carts yet — they appear when a shopper leaves Magic Checkout without paying'}</div>
        ) : (
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Customer</th>
                  <th>Items</th>
                  <th className={styles.num}>Value</th>
                  <th>Last activity</th>
                  <th>Recovery</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((c) => {
                  const wa = c.phone ? buildWhatsAppSendUrl(c.phone, recoveryMessage(c)) : '';
                  const isBusy = (a: string) => busy === `${c.id}:${a}`;
                  const addrLines = formatAddressLines({ street: c.street, apartment: c.apartment, city: c.city, state: c.state, pincode: c.pincode, country: c.country });
                  const sourceLabel = c.source === 'razorpay_magic' ? 'Magic Checkout' : c.source === 'checkout_failed' ? 'Checkout failed' : 'Razorpay sync';
                  return (
                    <tr key={c.id}>
                      <td>
                        <strong>{c.name || 'Unknown'}</strong>
                        <div className={styles.muted}>{c.phone || '—'}</div>
                        {c.email && <div className={styles.muted}>{c.email}</div>}
                        {addrLines.length > 0 && (
                          <div className={styles.muted} style={{ marginTop: '0.2rem', fontSize: '0.78rem', lineHeight: 1.35 }}>
                            {addrLines.map((line, idx) => (
                              <div key={idx}>{line}</div>
                            ))}
                          </div>
                        )}
                        <div className={styles.badgeRow} style={{ marginTop: '0.3rem' }}>
                          <Badge tone={c.source === 'checkout_failed' ? 'critical' : 'neutral'}>{sourceLabel}</Badge>
                          {c.orderId && (
                            <Link href={`/admin/orders/${c.orderId}`}>
                              <Badge tone={c.paymentStatus === 'Paid' ? 'good' : c.paymentStatus === 'Failed' ? 'critical' : 'warning'}>
                                {c.orderNumber || 'Order'}
                              </Badge>
                            </Link>
                          )}
                        </div>
                        {c.failureReason && <div className={styles.muted} style={{ marginTop: '0.2rem', fontSize: '0.75rem' }}>{c.failureReason}</div>}
                      </td>
                      <td>
                        {c.items.length ? (
                          c.items.map((i, idx) => (
                            <div key={idx}>
                              {i.name}
                              {i.variant ? ` (${i.variant})` : ''} × {i.quantity}
                            </div>
                          ))
                        ) : (
                          <span className={styles.muted}>—</span>
                        )}
                        {c.promoCodes?.length ? <div className={styles.muted}>Coupon: {c.promoCodes.join(', ')}</div> : null}
                      </td>
                      <td className={styles.num}>{inr(cartValue(c))}</td>
                      <td>
                        {formatDateTime(c.updatedAt)}
                        <div className={styles.badgeRow}>
                          {c.contactedAt && <Badge tone="info">WhatsApp {formatDateTime(c.contactedAt)}</Badge>}
                          {c.reminderSentAt && <Badge tone="info">Emailed {formatDateTime(c.reminderSentAt)}</Badge>}
                          {c.status === 'recovered' && (
                            <Badge tone="good">
                              Recovered{c.recoveredOrderId ? ' · ' : ''}
                              {c.recoveredOrderId && <Link href={`/admin/orders/${c.recoveredOrderId}`}>{c.recoveredOrderNumber || 'order'}</Link>}
                            </Badge>
                          )}
                        </div>
                      </td>
                      <td>
                        <div className={styles.actions} style={{ flexWrap: 'wrap', gap: '0.35rem' }}>
                          {c.status === 'open' && (
                            <>
                              {wa && (
                                <a
                                  href={wa}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className={`${styles.btn} ${styles.btnPrimary}`}
                                  onClick={() => act(c.id, 'contacted')}
                                  title="Open WhatsApp with a recovery message"
                                >
                                  <MessageCircle size={14} /> WhatsApp
                                </a>
                              )}
                              {c.email && (
                                <button
                                  className={styles.btn}
                                  disabled={!emailConfigured || isBusy('email')}
                                  title={emailConfigured ? 'Send a reminder email' : 'Email not configured'}
                                  onClick={() => act(c.id, 'email', `Reminder emailed to ${c.email}`)}
                                >
                                  <Mail size={14} /> {c.reminderSentAt ? 'Email again' : 'Email'}
                                </button>
                              )}
                              <button className={styles.btn} onClick={() => copyLink(c)} title="Copy checkout link">
                                <Copy size={14} /> Link
                              </button>
                              <button className={styles.btn} disabled={isBusy('recovered')} onClick={() => act(c.id, 'recovered', 'Marked as recovered')}>
                                <CheckCircle2 size={14} /> Recovered
                              </button>
                              <button className={styles.btn} disabled={isBusy('dismissed')} onClick={() => act(c.id, 'dismissed', 'Cart dismissed')}>
                                <XCircle size={14} /> Dismiss
                              </button>
                            </>
                          )}
                          {c.status !== 'open' && (
                            <button className={styles.btn} disabled={isBusy('open')} onClick={() => act(c.id, 'open', 'Cart reopened')}>
                              <RotateCcw size={14} /> Reopen
                            </button>
                          )}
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
  );
}
