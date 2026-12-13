'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2, Zap } from 'lucide-react';
import { useStore } from '@/context/StoreContext';
import {
  openCashfreeCheckout,
  openRazorpayCheckout,
  PaymentError,
  placeOneClickOrder,
  reportPaymentFailure,
  verifyGatewayPayment
} from '@/lib/payments/client';
import { trackBeginCheckout, trackPurchaseConversion } from '@/lib/googleAds';

type OneClickConfig = { oneClick: boolean; mode?: 'cashfree' | 'razorpay' | 'mock' };
let oneClickConfig: Promise<OneClickConfig> | null = null;
const loadOneClick = () =>
  (oneClickConfig ??= fetch('/api/payments/config')
    .then((r) => r.json())
    .then((c: { oneClick?: boolean; mode?: 'cashfree' | 'razorpay' | 'mock' }) => ({
      oneClick: Boolean(c.oneClick),
      mode: c.mode
    }))
    .catch(() => ({ oneClick: false })));

/** One Click Checkout: Razorpay Magic / Cashfree collects mobile number, OTP login, saved address and payment directly. */
/** `fallback` renders instead when One Click Checkout is switched off, so the store always has a checkout. */
export default function ExpressCheckout({ disabled, fallback }: { disabled?: boolean; fallback?: React.ReactNode }) {
  const router = useRouter();
  const { cart, promoCode, clearCart, recordOrder, commitOrderStock, setIsCartOpen } = useStore();
  const [config, setConfig] = useState<OneClickConfig | null>(null);
  const [phone, setPhone] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const needsPhone = config?.mode === 'cashfree';

  useEffect(() => {
    let live = true;
    loadOneClick().then((c) => live && setConfig(c));
    return () => {
      live = false;
    };
  }, []);

  if (config?.oneClick === false) return <>{fallback}</>;

  const start = async () => {
    if (needsPhone && phone.replace(/\D/g, '').length < 10) {
      setError('Enter your 10-digit mobile number');
      return;
    }
    setBusy(true);
    setError(null);
    const cartTotal = cart.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
    trackBeginCheckout(cart, cartTotal, promoCode || undefined);

    let started: Awaited<ReturnType<typeof placeOneClickOrder>>;
    try {
      started = await placeOneClickOrder({
        ...(needsPhone && { phone }),
        promoCode: promoCode || undefined,
        items: cart.map((item) => ({ productId: item.product.id, size: String(item.selectedSize), quantity: item.quantity }))
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Express checkout is unavailable');
      setBusy(false);
      return;
    }

    const { order, gateway } = started;
    try {
      const result =
        gateway.mode === 'razorpay' && gateway.keyId
          ? await openRazorpayCheckout({
              keyId: gateway.keyId,
              gatewayOrderId: gateway.gatewayOrderId,
              amount: gateway.amount,
              description: `Order ${order.orderNumber}`,
              oneClick: true,
              showCoupons: false
            })
          : await openCashfreeCheckout({ paymentSessionId: gateway.paymentSessionId!, env: gateway.cashfreeEnv ?? 'sandbox' });
      const verified = await verifyGatewayPayment({
        orderId: order.id,
        gatewayOrderId: gateway.gatewayOrderId,
        paymentId: result.paymentId || undefined,
        signature: result.signature
      });
      trackPurchaseConversion(verified.order);
      recordOrder(verified.order);
      commitOrderStock(verified.order);
      clearCart();
      setIsCartOpen(false);
      router.push(`/order-success/${verified.order.id}`);
    } catch (err) {
      const reason = err instanceof Error ? err.message : 'Payment could not be completed';
      const dismissed = err instanceof PaymentError && err.dismissed;
      reportPaymentFailure({
        orderId: order.id,
        gatewayOrderId: gateway.gatewayOrderId,
        paymentId: err instanceof PaymentError ? err.paymentId : undefined,
        failureReason: dismissed ? 'Payment window closed' : reason
      });
      setError(dismissed ? 'Express checkout was closed. Your bag is saved.' : reason);
      setBusy(false);
    }
  };

  return (
    <div>
      {needsPhone && (
        <input
          type="tel"
          inputMode="numeric"
          autoComplete="tel-national"
          placeholder="Mobile number"
          aria-label="Mobile number for checkout"
          value={phone}
          maxLength={14}
          onChange={(e) => {
            setPhone(e.target.value.replace(/[^\d+ ]/g, ''));
            if (error) setError(null);
          }}
          onKeyDown={(e) => e.key === 'Enter' && !busy && !disabled && start()}
          style={{ width: '100%', padding: '0.85rem', marginBottom: '0.6rem', border: '1px solid var(--border-color, #d9d3c9)', fontSize: '0.9rem', background: '#fff' }}
        />
      )}
      <button
        type="button"
        onClick={start}
        disabled={busy || disabled || config === null}
        className="btn-primary"
        style={{ width: '100%', padding: '1rem', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '0.5rem', opacity: busy || disabled ? 0.6 : 1, cursor: busy || disabled ? 'not-allowed' : 'pointer' }}
      >
        {busy ? <Loader2 size={16} style={{ animation: 'spin 1s linear infinite' }} /> : <Zap size={16} />}
        <span>{busy ? 'Opening secure checkout…' : 'Checkout'}</span>
      </button>
      <p style={{ fontSize: '0.7rem', color: error ? '#B3261E' : 'var(--text-muted)', marginTop: '0.45rem', textAlign: 'center' }}>
        {error || `OTP login, saved addresses & 1-tap pay — powered by ${config?.mode === 'razorpay' ? 'Razorpay' : 'Cashfree'}`}
      </p>
    </div>
  );
}
