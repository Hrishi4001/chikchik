'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { Trash2, PlusCircle } from 'lucide-react';
import { useAdminDateRange } from '@/components/admin/DateRangeFilter';
import { inDateRange } from '@/lib/admin';
import type { AdminPreorderOverview, ManualPreorderSource } from '@/lib/preorderCounts.server';
import styles from '../admin.module.css';

const SOURCE_LABELS: Record<ManualPreorderSource, string> = {
  whatsapp: 'WhatsApp',
  offline: 'Offline / Event',
  wholesale: 'Wholesale'
};

export default function AdminPreordersPage() {
  const { range } = useAdminDateRange();
  const [data, setData] = useState<AdminPreorderOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const [productId, setProductId] = useState('');
  const [units, setUnits] = useState('1');
  const [source, setSource] = useState<ManualPreorderSource>('whatsapp');
  const [customerName, setCustomerName] = useState('');
  const [note, setNote] = useState('');

  useEffect(() => {
    let alive = true;
    fetch('/api/admin/preorders', { cache: 'no-store' })
      .then((res) => {
        if (!res.ok) throw new Error('Could not load pre-order counts');
        return res.json() as Promise<AdminPreorderOverview>;
      })
      .then((json) => {
        if (!alive) return;
        setData(json);
        if (json.products.length > 0) {
          setProductId((prev) => prev || json.products[0].productId);
        }
      })
      .catch((err) => {
        if (alive) setError(err instanceof Error ? err.message : 'Failed to load');
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setSubmitting(true);
    try {
      const res = await fetch('/api/admin/preorders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          productId,
          units: Number(units),
          source,
          customerName,
          note
        })
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error || 'Could not log pre-order');
      setData({ totals: json.totals, products: json.products, entries: json.entries });
      setUnits('1');
      setCustomerName('');
      setNote('');
      setNotice('Pre-order logged and storefront count updated.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to log');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Remove this logged offline pre-order? The count will adjust automatically.')) return;
    setError(null);
    setNotice(null);
    try {
      const res = await fetch(`/api/admin/preorders?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error || 'Could not remove entry');
      setData(json as AdminPreorderOverview);
      setNotice('Entry removed and count adjusted.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to remove');
    }
  };

  const scopedEntries = useMemo(() => {
    if (!data) return [];
    return data.entries.filter((entry) =>
      inDateRange(new Date(entry.recordedAt).getTime(), range.start, range.end)
    );
  }, [data, range.start, range.end]);

  return (
    <div>
      <div className={styles.pageHeader}>
        <div>
          <h1 className={styles.pageTitle}>Pre-orders</h1>
          <p className={styles.pageSub}>Track paid website orders and log genuine WhatsApp, offline, or wholesale pre-orders · Offline log filtered to {range.label}</p>
        </div>
      </div>

      {loading && <div className={styles.empty}>Loading pre-order counts…</div>}
      {error && <div className={styles.empty} style={{ color: '#B91C1C' }}>{error}</div>}
      {notice && <p style={{ color: '#15803D', fontWeight: 600, fontSize: '0.88rem', margin: '0 0 1rem' }}>{notice}</p>}

      {data && (
        <>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '0.85rem', marginBottom: '1.25rem' }}>
            <div className={styles.card} style={{ padding: '1rem' }}>
              <div style={{ fontSize: '0.75rem', color: '#6B7280', fontWeight: 600 }}>TOTAL CLAIMED</div>
              <div style={{ fontSize: '1.6rem', fontWeight: 700, marginTop: '0.2rem' }}>{data.totals.totalUnits}</div>
              <div style={{ fontSize: '0.78rem', color: '#6B7280' }}>{data.totals.totalOrders} orders</div>
            </div>
            <div className={styles.card} style={{ padding: '1rem' }}>
              <div style={{ fontSize: '0.75rem', color: '#6B7280', fontWeight: 600 }}>WEBSITE PAID</div>
              <div style={{ fontSize: '1.6rem', fontWeight: 700, marginTop: '0.2rem' }}>{data.totals.realUnits}</div>
              <div style={{ fontSize: '0.78rem', color: '#6B7280' }}>{data.totals.realOrders} orders</div>
            </div>
            <div className={styles.card} style={{ padding: '1rem' }}>
              <div style={{ fontSize: '0.75rem', color: '#6B7280', fontWeight: 600 }}>OFFLINE / WA / WHOLESALE</div>
              <div style={{ fontSize: '1.6rem', fontWeight: 700, marginTop: '0.2rem' }}>{data.totals.manualUnits}</div>
              <div style={{ fontSize: '0.78rem', color: '#6B7280' }}>{data.totals.manualOrders} entries</div>
            </div>
            <div className={styles.card} style={{ padding: '1rem' }}>
              <div style={{ fontSize: '0.75rem', color: '#6B7280', fontWeight: 600 }}>REMAINING (DROP 01)</div>
              <div style={{ fontSize: '1.6rem', fontWeight: 700, marginTop: '0.2rem' }}>{data.totals.totalRemaining}</div>
              <div style={{ fontSize: '0.78rem', color: '#6B7280' }}>of {data.totals.totalCapacity} pcs</div>
            </div>
          </div>

          <section className={styles.card} style={{ padding: '1.1rem', marginBottom: '1.25rem' }}>
            <h2 style={{ fontSize: '1rem', fontWeight: 700, margin: '0 0 0.85rem', display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
              <PlusCircle size={16} /> Log genuine offline pre-order
            </h2>
            <form onSubmit={handleSubmit} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '0.75rem', alignItems: 'end' }}>
              <label style={{ display: 'flex', flexDirection: 'column', gap: '0.3rem', fontSize: '0.8rem', fontWeight: 600 }}>
                Lighter
                <select value={productId} onChange={(e) => setProductId(e.target.value)} required style={{ padding: '0.55rem 0.65rem', borderRadius: 8, border: '1px solid #D1D5DB', background: '#fff' }}>
                  {data.products.map((p) => (
                    <option key={p.productId} value={p.productId}>
                      {p.editionNumber ? `${p.editionNumber} · ` : ''}{p.title}
                    </option>
                  ))}
                </select>
              </label>

              <label style={{ display: 'flex', flexDirection: 'column', gap: '0.3rem', fontSize: '0.8rem', fontWeight: 600 }}>
                Quantity
                <input type="number" min={1} max={500} value={units} onChange={(e) => setUnits(e.target.value)} required style={{ padding: '0.55rem 0.65rem', borderRadius: 8, border: '1px solid #D1D5DB' }} />
              </label>

              <label style={{ display: 'flex', flexDirection: 'column', gap: '0.3rem', fontSize: '0.8rem', fontWeight: 600 }}>
                Channel
                <select value={source} onChange={(e) => setSource(e.target.value as ManualPreorderSource)} style={{ padding: '0.55rem 0.65rem', borderRadius: 8, border: '1px solid #D1D5DB', background: '#fff' }}>
                  <option value="whatsapp">WhatsApp</option>
                  <option value="offline">Offline / Event</option>
                  <option value="wholesale">Wholesale</option>
                </select>
              </label>

              <label style={{ display: 'flex', flexDirection: 'column', gap: '0.3rem', fontSize: '0.8rem', fontWeight: 600 }}>
                Buyer / reference (optional)
                <input type="text" placeholder="e.g. Rohan / Pop-up stall" value={customerName} onChange={(e) => setCustomerName(e.target.value)} style={{ padding: '0.55rem 0.65rem', borderRadius: 8, border: '1px solid #D1D5DB' }} />
              </label>

              <label style={{ display: 'flex', flexDirection: 'column', gap: '0.3rem', fontSize: '0.8rem', fontWeight: 600 }}>
                Payment / note (optional)
                <input type="text" placeholder="e.g. UPI received" value={note} onChange={(e) => setNote(e.target.value)} style={{ padding: '0.55rem 0.65rem', borderRadius: 8, border: '1px solid #D1D5DB' }} />
              </label>

              <button type="submit" disabled={submitting} style={{ padding: '0.6rem 1rem', borderRadius: 8, border: 'none', background: '#111827', color: '#fff', fontWeight: 600, cursor: 'pointer', height: 38 }}>
                {submitting ? 'Saving…' : 'Log pre-order'}
              </button>
            </form>
          </section>

          <section className={styles.card} style={{ padding: '1.1rem', marginBottom: '1.25rem', overflowX: 'auto' }}>
            <h2 style={{ fontSize: '1rem', fontWeight: 700, margin: '0 0 0.75rem' }}>Per-piece breakdown</h2>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.86rem' }}>
              <thead>
                <tr style={{ textAlign: 'left', borderBottom: '1px solid #E5E7EB', color: '#6B7280' }}>
                  <th style={{ padding: '0.55rem 0.5rem' }}>Edition</th>
                  <th style={{ padding: '0.55rem 0.5rem' }}>Website Paid</th>
                  <th style={{ padding: '0.55rem 0.5rem' }}>Offline / WA</th>
                  <th style={{ padding: '0.55rem 0.5rem' }}>Total Claimed</th>
                  <th style={{ padding: '0.55rem 0.5rem' }}>Remaining</th>
                </tr>
              </thead>
              <tbody>
                {data.products.map((p) => (
                  <tr key={p.productId} style={{ borderBottom: '1px solid #F3F4F6' }}>
                    <td style={{ padding: '0.6rem 0.5rem', fontWeight: 600 }}>
                      {p.editionNumber ? `${p.editionNumber} · ` : ''}{p.title}
                    </td>
                    <td style={{ padding: '0.6rem 0.5rem' }}>{p.realUnits}</td>
                    <td style={{ padding: '0.6rem 0.5rem' }}>{p.manualUnits}</td>
                    <td style={{ padding: '0.6rem 0.5rem', fontWeight: 700 }}>{p.totalUnits} / {p.editionSize}</td>
                    <td style={{ padding: '0.6rem 0.5rem' }}>{p.remaining}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>

          <section className={styles.card} style={{ padding: '1.1rem', overflowX: 'auto' }}>
            <h2 style={{ fontSize: '1rem', fontWeight: 700, margin: '0 0 0.75rem' }}>Offline / WhatsApp / Wholesale log · {range.label}</h2>
            {scopedEntries.length === 0 ? (
              <p style={{ margin: 0, color: '#6B7280', fontSize: '0.86rem' }}>No offline pre-orders logged in {range.label.toLowerCase()}.</p>
            ) : (
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.86rem' }}>
                <thead>
                  <tr style={{ textAlign: 'left', borderBottom: '1px solid #E5E7EB', color: '#6B7280' }}>
                    <th style={{ padding: '0.55rem 0.5rem' }}>When</th>
                    <th style={{ padding: '0.55rem 0.5rem' }}>Lighter</th>
                    <th style={{ padding: '0.55rem 0.5rem' }}>Qty</th>
                    <th style={{ padding: '0.55rem 0.5rem' }}>Channel</th>
                    <th style={{ padding: '0.55rem 0.5rem' }}>Reference</th>
                    <th style={{ padding: '0.55rem 0.5rem' }}>Note</th>
                    <th style={{ padding: '0.55rem 0.5rem' }} />
                  </tr>
                </thead>
                <tbody>
                  {scopedEntries.map((entry) => (
                    <tr key={entry.id} style={{ borderBottom: '1px solid #F3F4F6' }}>
                      <td style={{ padding: '0.6rem 0.5rem', whiteSpace: 'nowrap' }}>
                        {new Date(entry.recordedAt).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
                      </td>
                      <td style={{ padding: '0.6rem 0.5rem', fontWeight: 600 }}>{entry.productTitle}</td>
                      <td style={{ padding: '0.6rem 0.5rem', fontWeight: 700 }}>{entry.units}</td>
                      <td style={{ padding: '0.6rem 0.5rem' }}>{SOURCE_LABELS[entry.source]}</td>
                      <td style={{ padding: '0.6rem 0.5rem' }}>{entry.customerName || '—'}</td>
                      <td style={{ padding: '0.6rem 0.5rem' }}>{entry.note || '—'}</td>
                      <td style={{ padding: '0.6rem 0.5rem', textAlign: 'right' }}>
                        <button type="button" onClick={() => handleDelete(entry.id)} aria-label="Remove entry" style={{ background: 'none', border: 'none', color: '#B91C1C', cursor: 'pointer', padding: '0.25rem' }}>
                          <Trash2 size={15} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </section>
        </>
      )}
    </div>
  );
}
