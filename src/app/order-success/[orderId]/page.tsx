'use client';

import { use, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { CheckCircle2, MapPin, ArrowRight, Star } from 'lucide-react';
import { useStore } from '@/context/StoreContext';
import { useReviews } from '@/lib/reviews';
import { trackPurchaseConversion } from '@/lib/googleAds';

const FEEDBACK_REACTIONS: Record<number, { src: string; caption: string }> = {
  0: {
    src: '/images/memes/ek-aur-le-lo.jpg',
    caption: 'Ek 5-star thok do, please!'
  },
  1: {
    src: '/images/memes/feedback-sad.jpg',
    caption: 'Dil tod diya… batao kya gadbad hui!'
  },
  2: {
    src: '/images/memes/feedback-sad.jpg',
    caption: 'Oof! Batao kya fix karna hai, boss.'
  },
  3: {
    src: '/images/memes/feedback-stars.jpg',
    caption: 'Theek-thaak? Batao aur mast kaise banayein!'
  },
  4: {
    src: '/images/memes/fresh-maal.jpg',
    caption: '4 stars! Ek aur mil jaata toh maza aa jaata!'
  },
  5: {
    src: '/images/memes/bohot-ameer.jpg?v=2',
    caption: '5/5! Aap toh asli legend ho, boss!'
  }
};

const GOOGLE_MERCHANT_ID = 5930758151;

interface GapiWindow extends Window {
  renderOptIn?: () => void;
  gapi?: {
    load: (name: string, cb: () => void) => void;
    surveyoptin?: {
      render: (config: {
        merchant_id: number;
        order_id: string;
        email: string;
        delivery_country: string;
        estimated_delivery_date: string;
      }) => void;
    };
  };
}

function toIsoDate(estimatedDelivery?: string, createdAt?: string): string {
  if (estimatedDelivery) {
    const parsed = new Date(estimatedDelivery);
    if (!Number.isNaN(parsed.getTime())) {
      const y = parsed.getFullYear();
      const m = String(parsed.getMonth() + 1).padStart(2, '0');
      const d = String(parsed.getDate()).padStart(2, '0');
      return `${y}-${m}-${d}`;
    }
  }
  const base = createdAt ? new Date(createdAt) : new Date();
  const fallback = new Date((Number.isNaN(base.getTime()) ? Date.now() : base.getTime()) + 6 * 86400000);
  return fallback.toISOString().slice(0, 10);
}

interface PageProps {
  params: Promise<{ orderId: string }>;
}

export default function OrderSuccessPage({ params }: PageProps) {
  const { orderId } = use(params);
  const { orders, formatPrice, hydrated, showToast } = useStore();
  const { addReview } = useReviews();

  const order = orders.find((o) => o.id === orderId);
  const optInTriggeredRef = useRef<string | null>(null);

  const readSavedRating = (id: string): number | null => {
    if (typeof window === 'undefined') return null;
    try {
      const saved = window.localStorage.getItem(`chikchik-order-feedback-${id}`);
      const parsed = saved ? Number(saved) : NaN;
      return parsed >= 1 && parsed <= 5 ? parsed : null;
    } catch {
      return null;
    }
  };

  const [submittedRating, setSubmittedRating] = useState<number | null>(() => readSavedRating(orderId));
  const [rating, setRating] = useState<number>(() => readSavedRating(orderId) ?? 0);
  const [hoverRating, setHoverRating] = useState(0);
  const [feedbackNote, setFeedbackNote] = useState('');
  const [submittingFeedback, setSubmittingFeedback] = useState(false);

  const handleFeedbackSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!order || rating < 1 || submittingFeedback) return;
    setSubmittingFeedback(true);

    const trimmedNote = feedbackNote.trim();
    const comment =
      trimmedNote.length >= 10
        ? trimmedNote
        : trimmedNote
          ? `${trimmedNote} (Order ${order.orderNumber})`
          : `Rated ${rating}/5 after completing order ${order.orderNumber}.`;

    const hasValidEmail = Boolean(order.customerEmail && /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(order.customerEmail));
    let error: string | null = null;

    if (hasValidEmail) {
      error = await addReview({
        author: order.customerName.trim() || 'Chik Chik Customer',
        email: order.customerEmail.trim().toLowerCase(),
        rating,
        title: `Order ${order.orderNumber} feedback`,
        comment
      });
    }

    setSubmittingFeedback(false);

    // If this email already submitted a store-level review earlier, still acknowledge gracefully.
    if (error && !error.toLowerCase().includes('already')) {
      showToast(error, 'error');
      return;
    }

    setSubmittedRating(rating);
    try {
      window.localStorage.setItem(`chikchik-order-feedback-${order.id}`, String(rating));
    } catch {
      // Ignore storage write failures.
    }
    showToast('Shukriya! Feedback mil gaya, boss.', 'success');
  };

  useEffect(() => {
    if (!order) return;
    trackPurchaseConversion(order);
  }, [order]);

  useEffect(() => {
    if (!order || !order.customerEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(order.customerEmail)) return;
    if (optInTriggeredRef.current === order.id) return;
    optInTriggeredRef.current = order.id;

    const w = window as GapiWindow;
    const config = {
      merchant_id: GOOGLE_MERCHANT_ID,
      order_id: order.orderNumber,
      email: order.customerEmail,
      delivery_country: 'IN',
      estimated_delivery_date: toIsoDate(order.estimatedDelivery, order.createdAt)
    };

    const render = () => {
      w.gapi?.load('surveyoptin', () => {
        w.gapi?.surveyoptin?.render(config);
      });
    };

    w.renderOptIn = render;

    if (w.gapi) {
      render();
      return;
    }

    const existing = document.querySelector<HTMLScriptElement>('script[src*="apis.google.com/js/platform.js"]');
    if (!existing) {
      const script = document.createElement('script');
      script.src = 'https://apis.google.com/js/platform.js?onload=renderOptIn';
      script.async = true;
      script.defer = true;
      document.body.appendChild(script);
    }
  }, [order]);

  if (!order) {
    return (
      <div className="container" style={{ padding: '6rem 0', textAlign: 'center' }}>
        {hydrated ? (
          <>
            <h2 style={{ fontFamily: 'var(--font-serif)', fontSize: '2rem', marginBottom: '1rem' }}>Order not found</h2>
            <Link href="/shop" className="btn-primary">Continue shopping</Link>
          </>
        ) : (
          <p style={{ color: 'var(--text-muted)' }}>Loading your order…</p>
        )}
      </div>
    );
  }

  const steps = [
    { label: 'Order Confirmed', date: order.date, completed: true },
    { label: 'Quality Check & Packing', date: 'Within 1–3 working days', completed: order.fulfillmentStatus !== 'Processing' },
    { label: 'Dispatched with Tracking', date: 'Tracking sent on WhatsApp/SMS', completed: ['Dispatched', 'Delivered'].includes(order.fulfillmentStatus) },
    { label: 'Delivered', date: `Expected by ${order.estimatedDelivery}`, completed: order.fulfillmentStatus === 'Delivered' }
  ];

  return (
    <div className="container page-container" style={{ maxWidth: '840px' }}>
      {/* Thank you presentation header */}
      <div style={{ textAlign: 'center', marginBottom: '3rem' }}>
        <div
          style={{
            width: '64px',
            height: '64px',
            borderRadius: '50%',
            backgroundColor: '#E7F5EE',
            color: 'var(--accent-emerald)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '0 auto 1.25rem'
          }}
        >
          <CheckCircle2 size={36} />
        </div>

        <span style={{ fontSize: '0.78rem', letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--color-orange)', fontWeight: 700 }}>
          {order.paymentMethod === 'COD' && order.paymentStatus === 'Pending'
            ? 'Order Confirmed · Pay on Delivery'
            : 'Payment & Order Confirmed'}
        </span>

        <h1 className="page-title" style={{ marginTop: '0.35rem', marginBottom: '0.5rem' }}>
          Ho gaya, {order.customerName.split(' ')[0]}!
        </h1>

        <p style={{ fontSize: '0.95rem', color: 'var(--text-secondary)', marginTop: '0.4rem' }}>
          Order reference: <strong>{order.orderNumber}</strong> • Save this—I&apos;ll ping you on {order.customerPhone} the moment it leaves my desk with tracking.
        </p>

        {/* Order complete celebration meme */}
        <div className="order-complete-meme-wrap">
          <img
            src="/images/memes/order-complete.jpg"
            alt="Cheers! Order confirmed"
            className="order-complete-meme-img"
          />
          <div>
            <p style={{ fontWeight: 700, fontSize: '0.95rem', color: 'var(--text-primary)', marginBottom: '0.2rem' }}>
              Cheers, {order.customerName.split(' ')[0]}! Order pakka ho gaya.
            </p>
            <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', lineHeight: 1.45 }}>
              Ab bas aaram se baitho—aapka lighter pack hoke nikalne wala hai!
            </p>
          </div>
        </div>
      </div>

      {/* Star Feedback & Reaction Meme Card */}
      {(() => {
        const activeStars = submittedRating ?? (hoverRating || rating);
        const reaction = FEEDBACK_REACTIONS[activeStars] ?? FEEDBACK_REACTIONS[0];
        return (
          <div className="order-feedback-card">
            <div className="order-feedback-grid">
              <div style={{ flex: 1 }}>
                <span style={{ fontSize: '0.72rem', letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--color-orange)', fontWeight: 700 }}>
                  Quick Feedback
                </span>
                <h3 style={{ fontFamily: 'var(--font-serif)', fontSize: '1.3rem', fontWeight: 600, marginTop: '0.2rem' }}>
                  {submittedRating ? 'Shukriya for the rating!' : 'Checkout kaisa laga? Rate karo!'}
                </h3>

                {submittedRating ? (
                  <div style={{ marginTop: '0.65rem' }}>
                    <div className="order-feedback-stars" style={{ margin: '0.25rem 0 0.5rem' }} aria-label={`You rated ${submittedRating} out of 5 stars`}>
                      {[1, 2, 3, 4, 5].map((star) => (
                        <Star
                          key={star}
                          size={26}
                          fill={star <= submittedRating ? '#F59E0B' : 'none'}
                          color={star <= submittedRating ? '#F59E0B' : '#D1D5DB'}
                        />
                      ))}
                    </div>
                    <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                      You gave us <strong>{submittedRating}/5 stars</strong>. Dil khush kar diya!
                    </p>
                  </div>
                ) : (
                  <form onSubmit={handleFeedbackSubmit}>
                    <div
                      className="order-feedback-stars"
                      role="radiogroup"
                      aria-label="Rate your order experience"
                      onMouseLeave={() => setHoverRating(0)}
                    >
                      {[1, 2, 3, 4, 5].map((star) => {
                        const filled = star <= (hoverRating || rating);
                        return (
                          <button
                            key={star}
                            type="button"
                            className="order-feedback-star-btn"
                            aria-label={`Rate ${star} out of 5 stars`}
                            aria-checked={rating === star}
                            role="radio"
                            onMouseEnter={() => setHoverRating(star)}
                            onFocus={() => setHoverRating(star)}
                            onBlur={() => setHoverRating(0)}
                            onClick={() => setRating(star)}
                          >
                            <Star
                              size={30}
                              fill={filled ? '#F59E0B' : 'none'}
                              color={filled ? '#F59E0B' : '#CBD5E1'}
                            />
                          </button>
                        );
                      })}
                      {rating > 0 && (
                        <span style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-secondary)', marginLeft: '0.35rem' }}>
                          {rating}/5
                        </span>
                      )}
                    </div>

                    {rating > 0 && (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
                        <textarea
                          className="order-feedback-input"
                          placeholder="Kuch aur kehna hai? (optional)"
                          value={feedbackNote}
                          onChange={(e) => setFeedbackNote(e.target.value)}
                          maxLength={400}
                        />
                        <div>
                          <button
                            type="submit"
                            className="btn-primary"
                            disabled={submittingFeedback}
                            style={{ padding: '0.6rem 1.25rem', fontSize: '0.84rem' }}
                          >
                            {submittingFeedback ? 'Sending…' : 'Send Feedback'}
                          </button>
                        </div>
                      </div>
                    )}
                  </form>
                )}
              </div>

              <div className="order-feedback-meme-box">
                <img
                  src={reaction.src}
                  alt={reaction.caption}
                  className="order-feedback-meme-img"
                />
                <span style={{ fontSize: '0.76rem', fontWeight: 600, color: 'var(--text-secondary)', lineHeight: 1.3 }}>
                  {reaction.caption}
                </span>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Live Fulfillment Timeline Card */}
      <div
        style={{
          backgroundColor: '#FFFFFF',
          borderRadius: '8px',
          padding: '2rem',
          border: '1px solid var(--border-subtle)',
          boxShadow: 'var(--shadow-subtle)',
          marginBottom: '2.5rem'
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.75rem' }}>
          <div>
            <h3 style={{ fontFamily: 'var(--font-serif)', fontSize: '1.3rem', fontWeight: 600 }}>
              Order Timeline
            </h3>
            <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
              Current Status: <strong style={{ color: '#111111' }}>{order.fulfillmentStatus}</strong>
            </p>
          </div>
          {order.trackingNumber && (
            <a
              href={
                order.delhivery?.waybill || order.courier?.toLowerCase().includes('delhivery')
                  ? `https://www.delhivery.com/track-v2/package/${encodeURIComponent(order.trackingNumber)}`
                  : undefined
              }
              target="_blank"
              rel="noopener noreferrer"
              style={{ fontSize: '0.75rem', padding: '0.35rem 0.7rem', backgroundColor: 'var(--bg-subtle)', borderRadius: '4px', textDecoration: 'none', color: 'inherit' }}
            >
              {order.courier ? `${order.courier} · ` : ''}Tracking: <strong>{order.trackingNumber}</strong>
              {order.delhivery?.status ? ` (${order.delhivery.status})` : ''}
            </a>
          )}
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '1rem', position: 'relative' }}>
          {steps.map((st, i) => (
            <div key={i} style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start' }}>
              <div
                style={{
                  width: '28px',
                  height: '28px',
                  borderRadius: '50%',
                  backgroundColor: st.completed ? 'var(--accent-emerald)' : 'var(--bg-subtle)',
                  color: st.completed ? '#FFFFFF' : 'var(--text-muted)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '0.75rem',
                  fontWeight: 600,
                  marginBottom: '0.6rem'
                }}
              >
                {st.completed ? '✓' : i + 1}
              </div>
              <p style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-primary)', lineHeight: 1.2 }}>
                {st.label}
              </p>
              <p style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>
                {st.date}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Order Details Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '2rem', marginBottom: '2.5rem' }}>
        {/* Shipping Destination */}
        <div style={{ backgroundColor: '#FFFFFF', padding: '1.75rem', borderRadius: '8px', border: '1px solid var(--border-subtle)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', marginBottom: '0.75rem' }}>
            <MapPin size={16} color="#111111" />
            <h4 style={{ fontSize: '0.82rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em' }}>
              Insured Delivery Destination
            </h4>
          </div>
          <p style={{ fontWeight: 600, fontSize: '0.9rem' }}>{order.shippingAddress.fullName}</p>
          <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', marginTop: '0.25rem', lineHeight: 1.5 }}>
            {order.shippingAddress.street}, {order.shippingAddress.apartment && `${order.shippingAddress.apartment}, `}<br />
            {order.shippingAddress.city}, {order.shippingAddress.state} - {order.shippingAddress.pincode}<br />
            {order.shippingAddress.country}
          </p>
          <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '0.5rem' }}>
            Phone: {order.shippingAddress.phone}
          </p>
        </div>

        {/* Payment Summary */}
        <div style={{ backgroundColor: '#FFFFFF', padding: '1.75rem', borderRadius: '8px', border: '1px solid var(--border-subtle)' }}>
          <h4 style={{ fontSize: '0.82rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '0.75rem' }}>
            Payment Summary
          </h4>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', fontSize: '0.82rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-secondary)' }}>
              <span>Method</span>
              <span>{order.paymentMethod} ({order.paymentMethod === 'COD' && order.paymentStatus === 'Pending' ? 'Pay on delivery' : order.paymentStatus})</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-secondary)' }}>
              <span>Subtotal</span>
              <span>{formatPrice(order.subtotal)}</span>
            </div>
            {order.discount > 0 && (
              <div style={{ display: 'flex', justifyContent: 'space-between', color: '#111111' }}>
                <span>Privilege Discount</span>
                <span>- {formatPrice(order.discount)}</span>
              </div>
            )}
            <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-secondary)' }}>
              <span>Insured Shipping</span>
              <span>{order.shippingFee === 0 ? 'FREE' : formatPrice(order.shippingFee)}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700, fontSize: '1rem', borderTop: '1px solid var(--border-subtle)', paddingTop: '0.5rem', marginTop: '0.2rem' }}>
              <span>Total Paid</span>
              <span>{formatPrice(order.total)}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Purchased Items List */}
      <div style={{ backgroundColor: '#FFFFFF', borderRadius: '8px', padding: '2rem', border: '1px solid var(--border-subtle)', marginBottom: '3rem' }}>
        <h4 style={{ fontFamily: 'var(--font-serif)', fontSize: '1.3rem', fontWeight: 600, marginBottom: '1.25rem' }}>
          Items in this Package ({order.items.length})
        </h4>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {order.items.map((item, idx) => (
            <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: '1.25rem', paddingBottom: '1rem', borderBottom: idx < order.items.length - 1 ? '1px solid var(--border-subtle)' : 'none' }}>
              <img
                src={item.productImage}
                alt={item.productTitle}
                style={{ width: '60px', height: '80px', objectFit: 'cover', borderRadius: '4px' }}
              />
              <div style={{ flex: 1 }}>
                <p style={{ fontFamily: 'var(--font-serif)', fontSize: '1.05rem', fontWeight: 600 }}>
                  {item.productTitle}
                </p>
                <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                  Size: {item.size} • Qty: {item.quantity}
                </p>
              </div>
              <span style={{ fontWeight: 600, fontSize: '0.95rem' }}>
                {formatPrice(item.price * item.quantity)}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Action Footer */}
      <div style={{ display: 'flex', justifyContent: 'center', gap: '1rem' }}>
        <Link href="/shop" className="btn-primary">
          <span>Continue Shopping</span>
          <ArrowRight size={16} />
        </Link>
      </div>
    </div>
  );
}
