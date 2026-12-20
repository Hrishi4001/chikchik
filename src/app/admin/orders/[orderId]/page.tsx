'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft, Printer, Mail, Phone, Truck, RefreshCw, ExternalLink, Calendar, MessageCircle, Copy } from 'lucide-react';
import { useStore } from '@/context/StoreContext';
import { Badge, PageHeader } from '@/components/admin/ui';
import { formatAddressLines, formatDateTime, FULFILLMENT_FLOW, fulfillmentTone, inr, paymentLabel, paymentTone } from '@/lib/admin';
import {
  buildWhatsAppSendUrl,
  defaultTemplateForStatus,
  renderWhatsAppOrderMessage,
  WHATSAPP_TEMPLATE_LIST,
  type WhatsAppTemplateKey,
} from '@/lib/whatsappTemplates';
import type { FulfillmentStatus, Order } from '@/lib/types';
import styles from '../../admin.module.css';

function tomorrowDate() {
  const d = new Date(Date.now() + 86400000);
  return d.toISOString().slice(0, 10);
}

export default function AdminOrderDetailPage() {
  const { orderId } = useParams<{ orderId: string }>();
  const { orders, recordOrder, updateOrder, updateOrderStatus, showToast } = useStore();
  const order = orders.find((o) => o.id === orderId);

  const [courier, setCourier] = useState(order?.courier || '');
  const [tracking, setTracking] = useState(order?.trackingNumber || '');
  const orderSyncKey = `${order?.courier ?? ''}|${order?.trackingNumber ?? ''}`;
  const [lastOrderSyncKey, setLastOrderSyncKey] = useState(orderSyncKey);
  if (lastOrderSyncKey !== orderSyncKey) {
    setLastOrderSyncKey(orderSyncKey);
    if (order?.courier !== undefined) setCourier(order.courier || '');
    if (order?.trackingNumber !== undefined) setTracking(order.trackingNumber || '');
  }
  const [note, setNote] = useState('');
  const [confirming, setConfirming] = useState<'cancel' | 'refund' | 'delhivery-cancel' | null>(null);
  const [waTemplate, setWaTemplate] = useState<WhatsAppTemplateKey>(() =>
    order ? defaultTemplateForStatus(order.fulfillmentStatus) : 'order_confirmed',
  );
  const [waDraft, setWaDraft] = useState<string>(() =>
    order ? renderWhatsAppOrderMessage(defaultTemplateForStatus(order.fulfillmentStatus), order) : '',
  );
  const waSyncKey = order ? `${order.id}|${order.fulfillmentStatus}` : '';
  const [lastWaSyncKey, setLastWaSyncKey] = useState(waSyncKey);
  if (order && lastWaSyncKey !== waSyncKey) {
    const nextKey = defaultTemplateForStatus(order.fulfillmentStatus);
    setLastWaSyncKey(waSyncKey);
    setWaTemplate(nextKey);
    setWaDraft(renderWhatsAppOrderMessage(nextKey, order));
  }

  // Delhivery controls
  const [delhiveryStatus, setDelhiveryStatus] = useState<{ configured: boolean; env: string; pickupLocation: string; pickupLocations: string[] } | null>(null);
  const [pickupLocation, setPickupLocation] = useState('Home');
  const [shippingMode, setShippingMode] = useState<'Surface' | 'Express'>(order?.shippingMethod === 'express' ? 'Express' : 'Surface');
  const [weightGrams, setWeightGrams] = useState('200');
  const [pickupDate, setPickupDate] = useState(tomorrowDate);
  const [pickupTime, setPickupTime] = useState('14:00:00');
  const [delhiveryBusy, setDelhiveryBusy] = useState<string | null>(null);
  const [delhiveryError, setDelhiveryError] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/admin/shipping/status', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d) {
          setDelhiveryStatus(d);
          if (d.pickupLocation) setPickupLocation(d.pickupLocation);
        }
      })
      .catch(() => {});
  }, []);

  if (!order) {
    return (
      <div className={styles.empty}>
        Order not found. <Link href="/admin/orders">Back to orders</Link>
      </div>
    );
  }

  const isCancelled = order.fulfillmentStatus === 'Cancelled';
  const flowIndex = FULFILLMENT_FLOW.indexOf(order.fulfillmentStatus);
  const next = !isCancelled && flowIndex < FULFILLMENT_FLOW.length - 1 ? FULFILLMENT_FLOW[flowIndex + 1] : null;
  const canFulfil = order.paymentStatus === 'Paid' || (order.paymentMethod === 'COD' && order.paymentStatus === 'Pending');
  const attempts = order.payment?.attempts || [];

  const advance = (status: FulfillmentStatus) => {
    if (status === 'Dispatched' && !order.trackingNumber && !tracking.trim()) {
      showToast('Add a tracking number before marking as dispatched', 'error');
      return;
    }
    if (status === 'Dispatched' && tracking.trim() && tracking.trim() !== order.trackingNumber) {
      updateOrder(order.id, { courier: courier.trim() || undefined, trackingNumber: tracking.trim() });
    }
    updateOrderStatus(order.id, status);
  };

  const saveShipping = () => {
    updateOrder(
      order.id,
      { courier: courier.trim() || undefined, trackingNumber: tracking.trim() || undefined },
      { label: 'Shipping details updated', note: [courier.trim(), tracking.trim()].filter(Boolean).join(' · ') }
    );
    showToast('Shipping details saved', 'success');
  };

  const markCodCollected = () => {
    updateOrder(
      order.id,
      (o) => ({ paymentStatus: 'Paid', payment: { ...(o.payment || { provider: 'cod', attempts: [] }), paidAt: new Date().toISOString() } }),
      { label: 'COD payment collected', note: inr(order.total) }
    );
    showToast('Payment marked as collected', 'success');
  };

  // TODO: when Razorpay is live, call a server route that hits POST /v1/payments/:id/refund before updating state.
  const refund = () => {
    updateOrder(
      order.id,
      (o) => ({
        paymentStatus: 'Refunded',
        fulfillmentStatus: o.fulfillmentStatus === 'Delivered' ? o.fulfillmentStatus : 'Cancelled',
        payment: { ...(o.payment || { provider: 'cod', attempts: [] }), refundedAt: new Date().toISOString(), refundAmount: o.total }
      }),
      { label: 'Refund issued', note: inr(order.total) }
    );
    setConfirming(null);
    showToast('Order refunded', 'info');
  };

  const cancel = () => {
    updateOrderStatus(order.id, 'Cancelled', order.paymentStatus === 'Paid' ? 'Payment still captured — issue a refund' : undefined);
    setConfirming(null);
  };

  const addNote = () => {
    if (!note.trim()) return;
    updateOrder(order.id, {}, { label: 'Note', note: note.trim() });
    setNote('');
  };

  const runDelhivery = async (action: string, payload: Record<string, unknown> = {}) => {
    if (order.isSample) {
      showToast('Delhivery API actions only run on real orders (not sample data)', 'error');
      return;
    }
    setDelhiveryBusy(action);
    setDelhiveryError(null);
    try {
      const res = await fetch(`/api/admin/orders/${order.id}/delhivery`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, ...payload })
      });
      const data = (await res.json()) as { order?: Order; error?: string; pdfUrl?: string; message?: string };
      if (!res.ok) {
        throw new Error(data.error || `Delhivery request failed (${res.status})`);
      }
      if (data.order) {
        recordOrder(data.order);
      }
      if (action === 'ship') {
        showToast(`Delhivery AWB created: ${data.order?.trackingNumber}`, 'success');
      } else if (action === 'track') {
        showToast(`Tracking updated: ${data.order?.delhivery?.status || 'OK'}`, 'success');
      } else if (action === 'label') {
        if (data.pdfUrl) {
          window.open(data.pdfUrl, '_blank', 'noopener,noreferrer');
          showToast('Opened Delhivery shipping label', 'success');
        } else {
          showToast('Label URL not ready yet from Delhivery', 'info');
        }
      } else if (action === 'cancel') {
        setConfirming(null);
        showToast(data.message || 'Delhivery shipment cancelled', 'info');
      } else if (action === 'pickup') {
        showToast(data.message || 'Delhivery pickup scheduled', 'success');
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Delhivery action failed';
      setDelhiveryError(msg);
      showToast(msg, 'error');
    } finally {
      setDelhiveryBusy(null);
    }
  };

  const activeDelhiveryAwb = order.delhivery?.cancelledAt ? undefined : order.delhivery?.waybill;

  const addr = order.shippingAddress;

  return (
    <>
      <Link href="/admin/orders" className={styles.muted} style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', marginBottom: '0.75rem' }}>
        <ArrowLeft size={14} /> Orders
      </Link>
      <PageHeader
        title={order.orderNumber}
        subtitle={`Placed ${formatDateTime(order.createdAt)}${order.isSample ? ' · sample data' : ''}`}
        actions={
          <>
            <Badge tone={paymentTone(order.paymentStatus)}>{paymentLabel(order)}</Badge>
            <Badge tone={fulfillmentTone(order.fulfillmentStatus)}>{order.fulfillmentStatus}</Badge>
            <button className={styles.btn} onClick={() => window.print()}>
              <Printer size={15} /> Print
            </button>
          </>
        }
      />

      <div className={styles.twoCol}>
        <div className={styles.grid} style={{ alignContent: 'start' }}>
          {/* Fulfilment */}
          <section className={styles.card}>
            <div className={styles.cardHeader}>
              <h2>Fulfilment</h2>
              {next && (
                <button className={styles.btnPrimary} onClick={() => advance(next)} disabled={!canFulfil}>
                  Mark as {next}
                </button>
              )}
            </div>
            {isCancelled ? (
              <p className={styles.muted}>This order was cancelled.</p>
            ) : (
              <div className={styles.stepper}>
                {FULFILLMENT_FLOW.map((s, i) => (
                  <div key={s} className={`${styles.step} ${i <= flowIndex ? styles.stepDone : ''}`}>
                    {s}
                  </div>
                ))}
              </div>
            )}
            {!canFulfil && !isCancelled && <p className={styles.fieldError}>Payment not received — fulfilment is blocked until the customer pays.</p>}

            <div className={styles.formGrid} style={{ marginTop: '1rem' }}>
              <div className={styles.field}>
                <label htmlFor="courier">Courier</label>
                <input id="courier" className={styles.input} value={courier} onChange={(e) => setCourier(e.target.value)} placeholder="e.g. Blue Dart" />
              </div>
              <div className={styles.field}>
                <label htmlFor="awb">Tracking / AWB number</label>
                <input id="awb" className={styles.input} value={tracking} onChange={(e) => setTracking(e.target.value)} />
              </div>
            </div>
            <div className={styles.actions} style={{ marginTop: '0.75rem' }}>
              <button className={styles.btn} onClick={saveShipping}>
                Save shipping details
              </button>
              <select
                className={styles.select}
                value=""
                onChange={(e) => e.target.value && updateOrderStatus(order.id, e.target.value as FulfillmentStatus)}
                aria-label="Set status"
              >
                <option value="">Set status…</option>
                {FULFILLMENT_FLOW.filter((s) => s !== order.fulfillmentStatus).map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
              {!isCancelled && order.fulfillmentStatus !== 'Delivered' &&
                (confirming === 'cancel' ? (
                  <>
                    <button className={styles.btnDanger} onClick={cancel}>
                      Confirm cancel
                    </button>
                    <button className={styles.btn} onClick={() => setConfirming(null)}>
                      Keep order
                    </button>
                  </>
                ) : (
                  <button className={styles.btnDanger} onClick={() => setConfirming('cancel')}>
                    Cancel order
                  </button>
                ))}
            </div>
          </section>

          {/* Delhivery Shipping */}
          <section className={styles.card}>
            <div className={styles.cardHeader}>
              <h2 style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem' }}>
                <Truck size={17} /> Delhivery Shipping
              </h2>
              {delhiveryStatus && (
                <Badge tone={delhiveryStatus.configured ? 'good' : 'critical'}>
                  {delhiveryStatus.configured ? `Connected (${delhiveryStatus.env})` : 'Not configured'}
                </Badge>
              )}
            </div>

            {delhiveryError && <p className={styles.fieldError} style={{ marginBottom: '0.75rem' }}>{delhiveryError}</p>}

            {!activeDelhiveryAwb ? (
              <>
                <p className={styles.muted} style={{ marginBottom: '0.85rem' }}>
                  Book this order directly with Delhivery B2C to generate an AWB and shipping label.
                </p>
                <div className={styles.formGrid}>
                  <div className={styles.field}>
                    <label htmlFor="dlv-pickup">Pickup warehouse</label>
                    <select
                      id="dlv-pickup"
                      className={styles.select}
                      value={pickupLocation}
                      onChange={(e) => setPickupLocation(e.target.value)}
                    >
                      {(delhiveryStatus?.pickupLocations || ['Home', 'THE BABY WORLD B2C']).map((loc) => (
                        <option key={loc} value={loc}>
                          {loc}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className={styles.field}>
                    <label htmlFor="dlv-mode">Shipping mode</label>
                    <select
                      id="dlv-mode"
                      className={styles.select}
                      value={shippingMode}
                      onChange={(e) => setShippingMode(e.target.value as 'Surface' | 'Express')}
                    >
                      <option value="Surface">Surface</option>
                      <option value="Express">Express</option>
                    </select>
                  </div>
                  <div className={styles.field}>
                    <label htmlFor="dlv-weight">Weight (grams)</label>
                    <input
                      id="dlv-weight"
                      type="number"
                      min={50}
                      step={50}
                      className={styles.input}
                      value={weightGrams}
                      onChange={(e) => setWeightGrams(e.target.value)}
                    />
                  </div>
                </div>
                <div className={styles.actions} style={{ marginTop: '0.85rem' }}>
                  <button
                    className={styles.btnPrimary}
                    disabled={!canFulfil || isCancelled || !!delhiveryBusy || order.isSample}
                    onClick={() =>
                      runDelhivery('ship', {
                        pickupLocation,
                        shippingMode,
                        weightGrams: Number(weightGrams) || 200
                      })
                    }
                  >
                    {delhiveryBusy === 'ship' ? 'Booking with Delhivery…' : 'Create Delhivery Shipment (Get AWB)'}
                  </button>
                </div>
              </>
            ) : (
              <>
                <dl className={styles.dl}>
                  <dt>Waybill (AWB)</dt>
                  <dd className={styles.mono}>
                    <strong>{activeDelhiveryAwb}</strong>
                  </dd>
                  <dt>Status</dt>
                  <dd>
                    <Badge tone={order.delhivery?.status?.toLowerCase().includes('delivered') ? 'good' : 'neutral'}>
                      {order.delhivery?.status || 'Manifested'}
                    </Badge>
                    {order.delhivery?.statusLocation && ` · ${order.delhivery.statusLocation}`}
                  </dd>
                  <dt>Warehouse / Mode</dt>
                  <dd>
                    {order.delhivery?.pickupLocation} · {order.delhivery?.shippingMode}
                  </dd>
                  {order.delhivery?.pickupId && (
                    <>
                      <dt>Pickup request</dt>
                      <dd>
                        ID {order.delhivery.pickupId} ({order.delhivery.pickupDate})
                      </dd>
                    </>
                  )}
                </dl>

                <div className={styles.actions} style={{ marginTop: '0.85rem', flexWrap: 'wrap' }}>
                  <button className={styles.btn} disabled={!!delhiveryBusy} onClick={() => runDelhivery('track')}>
                    <RefreshCw size={14} /> {delhiveryBusy === 'track' ? 'Refreshing…' : 'Refresh Tracking'}
                  </button>
                  <button className={styles.btn} disabled={!!delhiveryBusy} onClick={() => runDelhivery('label')}>
                    <Printer size={14} /> {delhiveryBusy === 'label' ? 'Fetching label…' : 'Print Label (PDF)'}
                  </button>
                  <a
                    href={`https://www.delhivery.com/track-v2/package/${encodeURIComponent(activeDelhiveryAwb)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={styles.btn}
                  >
                    <ExternalLink size={14} /> Track on Delhivery
                  </a>
                  {confirming === 'delhivery-cancel' ? (
                    <>
                      <button className={styles.btnDanger} disabled={!!delhiveryBusy} onClick={() => runDelhivery('cancel')}>
                        Confirm cancel AWB
                      </button>
                      <button className={styles.btn} onClick={() => setConfirming(null)}>
                        Keep
                      </button>
                    </>
                  ) : (
                    <button className={styles.btnDanger} disabled={!!delhiveryBusy} onClick={() => setConfirming('delhivery-cancel')}>
                      Cancel AWB
                    </button>
                  )}
                </div>

                {/* Pickup scheduler */}
                <div style={{ marginTop: '1rem', paddingTop: '0.85rem', borderTop: '1px solid var(--a-border)' }}>
                  <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
                    <input type="date" className={styles.input} style={{ width: 'auto' }} value={pickupDate} onChange={(e) => setPickupDate(e.target.value)} aria-label="Pickup date" />
                    <select className={styles.select} style={{ width: 'auto' }} value={pickupTime} onChange={(e) => setPickupTime(e.target.value)} aria-label="Pickup slot">
                      <option value="10:00:00">10:00 AM – 2:00 PM</option>
                      <option value="14:00:00">2:00 PM – 6:00 PM</option>
                    </select>
                    <button
                      className={styles.btn}
                      disabled={!!delhiveryBusy}
                      onClick={() => runDelhivery('pickup', { pickupLocation: order.delhivery?.pickupLocation, pickupDate, pickupTime, expectedPackageCount: 1 })}
                    >
                      <Calendar size={14} /> {delhiveryBusy === 'pickup' ? 'Scheduling…' : 'Schedule Pickup'}
                    </button>
                  </div>
                </div>

                {order.delhivery?.scans && order.delhivery.scans.length > 0 && (
                  <div style={{ marginTop: '1rem', paddingTop: '0.85rem', borderTop: '1px solid var(--a-border)' }}>
                    <h3 style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--a-muted)', marginBottom: '0.5rem' }}>
                      Live Delhivery Scans
                    </h3>
                    <ol className={styles.timeline}>
                      {order.delhivery.scans.slice(0, 8).map((s, idx) => (
                        <li key={idx}>
                          <strong>{s.status}</strong>
                          {s.location && <span> · {s.location}</span>}
                          {s.instructions && <div>{s.instructions}</div>}
                          <div className={styles.muted}>{formatDateTime(s.time)}</div>
                        </li>
                      ))}
                    </ol>
                  </div>
                )}
              </>
            )}
          </section>

          {/* Items */}
          <section className={styles.card}>
            <div className={styles.cardHeader}>
              <h2>Items</h2>
            </div>
            <div className={styles.tableWrap}>
              <table className={styles.table}>
                <tbody>
                  {order.items.map((i, idx) => (
                    <tr key={idx}>
                      <td style={{ width: 56 }}>
                        <img src={i.productImage} alt="" className={styles.thumb} />
                      </td>
                      <td>
                        <Link href={`/admin/products/${i.productId}`}>
                          <strong>{i.productTitle}</strong>
                        </Link>
                        <div className={styles.muted}>
                          Size {i.size}
                          {i.stitching && ` · ${i.stitching}`}
                        </div>
                      </td>
                      <td className={styles.num}>
                        {i.quantity} × {inr(i.price)}
                      </td>
                      <td className={styles.num}>
                        <strong>{inr(i.quantity * i.price)}</strong>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <dl className={styles.dl} style={{ marginTop: '1.25rem', paddingTop: '1rem', borderTop: '1px solid var(--a-border)' }}>
              <dt>Subtotal</dt>
              <dd>{inr(order.subtotal)}</dd>
              {order.discount > 0 && (
                <>
                  <dt>Discount {order.promoCode && `(${order.promoCode})`}</dt>
                  <dd>− {inr(order.discount)}</dd>
                </>
              )}
              <dt>Shipping {order.shippingMethod === 'express' && '(priority)'}</dt>
              <dd>{order.shippingFee ? inr(order.shippingFee) : 'Free'}</dd>
              <dt>
                <strong style={{ color: 'var(--a-ink)' }}>Total</strong>
              </dt>
              <dd>
                <strong>{inr(order.total)}</strong>
              </dd>
            </dl>
          </section>

          {/* Timeline */}
          <section className={styles.card}>
            <div className={styles.cardHeader}>
              <h2>Timeline</h2>
            </div>
            <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.25rem' }}>
              <input className={styles.input} placeholder="Add an internal note" value={note} onChange={(e) => setNote(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && addNote()} />
              <button className={styles.btn} onClick={addNote} disabled={!note.trim()}>
                Add
              </button>
            </div>
            <ol className={styles.timeline}>
              {[...(order.history || [])].reverse().map((h, i) => (
                <li key={i}>
                  <strong>{h.label}</strong>
                  {h.note && <div>{h.note}</div>}
                  <div className={styles.muted}>{formatDateTime(h.at)}</div>
                </li>
              ))}
            </ol>
          </section>
        </div>

        <div className={styles.grid} style={{ alignContent: 'start' }}>
          {/* Customer */}
          <section className={styles.card}>
            <div className={styles.cardHeader}>
              <h2>Customer</h2>
              {order.abandonedCartId && (
                <Link href="/admin/abandoned">
                  <Badge tone="info">Abandoned cart linked</Badge>
                </Link>
              )}
            </div>
            <p style={{ fontWeight: 600 }}>{order.customerName}</p>
            {order.customerEmail ? (
              <p className={styles.muted} style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', marginTop: '0.35rem' }}>
                <Mail size={13} /> <a href={`mailto:${order.customerEmail}`}>{order.customerEmail}</a>
              </p>
            ) : (
              <p className={styles.muted} style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', marginTop: '0.35rem' }}>
                <Mail size={13} /> <span>No email provided</span>
              </p>
            )}
            {order.customerPhone ? (
              <p className={styles.muted} style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', marginTop: '0.2rem' }}>
                <Phone size={13} /> <a href={`tel:${order.customerPhone.replace(/\s/g, '')}`}>{order.customerPhone}</a>
              </p>
            ) : (
              <p className={styles.muted} style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', marginTop: '0.2rem' }}>
                <Phone size={13} /> <span>No phone provided</span>
              </p>
            )}
            <h3 style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--a-muted)', margin: '1.1rem 0 0.4rem' }}>Ship to</h3>
            {(() => {
              const lines = formatAddressLines(addr);
              if (lines.length === 0) {
                return <p className={styles.muted}>No delivery address received yet</p>;
              }
              return (
                <p style={{ fontSize: '0.84rem', lineHeight: 1.5 }}>
                  {addr.fullName && addr.fullName !== 'Express checkout' && (
                    <>
                      {addr.fullName}
                      <br />
                    </>
                  )}
                  {lines.map((line, idx) => (
                    <span key={idx}>
                      {line}
                      {idx < lines.length - 1 && <br />}
                    </span>
                  ))}
                </p>
              );
            })()}
            <p className={styles.muted} style={{ marginTop: '0.5rem' }}>
              Estimated delivery {order.estimatedDelivery}
            </p>
          </section>

          {/* WhatsApp Message Templates (Manual Send) */}
          <section className={styles.card}>
            <div className={styles.cardHeader}>
              <h2 style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
                <MessageCircle size={15} /> WhatsApp Message
              </h2>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', marginBottom: '0.75rem' }}>
              {WHATSAPP_TEMPLATE_LIST.map((t) => {
                const active = waTemplate === t.key;
                return (
                  <button
                    key={t.key}
                    type="button"
                    className={active ? styles.btnPrimary : styles.btn}
                    style={{ padding: '0.35rem 0.7rem', fontSize: '0.78rem' }}
                    onClick={() => {
                      setWaTemplate(t.key);
                      setWaDraft(renderWhatsAppOrderMessage(t.key, order));
                    }}
                  >
                    {t.shortLabel}
                  </button>
                );
              })}
            </div>
            <textarea
              className={styles.textarea}
              rows={5}
              value={waDraft}
              onChange={(e) => setWaDraft(e.target.value)}
              aria-label="WhatsApp message preview"
              style={{ fontSize: '0.82rem', lineHeight: 1.5 }}
            />
            <div className={styles.actions} style={{ marginTop: '0.75rem' }}>
              {buildWhatsAppSendUrl(order.customerPhone, waDraft) ? (
                <a
                  href={buildWhatsAppSendUrl(order.customerPhone, waDraft)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={styles.btnPrimary}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', textDecoration: 'none' }}
                >
                  <MessageCircle size={14} /> Send on WhatsApp
                </a>
              ) : (
                <span className={styles.muted}>No customer phone number</span>
              )}
              <button
                type="button"
                className={styles.btn}
                onClick={() => {
                  navigator.clipboard?.writeText(waDraft).then(
                    () => showToast('WhatsApp message copied', 'success'),
                    () => showToast('Could not copy message', 'error'),
                  );
                }}
              >
                <Copy size={14} /> Copy
              </button>
            </div>
          </section>

          {/* Payment */}
          <section className={styles.card}>
            <div className={styles.cardHeader}>
              <h2>Payment</h2>
              <Badge tone={paymentTone(order.paymentStatus)}>{paymentLabel(order)}</Badge>
            </div>
            <dl className={styles.dl}>
              <dt>Method</dt>
              <dd>{order.paymentMethod}</dd>
              <dt>Gateway</dt>
              <dd>{order.payment?.provider === 'cod' ? 'Cash on delivery' : order.payment?.provider === 'mock' ? 'Test mode' : order.payment?.provider === 'cashfree' ? 'Cashfree' : 'Razorpay'}</dd>
              {order.payment?.gatewayOrderId && (
                <>
                  <dt>Gateway order</dt>
                  <dd className={styles.mono}>{order.payment.gatewayOrderId}</dd>
                </>
              )}
              {order.payment?.gatewayPaymentId && (
                <>
                  <dt>Payment ID</dt>
                  <dd className={styles.mono}>{order.payment.gatewayPaymentId}</dd>
                </>
              )}
              <dt>Paid at</dt>
              <dd>{formatDateTime(order.payment?.paidAt)}</dd>
              {order.payment?.refundedAt && (
                <>
                  <dt>Refunded</dt>
                  <dd>
                    {inr(order.payment.refundAmount || 0)} · {formatDateTime(order.payment.refundedAt)}
                  </dd>
                </>
              )}
            </dl>

            <div className={styles.actions} style={{ marginTop: '1rem' }}>
              {order.paymentMethod === 'COD' && order.paymentStatus === 'Pending' && !isCancelled && (
                <button className={styles.btnPrimary} onClick={markCodCollected}>
                  Mark cash collected
                </button>
              )}
              {order.paymentStatus === 'Paid' &&
                (confirming === 'refund' ? (
                  <>
                    <button className={styles.btnDanger} onClick={refund}>
                      Confirm refund {inr(order.total)}
                    </button>
                    <button className={styles.btn} onClick={() => setConfirming(null)}>
                      Back
                    </button>
                  </>
                ) : (
                  <button className={styles.btnDanger} onClick={() => setConfirming('refund')}>
                    Refund
                  </button>
                ))}
            </div>

            {attempts.length > 0 && (
              <>
                <h3 style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--a-muted)', margin: '1.25rem 0 0.5rem' }}>Attempts</h3>
                <ol className={styles.timeline}>
                  {attempts.map((a) => (
                    <li key={a.id}>
                      <Badge tone={a.status === 'Captured' ? 'good' : a.status === 'Failed' ? 'critical' : 'neutral'}>{a.status}</Badge>{' '}
                      {a.method && <span>{a.method}</span>}
                      {a.reason && <div>{a.reason}</div>}
                      <div className={styles.muted}>{formatDateTime(a.at)}</div>
                    </li>
                  ))}
                </ol>
              </>
            )}
          </section>
        </div>
      </div>
    </>
  );
}
