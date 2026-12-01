'use client';

import React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { X, Trash2, ArrowRight, ShieldCheck, Flame, Plus, Minus } from 'lucide-react';
import { useStore } from '@/context/StoreContext';
import ExpressCheckout from '@/components/checkout/ExpressCheckout';

export default function CartDrawer() {
  const router = useRouter();
  const { 
    cart, 
    isCartOpen, 
    setIsCartOpen, 
    removeFromCart, 
    updateQuantity, 
    cartSubtotal, 
    cartDiscount, 
    promoDiscount,
    milestoneDiscount,
    promoCode, 
    products,
    addToCart,
    unavailableItems,
    formatPrice 
  } = useStore();

  if (!isCartOpen) return null;

  const finalTotal = Math.max(0, cartSubtotal - cartDiscount);

  // Cross-sell: in-stock items not in the bag, bestsellers first.
  const cartProductIds = new Set(cart.map((i) => i.product.id));
  const bagSizes = new Set(cart.map((i) => i.selectedSize));
  const recommendations = products
    .filter((p) => p.inStock && p.stockCount > 0 && !cartProductIds.has(p.id))
    .map((p) => ({
      p,
      score: p.isBestseller ? 0 : 1
    }))
    .sort((a, b) => a.score - b.score || a.p.price - b.p.price)
    .slice(0, 6)
    .map((r) => r.p);

  const proceedToCheckout = () => {
    setIsCartOpen(false);
    router.push('/checkout');
  };

  return (
    <div className="modal-backdrop" onClick={() => setIsCartOpen(false)}>
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          position: 'fixed',
          top: 0,
          right: 0,
          bottom: 0,
          width: '100%',
          maxWidth: '480px',
          backgroundColor: '#FFFFFF',
          boxShadow: 'var(--shadow-drawer)',
          zIndex: 1100,
          display: 'flex',
          flexDirection: 'column',
          animation: 'slideInRight 0.3s var(--ease-luxury) forwards'
        }}
      >
        {/* Drawer Header */}
        <div
          style={{
            padding: '1.25rem 1.75rem',
            borderBottom: '1px solid var(--border-subtle)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            backgroundColor: '#FAF8F5'
          }}
        >
          <div>
            <h2
              style={{
                fontFamily: 'var(--font-serif)',
                fontSize: '1.4rem',
                fontWeight: 500,
                color: 'var(--text-primary)'
              }}
            >
              Your Shopping Bag
            </h2>
            <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
              {cart.length === 0 ? 'Bag is empty' : `${cart.reduce((s, i) => s + i.quantity, 0)} ${cart.reduce((s, i) => s + i.quantity, 0) === 1 ? 'item' : 'items'}`}
            </p>
          </div>
          <button
            onClick={() => setIsCartOpen(false)}
            aria-label="Close Shopping Bag"
            style={{
              padding: '0.5rem',
              color: 'var(--text-primary)',
              borderRadius: '50%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            <X size={20} />
          </button>
        </div>

        {/* Items List */}
        <div
          style={{
            flex: 1,
            overflowY: 'auto',
            padding: '1.25rem 1.75rem',
            display: 'flex',
            flexDirection: 'column',
            gap: '1.25rem'
          }}
        >
          {cart.length === 0 ? (
            <div
              style={{
                flex: 1,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                textAlign: 'center',
                padding: '3rem 1rem'
              }}
            >
              <div
                style={{
                  width: '64px',
                  height: '64px',
                  borderRadius: '50%',
                  backgroundColor: '#FFF1EA',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginBottom: '1rem'
                }}
              >
                <Flame size={24} color="var(--color-fire)" />
              </div>
              <h3 style={{ fontFamily: 'var(--font-serif)', fontSize: '1.4rem', marginBottom: '0.5rem' }}>
                Your bag is as empty as a summer-vacation diary
              </h3>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '1.5rem', maxWidth: '280px' }}>
                Add a little 90s spark: jet-flame and flip-top lighters with vintage matchbox art.
              </p>
              <button
                onClick={() => {
                  setIsCartOpen(false);
                  router.push('/shop');
                }}
                className="btn-primary"
              >
                Explore Collections
              </button>
            </div>
          ) : (
            cart.map((item) => (
              <div
                key={item.id}
                style={{
                  display: 'flex',
                  gap: '1rem',
                  paddingBottom: '1.25rem',
                  borderBottom: '1px solid var(--border-subtle)'
                }}
              >
                {/* Thumbnail */}
                <Link
                  href={`/product/${item.product.slug}`}
                  onClick={() => setIsCartOpen(false)}
                  style={{
                    width: '84px',
                    height: '112px',
                    borderRadius: '4px',
                    overflow: 'hidden',
                    flexShrink: 0,
                    backgroundColor: 'var(--bg-subtle)'
                  }}
                >
                  <img
                    src={item.product.images[0]}
                    alt={item.product.title}
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                  />
                </Link>

                {/* Details */}
                <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <Link
                      href={`/product/${item.product.slug}`}
                      onClick={() => setIsCartOpen(false)}
                      style={{
                        fontFamily: 'var(--font-serif)',
                        fontSize: '1.05rem',
                        fontWeight: 600,
                        color: 'var(--text-primary)',
                        lineHeight: 1.2
                      }}
                    >
                      {item.product.title}
                    </Link>
                    <button
                      onClick={() => removeFromCart(item.id)}
                      aria-label="Remove item"
                      style={{
                        color: 'var(--text-muted)',
                        padding: '0.2rem',
                        transition: 'color 0.2s ease'
                      }}
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>

                  <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
                    {item.product.color && <>Design: <strong>{item.product.color}</strong> · </>}<strong>{item.selectedSize}</strong>
                  </p>

                  {unavailableItems.includes(item) && (
                    <p style={{ fontSize: '0.75rem', color: '#B3261E', fontWeight: 600, marginTop: '0.35rem' }}>
                      Sold out · remove to continue
                    </p>
                  )}

                  {item.selectedStitching && item.selectedStitching.price > 0 && (
                    <p style={{ fontSize: '0.72rem', color: 'var(--accent-gold)', marginTop: '0.15rem' }}>
                      + {item.selectedStitching.name} ({formatPrice(item.selectedStitching.price)})
                    </p>
                  )}

                  {/* Price & Quantity Controls */}
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      marginTop: 'auto',
                      paddingTop: '0.75rem'
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        border: '1px solid var(--border-medium)',
                        borderRadius: '4px'
                      }}
                    >
                      <button
                        onClick={() => updateQuantity(item.id, item.quantity - 1)}
                        style={{ padding: '0.25rem 0.5rem', color: 'var(--text-primary)' }}
                        aria-label="Decrease quantity"
                      >
                        <Minus size={12} />
                      </button>
                      <span style={{ fontSize: '0.8rem', padding: '0 0.4rem', fontWeight: 600 }}>
                        {item.quantity}
                      </span>
                      <button
                        onClick={() => updateQuantity(item.id, item.quantity + 1)}
                        style={{ padding: '0.25rem 0.5rem', color: 'var(--text-primary)' }}
                        aria-label="Increase quantity"
                      >
                        <Plus size={12} />
                      </button>
                    </div>

                    <span style={{ fontWeight: 600, fontSize: '0.95rem', textDecoration: unavailableItems.includes(item) ? 'line-through' : undefined, color: unavailableItems.includes(item) ? 'var(--text-muted)' : undefined }}>
                      {formatPrice(item.unitPrice * item.quantity)}
                    </span>
                  </div>
                </div>
              </div>
            ))
          )}

          {cart.length > 0 && recommendations.length > 0 && (
            <div>
              <p style={{ fontFamily: 'var(--font-serif)', fontSize: '1.05rem', fontWeight: 600, marginBottom: '0.2rem' }}>
                Add to Your Collection
              </p>
              <div style={{ display: 'flex', gap: '0.75rem', overflowX: 'auto', paddingBottom: '0.5rem', marginTop: '0.6rem' }}>
                {recommendations.map((p) => (
                  <div key={p.id} style={{ width: '128px', flexShrink: 0, display: 'flex', flexDirection: 'column' }}>
                    <Link
                      href={`/product/${p.slug}`}
                      onClick={() => setIsCartOpen(false)}
                      style={{ display: 'block', height: '160px', borderRadius: '4px', overflow: 'hidden', backgroundColor: 'var(--bg-subtle)' }}
                    >
                      <img src={p.images[0]} alt={p.title} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    </Link>
                    <p style={{ fontSize: '0.75rem', fontWeight: 500, marginTop: '0.4rem', lineHeight: 1.25, overflow: 'hidden', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical' }}>
                      {p.title}
                    </p>
                    <p style={{ fontSize: '0.78rem', fontWeight: 600, marginTop: '0.2rem' }}>
                      {formatPrice(p.price)}
                      {p.compareAtPrice && p.compareAtPrice > p.price && (
                        <span style={{ marginLeft: '0.3rem', fontSize: '0.68rem', fontWeight: 400, color: 'var(--text-muted)', textDecoration: 'line-through' }}>
                          {formatPrice(p.compareAtPrice)}
                        </span>
                      )}
                    </p>
                    {(() => {
                      // Only quick-add a size the shopper has already chosen elsewhere in the bag; otherwise let them pick
                      const size = p.sizes.length <= 1 ? p.sizes[0] || 'Free Size' : p.sizes.find((s) => bagSizes.has(s));
                      const style = { marginTop: 'auto', padding: '0.4rem', fontSize: '0.68rem', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '0.25rem' };
                      return size ? (
                        <button onClick={() => addToCart(p, size)} className="btn-secondary" style={style}>
                          <Plus size={12} /> Add {p.sizes.length > 1 ? `(${size})` : ''}
                        </button>
                      ) : (
                        <Link href={`/product/${p.slug}`} onClick={() => setIsCartOpen(false)} className="btn-secondary" style={style}>
                          Choose size
                        </Link>
                      );
                    })()}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Drawer Footer with Checkout */}
        {cart.length > 0 && (
          <div
            style={{
              padding: '1.25rem 1.75rem',
              borderTop: '1px solid var(--border-subtle)',
              backgroundColor: '#FAF8F5'
            }}
          >
            {/* Calculations */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', marginBottom: '1rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                <span>Subtotal</span>
                <span>{formatPrice(cartSubtotal)}</span>
              </div>
              {promoDiscount > 0 && (
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', color: 'var(--color-earth-brown)' }}>
                  <span>Discount ({promoCode})</span>
                  <span>- {formatPrice(promoDiscount)}</span>
                </div>
              )}
              {milestoneDiscount > 0 && (
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', color: 'var(--color-earth-brown)' }}>
                  <span>Milestone Reward</span>
                  <span>- {formatPrice(milestoneDiscount)}</span>
                </div>
              )}
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  fontSize: '1.05rem',
                  fontWeight: 700,
                  marginTop: '0.5rem',
                  paddingTop: '0.5rem',
                  borderTop: '1px solid var(--border-subtle)',
                  color: 'var(--text-primary)'
                }}
              >
                <span>Total Due</span>
                <span>{formatPrice(finalTotal)}</span>
              </div>
            </div>

            {/* Checkout CTA */}
            {unavailableItems.length > 0 && (
              <p style={{ fontSize: '0.75rem', color: '#B3261E', marginBottom: '0.6rem', textAlign: 'center' }}>
                Remove sold-out {unavailableItems.length === 1 ? 'item' : 'items'} to check out.
              </p>
            )}
            <ExpressCheckout
              disabled={unavailableItems.length > 0}
              fallback={
                <button
                  onClick={proceedToCheckout}
                  disabled={unavailableItems.length > 0}
                  className="btn-primary"
                  style={{ width: '100%', padding: '1rem', display: 'flex', justifyContent: 'center', gap: '0.5rem', opacity: unavailableItems.length > 0 ? 0.5 : 1, cursor: unavailableItems.length > 0 ? 'not-allowed' : 'pointer' }}
                >
                  <span>Proceed to Checkout</span>
                  <ArrowRight size={16} />
                </button>
              }
            />

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.4rem',
                marginTop: '0.75rem',
                fontSize: '0.72rem',
                color: 'var(--text-muted)'
              }}
            >
              <ShieldCheck size={13} color="#1F7A4D" />
              <span>Insured shipping · 7-day easy returns</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
