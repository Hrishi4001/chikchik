'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { IndianRupee, ShoppingBag, Truck, AlertTriangle, Plus, Database, Palette, X, ExternalLink, Download, Users } from 'lucide-react';
import { useStore } from '@/context/StoreContext';
import { Badge, BarList, ColumnChart, PageHeader, StatTile } from '@/components/admin/ui';
import { useAdminDateRange } from '@/components/admin/DateRangeFilter';
import type { CustomDesignIdea } from '@/lib/customDesigns.server';
import {
  filterOrdersByRange,
  fulfillmentTone,
  inDateRange,
  inr,
  isSale,
  LOW_STOCK_THRESHOLD,
  paymentLabel,
  paymentTone,
  pctChange,
  salesSeries,
  toLocalDateKey,
  groupSum
} from '@/lib/admin';
import styles from './admin.module.css';

function fmtShortDate(iso: string) {
  try {
    return new Date(iso).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
  } catch {
    return iso;
  }
}

export default function AdminDashboard() {
  const router = useRouter();
  const { orders, products, loadSampleOrders, clearSampleOrders } = useStore();
  const { range } = useAdminDateRange();
  const [customDesigns, setCustomDesigns] = useState<CustomDesignIdea[] | null>(null);
  const [preview, setPreview] = useState<CustomDesignIdea | null>(null);
  const [visitorRaw, setVisitorRaw] = useState<{
    visits: { t: number; vh: string }[];
    events: { t: number; type: string }[];
  } | null>(null);

  useEffect(() => {
    fetch('/api/admin/custom-designs', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : Promise.reject()))
      .then((data: { ideas: CustomDesignIdea[] }) => setCustomDesigns(data.ideas))
      .catch(() => setCustomDesigns([]));
  }, []);

  useEffect(() => {
    fetch(`/api/admin/visitors?from=${range.start}&to=${range.end}`, { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : Promise.reject()))
      .then((data: { visits?: { t: number; vh: string }[]; events?: { t: number; type: string }[] }) => {
        setVisitorRaw({ visits: data.visits ?? [], events: data.events ?? [] });
      })
      .catch(() => setVisitorRaw(null));
  }, [range.start, range.end]);

  const visitorSummary = (() => {
    if (!visitorRaw) return null;
    const curVisits = visitorRaw.visits.filter((v) => inDateRange(v.t, range.start, range.end));
    const prevVisits = visitorRaw.visits.filter((v) => inDateRange(v.t, range.prevStart, range.prevEnd));
    const unique = (rows: { t: number; vh: string }[]) =>
      new Set(rows.map((v) => `${toLocalDateKey(v.t)}|${v.vh}`)).size;
    const actions = visitorRaw.events.filter((e) => inDateRange(e.t, range.start, range.end) && e.type !== 'page_leave').length;
    return {
      visitors: unique(curVisits),
      prevVisitors: unique(prevVisits),
      views: curVisits.length,
      actions,
    };
  })();

  useEffect(() => {
    if (!preview) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPreview(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [preview]);

  const current = filterOrdersByRange(orders, range.start, range.end);
  const previous = filterOrdersByRange(orders, range.prevStart, range.prevEnd);
  const sales = current.filter(isSale);
  const prevSales = previous.filter(isSale);
  const revenue = sales.reduce((s, o) => s + o.total, 0);
  const prevRevenue = prevSales.reduce((s, o) => s + o.total, 0);
  const aov = sales.length ? revenue / sales.length : 0;
  const prevAov = prevSales.length ? prevRevenue / prevSales.length : 0;

  const toFulfil = current.filter((o) => isSale(o) && ['Processing', 'Packing', 'Quality Check'].includes(o.fulfillmentStatus));
  const failedPayments = current.filter((o) => o.paymentStatus === 'Failed').length;
  const lowStock = products.filter((p) => p.stockCount <= LOW_STOCK_THRESHOLD).sort((a, b) => a.stockCount - b.stockCount);
  const hasSample = orders.some((o) => o.isSample);

  const scopedDesigns = customDesigns
    ? customDesigns.filter((item) => inDateRange(new Date(item.createdAt).getTime(), range.start, range.end))
    : null;

  const series = salesSeries(orders, range);
  const topProducts = groupSum(
    sales.flatMap((o) => o.items),
    (i) => i.productTitle,
    (i) => i.price * i.quantity
  );

  return (
    <>
      <PageHeader
        title="Dashboard"
        subtitle={`${range.label} · ${range.comparisonLabel}`}
        actions={
          <>
            {hasSample && (
              <button className={styles.btn} onClick={clearSampleOrders}>
                Remove sample data
              </button>
            )}
            <Link href="/admin/products/new" className={styles.btnPrimary}>
              <Plus size={15} /> Add product
            </Link>
          </>
        }
      />

      {orders.length === 0 && (
        <div className={styles.banner}>
          <span>No orders yet. Orders placed through checkout appear here automatically.</span>
          <button className={styles.btn} onClick={loadSampleOrders}>
            <Database size={15} /> Load sample orders
          </button>
        </div>
      )}

      <div className={styles.kpis}>
        <StatTile label="Net sales" value={inr(revenue)} delta={pctChange(revenue, prevRevenue)} hint={range.comparisonLabel} icon={<IndianRupee size={16} />} />
        <StatTile label="Orders" value={sales.length} delta={pctChange(sales.length, prevSales.length)} hint={range.comparisonLabel} icon={<ShoppingBag size={16} />} />
        <StatTile label="Avg. order value" value={inr(aov)} delta={pctChange(aov, prevAov)} hint={range.comparisonLabel} />
        <StatTile label="To fulfil" value={toFulfil.length} hint={`${failedPayments} failed payment${failedPayments === 1 ? '' : 's'}`} icon={<Truck size={16} />} />
        <StatTile
          label="Visitors"
          value={visitorSummary ? visitorSummary.visitors.toLocaleString('en-IN') : '—'}
          delta={visitorSummary ? pctChange(visitorSummary.visitors, visitorSummary.prevVisitors) : undefined}
          hint={visitorSummary ? `${visitorSummary.views} views · ${visitorSummary.actions} actions` : 'Loading…'}
          icon={<Users size={16} />}
        />
        <StatTile
          label="Custom designs"
          value={scopedDesigns ? scopedDesigns.length : '—'}
          hint={range.label}
          icon={<Palette size={16} />}
        />
      </div>

      <section className={styles.card} style={{ marginBottom: '1rem' }}>
        <div className={styles.cardHeader}>
          <h2>Custom lighter designs</h2>
          <Link href="/admin/custom-designs">All custom designs →</Link>
        </div>
        {!scopedDesigns ? (
          <div className={styles.empty}>Loading custom lighter designs…</div>
        ) : scopedDesigns.length === 0 ? (
          <div className={styles.empty}>
            No custom lighter designs uploaded in {range.label.toLowerCase()}.
          </div>
        ) : (
          <div className={styles.designStrip}>
            {scopedDesigns.slice(0, 6).map((item) => (
              <div key={item.id} className={styles.designCard}>
                <button
                  type="button"
                  className={styles.designPreviewBtn}
                  onClick={() => setPreview(item)}
                  title="Preview full custom lighter design"
                >
                  <img src={item.imageUrl} alt={item.originalFileName} />
                </button>
                <div className={styles.designBody}>
                  <div className={styles.designMeta}>
                    <strong>{item.phone}</strong>
                    <span className={styles.muted}>{fmtShortDate(item.createdAt)}</span>
                  </div>
                  {item.idea && <p className={styles.designNote}>{item.idea}</p>}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <div className={styles.twoCol}>
        <section className={styles.card}>
          <div className={styles.cardHeader}>
            <h2>{range.isSingleDay ? 'Hourly net sales' : 'Daily net sales'}</h2>
            <Link href="/admin/analytics">Analytics →</Link>
          </div>
          <ColumnChart
            data={series}
            value={(d) => d.revenue}
            label={(d) => d.label}
            formatValue={(v) => inr(v)}
            formatAxis={(v) => inr(v, true)}
            tooltipExtra={(d) => `${d.orders} order${d.orders === 1 ? '' : 's'}`}
            caption={`${range.isSingleDay ? 'Hourly' : 'Daily'} net sales, ${range.label}`}
          />
        </section>

        <section className={styles.card}>
          <div className={styles.cardHeader}>
            <h2>Top products · {range.label}</h2>
          </div>
          <BarList rows={topProducts} formatValue={(v) => inr(v, true)} limit={5} />
        </section>
      </div>

      <div className={styles.twoCol}>
        <section className={styles.card}>
          <div className={styles.cardHeader}>
            <h2>Recent orders</h2>
            <Link href="/admin/orders">All orders →</Link>
          </div>
          {current.length === 0 ? (
            <div className={styles.empty}>No orders in {range.label.toLowerCase()}</div>
          ) : (
            <div className={styles.tableWrap}>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th>Order</th>
                    <th>Customer</th>
                    <th>Payment</th>
                    <th>Status</th>
                    <th className={styles.num}>Total</th>
                  </tr>
                </thead>
                <tbody>
                  {current.slice(0, 8).map((o) => (
                    <tr key={o.id} className={styles.rowLink} onClick={() => router.push(`/admin/orders/${o.id}`)}>
                      <td>
                        <Link href={`/admin/orders/${o.id}`} onClick={(e) => e.stopPropagation()}>
                          <strong>{o.orderNumber}</strong>
                        </Link>
                        <div className={styles.muted}>{o.date}</div>
                      </td>
                      <td>{o.customerName}</td>
                      <td>
                        <Badge tone={paymentTone(o.paymentStatus)}>{paymentLabel(o)}</Badge>
                      </td>
                      <td>
                        <Badge tone={fulfillmentTone(o.fulfillmentStatus)}>{o.fulfillmentStatus}</Badge>
                      </td>
                      <td className={styles.num}>{inr(o.total)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className={styles.card}>
          <div className={styles.cardHeader}>
            <h2>Low stock</h2>
            <Link href="/admin/products">Products →</Link>
          </div>
          {lowStock.length === 0 ? (
            <div className={styles.empty}>All products have more than {LOW_STOCK_THRESHOLD} in stock</div>
          ) : (
            <div className={styles.barList}>
              {lowStock.slice(0, 6).map((p) => (
                <Link key={p.id} href={`/admin/products/${p.id}`} style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                  <img src={p.images[0]} alt="" className={styles.thumb} />
                  <span style={{ flex: 1, minWidth: 0, fontSize: '0.84rem' }}>{p.title}</span>
                  <Badge tone={p.stockCount === 0 ? 'critical' : 'warning'}>
                    {p.stockCount === 0 ? (
                      <>
                        <AlertTriangle size={11} /> Out
                      </>
                    ) : (
                      `${p.stockCount} left`
                    )}
                  </Badge>
                </Link>
              ))}
            </div>
          )}
        </section>
      </div>
      {preview && (
        <div className={styles.lightboxBackdrop} onClick={() => setPreview(null)} role="dialog" aria-modal="true" aria-label="Custom lighter design preview">
          <div className={styles.lightboxPanel} onClick={(e) => e.stopPropagation()}>
            <div className={styles.lightboxHeader}>
              <div>
                <strong>{preview.originalFileName}</strong>
                <div className={styles.muted}>
                  {preview.phone} · {preview.email}
                </div>
              </div>
              <button type="button" className={styles.iconBtn} onClick={() => setPreview(null)} aria-label="Close preview">
                <X size={18} />
              </button>
            </div>
            <div className={styles.lightboxImageWrap}>
              <img src={preview.imageUrl} alt={preview.originalFileName} />
            </div>
            <div className={styles.lightboxDetails}>
              <div>{preview.idea ? preview.idea : <span className={styles.muted}>No note added</span>}</div>
              <div className={styles.designActions}>
                <a href={preview.imageUrl} download={`${preview.imageKey}.webp`} className={styles.btn}>
                  <Download size={14} /> Download
                </a>
                <a href={preview.imageUrl} target="_blank" rel="noreferrer" className={styles.btn}>
                  <ExternalLink size={14} /> Open
                </a>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
