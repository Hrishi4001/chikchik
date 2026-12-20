'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Search, Download, MessageCircle } from 'lucide-react';
import { useStore } from '@/context/StoreContext';
import { Badge, PageHeader } from '@/components/admin/ui';
import { useAdminDateRange } from '@/components/admin/DateRangeFilter';
import { downloadCsv, filterOrdersByRange, formatAddressOneLine, fulfillmentTone, inr, isSale, itemCount, orderTime, paymentLabel, paymentTone } from '@/lib/admin';
import {
  buildWhatsAppSendUrl,
  defaultTemplateForStatus,
  renderWhatsAppOrderMessage,
  WHATSAPP_TEMPLATE_LIST,
} from '@/lib/whatsappTemplates';
import type { FulfillmentStatus, Order, PaymentStatus } from '@/lib/types';
import styles from '../admin.module.css';

const FULFILLMENT: (FulfillmentStatus | 'All')[] = ['All', 'Processing', 'Packing', 'Quality Check', 'Dispatched', 'Delivered', 'Cancelled'];
const PAYMENT: (PaymentStatus | 'All')[] = ['All', 'Paid', 'Pending', 'Failed', 'Refunded'];

type OrderTab = 'successful' | 'unpaid' | 'all';
const ORDER_TABS: { id: OrderTab; label: string }[] = [
  { id: 'successful', label: 'Successful' },
  { id: 'unpaid', label: 'Failed / Pending' },
  { id: 'all', label: 'All' }
];
/** Paid, or confirmed COD, and not cancelled/refunded. */
const isSuccessful = isSale;
/** Online payment that failed or never completed. */
const isUnpaid = (o: Order) => o.paymentStatus === 'Failed' || (o.paymentStatus === 'Pending' && o.paymentMethod !== 'COD');
const inTab = (o: Order, tab: OrderTab) => (tab === 'successful' ? isSuccessful(o) : tab === 'unpaid' ? isUnpaid(o) : true);

export default function AdminOrdersPage() {
  const router = useRouter();
  const { orders } = useStore();
  const { range } = useAdminDateRange();
  const [query, setQuery] = useState('');
  const [fulfillment, setFulfillment] = useState<(typeof FULFILLMENT)[number]>('All');
  const [payment, setPayment] = useState<(typeof PAYMENT)[number]>('All');
  const [sort, setSort] = useState<'newest' | 'oldest' | 'total'>('newest');
  const [tab, setTab] = useState<OrderTab>('successful');

  const scopedOrders = useMemo(
    () => filterOrdersByRange(orders, range.start, range.end),
    [orders, range.start, range.end]
  );

  const tabCounts = useMemo(
    () => ({
      successful: scopedOrders.filter(isSuccessful).length,
      unpaid: scopedOrders.filter(isUnpaid).length,
      all: scopedOrders.length
    }),
    [scopedOrders]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return scopedOrders
      .filter((o) => inTab(o, tab))
      .filter((o) => fulfillment === 'All' || o.fulfillmentStatus === fulfillment)
      .filter((o) => payment === 'All' || o.paymentStatus === payment)
      .filter(
        (o) =>
          !q ||
          [
            o.orderNumber,
            o.customerName,
            o.customerEmail,
            o.customerPhone,
            o.shippingAddress.street,
            o.shippingAddress.city,
            o.shippingAddress.state,
            o.shippingAddress.pincode,
            o.payment?.gatewayOrderId,
            o.payment?.gatewayPaymentId
          ]
            .filter(Boolean)
            .some((v) => v!.toLowerCase().includes(q))
      )
      .sort((a, b) => (sort === 'total' ? b.total - a.total : sort === 'oldest' ? orderTime(a) - orderTime(b) : orderTime(b) - orderTime(a)));
  }, [scopedOrders, query, fulfillment, payment, sort, tab]);

  const exportCsv = () =>
    downloadCsv(`orders-${new Date().toISOString().slice(0, 10)}.csv`, [
      ['Order', 'Date', 'Customer', 'Email', 'Phone', 'Address', 'City', 'State', 'Pincode', 'Items', 'Subtotal', 'Discount', 'Shipping', 'Total', 'Method', 'Payment', 'Payment ID', 'Gateway Order ID', 'Fulfilment', 'Tracking'],
      ...filtered.map((o) => [
        o.orderNumber,
        o.createdAt || o.date,
        o.customerName,
        o.customerEmail,
        o.customerPhone,
        [o.shippingAddress.street, o.shippingAddress.apartment].filter(Boolean).join(', '),
        o.shippingAddress.city,
        o.shippingAddress.state,
        o.shippingAddress.pincode,
        itemCount(o),
        o.subtotal,
        o.discount,
        o.shippingFee,
        o.total,
        o.paymentMethod,
        o.paymentStatus,
        o.payment?.gatewayPaymentId || '',
        o.payment?.gatewayOrderId || '',
        o.fulfillmentStatus,
        o.trackingNumber || ''
      ])
    ]);

  return (
    <>
      <PageHeader
        title="Orders"
        subtitle={`${filtered.length} of ${scopedOrders.length} orders · ${range.label}`}
        actions={
          <button className={styles.btn} onClick={exportCsv} disabled={!filtered.length}>
            <Download size={15} /> Export CSV
          </button>
        }
      />

      <div className={styles.tabBar} role="tablist" aria-label="Order status">
        {ORDER_TABS.map(({ id, label }) => (
          <button
            key={id}
            role="tab"
            aria-selected={tab === id}
            className={`${styles.tabBtn} ${tab === id ? styles.tabBtnActive : ''}`}
            onClick={() => setTab(id)}
          >
            {label} ({tabCounts[id]})
          </button>
        ))}
      </div>

      <div className={styles.toolbar}>
        <label className={styles.search}>
          <Search size={15} color="#616161" />
          <input placeholder="Search order #, customer, email, phone, city" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search orders" />
        </label>
        <select className={styles.select} value={fulfillment} onChange={(e) => setFulfillment(e.target.value as typeof fulfillment)} aria-label="Fulfilment status">
          {FULFILLMENT.map((s) => (
            <option key={s} value={s}>
              {s === 'All' ? 'All fulfilment' : s}
            </option>
          ))}
        </select>
        <select className={styles.select} value={payment} onChange={(e) => setPayment(e.target.value as typeof payment)} aria-label="Payment status">
          {PAYMENT.map((s) => (
            <option key={s} value={s}>
              {s === 'All' ? 'All payments' : s}
            </option>
          ))}
        </select>
        <select className={styles.select} value={sort} onChange={(e) => setSort(e.target.value as typeof sort)} aria-label="Sort">
          <option value="newest">Newest first</option>
          <option value="oldest">Oldest first</option>
          <option value="total">Highest total</option>
        </select>
      </div>

      <section className={styles.card}>
        {filtered.length === 0 ? (
          <div className={styles.empty}>{!orders.length ? 'No orders yet' : tab === 'unpaid' && !tabCounts.unpaid ? 'No failed or pending orders' : 'No orders match these filters'}</div>
        ) : (
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Order</th>
                  <th>Customer</th>
                  <th>Items</th>
                  <th>Method</th>
                  <th>Payment</th>
                  <th>Fulfilment</th>
                  <th>WhatsApp</th>
                  <th className={styles.num}>Total</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((o) => {
                  const defaultTpl = defaultTemplateForStatus(o.fulfillmentStatus);
                  const tplLabel = WHATSAPP_TEMPLATE_LIST.find((t) => t.key === defaultTpl)?.shortLabel ?? 'Confirmed';
                  const waHref = buildWhatsAppSendUrl(o.customerPhone, renderWhatsAppOrderMessage(defaultTpl, o));
                  return (
                    <tr key={o.id} className={styles.rowLink} onClick={() => router.push(`/admin/orders/${o.id}`)}>
                      <td>
                        <Link href={`/admin/orders/${o.id}`} onClick={(e) => e.stopPropagation()}>
                          <strong>{o.orderNumber}</strong>
                        </Link>
                        <div className={styles.muted}>{o.date}</div>
                      </td>
                      <td>
                        <strong>{o.customerName}</strong>
                        {o.customerPhone && <div className={styles.muted}>{o.customerPhone}</div>}
                        {formatAddressOneLine(o.shippingAddress) ? (
                          <div className={styles.muted} style={{ fontSize: '0.78rem', maxWidth: 260 }}>
                            {formatAddressOneLine(o.shippingAddress)}
                          </div>
                        ) : null}
                      </td>
                      <td>{itemCount(o)}</td>
                      <td>{o.paymentMethod}</td>
                      <td>
                        <Badge tone={paymentTone(o.paymentStatus)}>{paymentLabel(o)}</Badge>
                      </td>
                      <td>
                        <Badge tone={fulfillmentTone(o.fulfillmentStatus)}>{o.fulfillmentStatus}</Badge>
                      </td>
                      <td onClick={(e) => e.stopPropagation()}>
                        {waHref ? (
                          <a
                            href={waHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            className={styles.btn}
                            style={{ padding: '0.3rem 0.55rem', fontSize: '0.75rem', display: 'inline-flex', alignItems: 'center', gap: '0.3rem', textDecoration: 'none', whiteSpace: 'nowrap' }}
                            title={`Send "${tplLabel}" WhatsApp message to ${o.customerName}`}
                          >
                            <MessageCircle size={13} /> {tplLabel}
                          </a>
                        ) : (
                          <span className={styles.muted}>—</span>
                        )}
                      </td>
                      <td className={styles.num}>{inr(o.total)}</td>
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
