'use client';

import type { CSSProperties } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { X, Trash2, ArrowRight, ShieldCheck, Plus, Minus, CheckCircle2, Truck } from 'lucide-react';
import { useStore } from '@/context/StoreContext';
import { computeTotals, getCartRewards } from '@/lib/cartRewards';
import ExpressCheckout from '@/components/checkout/ExpressCheckout';

const MONEY_SHOWER_PIECES: Array<{
  src: string;
  left: string;
  width: number;
  duration: string;
  delay: string;
  sway: string;
  spinStart: string;
  spinMid: string;
  spinEnd: string;
}> = [
  { src: '/images/money/note-500.svg', left: '4%', width: 50, duration: '3.4s', delay: '-0.4s', sway: '22px', spinStart: '-24deg', spinMid: '18deg', spinEnd: '150deg' },
  { src: '/images/money/rupee-coin.svg', left: '12%', width: 30, duration: '2.9s', delay: '-1.8s', sway: '-16px', spinStart: '0deg', spinMid: '180deg', spinEnd: '360deg' },
  { src: '/images/money/note-2000.svg', left: '20%', width: 54, duration: '4.1s', delay: '-2.6s', sway: '28px', spinStart: '15deg', spinMid: '-28deg', spinEnd: '-165deg' },
  { src: '/images/money/note-bundle.svg', left: '28%', width: 46, duration: '3.7s', delay: '-0.9s', sway: '-20px', spinStart: '-12deg', spinMid: '25deg', spinEnd: '120deg' },
  { src: '/images/money/note-500.svg', left: '36%', width: 48, duration: '3.2s', delay: '-2.1s', sway: '18px', spinStart: '22deg', spinMid: '-20deg', spinEnd: '175deg' },
  { src: '/images/money/rupee-coin.svg', left: '44%', width: 28, duration: '2.7s', delay: '-0.2s', sway: '14px', spinStart: '10deg', spinMid: '-160deg', spinEnd: '-340deg' },
  { src: '/images/money/note-2000.svg', left: '52%', width: 52, duration: '4.4s', delay: '-3.1s', sway: '-26px', spinStart: '-18deg', spinMid: '30deg', spinEnd: '190deg' },
  { src: '/images/money/note-500.svg', left: '60%', width: 46, duration: '3.5s', delay: '-1.3s', sway: '24px', spinStart: '8deg', spinMid: '-22deg', spinEnd: '-140deg' },
  { src: '/images/money/note-bundle.svg', left: '68%', width: 44, duration: '3.9s', delay: '-2.9s', sway: '-18px', spinStart: '-30deg', spinMid: '16deg', spinEnd: '130deg' },
  { src: '/images/money/rupee-coin.svg', left: '76%', width: 32, duration: '3.0s', delay: '-1.1s', sway: '20px', spinStart: '0deg', spinMid: '190deg', spinEnd: '380deg' },
  { src: '/images/money/note-2000.svg', left: '83%', width: 50, duration: '3.8s', delay: '-0.6s', sway: '-22px', spinStart: '20deg', spinMid: '-26deg', spinEnd: '-160deg' },
  { src: '/images/money/note-500.svg', left: '90%', width: 48, duration: '4.2s', delay: '-2.4s', sway: '-16px', spinStart: '-14deg', spinMid: '24deg', spinEnd: '165deg' },
  { src: '/images/money/note-bundle.svg', left: '16%', width: 42, duration: '4.5s', delay: '-3.6s', sway: '20px', spinStart: '12deg', spinMid: '-18deg', spinEnd: '145deg' },
  { src: '/images/money/note-500.svg', left: '48%', width: 44, duration: '3.6s', delay: '-1.7s', sway: '-24px', spinStart: '-20deg', spinMid: '22deg', spinEnd: '-150deg' },
  { src: '/images/money/note-2000.svg', left: '72%', width: 48, duration: '4.0s', delay: '-3.3s', sway: '16px', spinStart: '18deg', spinMid: '-24deg', spinEnd: '170deg' },
  { src: '/images/money/rupee-coin.svg', left: '87%', width: 26, duration: '2.8s', delay: '-1.5s', sway: '-14px', spinStart: '0deg', spinMid: '-180deg', spinEnd: '-360deg' },
];

export default function CartDrawer() {
  const router = useRouter();
  const { 
    cart, 
    isCartOpen, 
    setIsCartOpen, 
    removeFromCart, 
    updateQuantity, 
    cartSubtotal, 
    cartItemCount,
    promoCode, 
    products,
    addToCart,
    unavailableItems,
    formatPrice 
  } = useStore();

  if (!isCartOpen) return null;

  const rewards = getCartRewards(cartSubtotal, cartItemCount);
  const { promoDiscount, milestoneDiscount, shippingFee, total: finalTotal } = computeTotals(
    cartSubtotal,
    cartItemCount,
    promoCode || undefined,
    'standard'
  );
  const rewardProgress = Math.min(100, Math.round((cartItemCount / 3) * 100));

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

  const totalQty = cart.reduce((s, i) => s + i.quantity, 0);
  const isMoneyShower = totalQty > 6;
  const cartReaction =
    totalQty > 6
      ? {
          text: 'Paisa hi paisa! Poori dukaan hi le lo fir!',
          src: '/images/memes/ambani-level.jpg',
        }
      : totalQty >= 3
      ? {
          text: '10% off unlocked! Ab toh rukna mat, boss!',
          src: '/images/memes/fresh-maal.jpg',
        }
      : totalQty === 2
      ? {
          text: 'Aap toh bohot ameer ho, ye bhi le lo fir!',
          src: '/images/memes/bohot-ameer.jpg?v=2',
        }
      : {
          text: 'Ek aur le lo, bhaiya / bhabhi?',
          src: '/images/memes/ek-aur-le-lo.jpg',
        };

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
        {/* Money Shower Overlay (triggers after 6 items) */}
        {isMoneyShower && (
          <div className="money-shower-overlay" aria-hidden="true">
            {MONEY_SHOWER_PIECES.map((piece, idx) => (
              <img
                key={idx}
                src={piece.src}
                alt=""
                className="money-shower-piece"
                style={
                  {
                    left: piece.left,
                    width: `${piece.width}px`,
                    height: 'auto',
                    animationDuration: piece.duration,
                    animationDelay: piece.delay,
                    '--sway': piece.sway,
                    '--spin-start': piece.spinStart,
                    '--spin-mid': piece.spinMid,
                    '--spin-end': piece.spinEnd,
                  } as CSSProperties
                }
              />
            ))}
          </div>
        )}

        {/* Drawer Header */}
        <div
          style={{
            padding: '1.25rem 1.5rem',
            borderBottom: '1px solid var(--border-subtle)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            backgroundColor: 'var(--bg-canvas)'
          }}
        >
          <div>
            <h2
              style={{
                fontFamily: 'var(--font-heading-family)',
                fontSize: '1.35rem',
                fontWeight: 800,
                color: 'var(--text-primary)'
              }}
            >
              Your Bag, Boss
            </h2>
            <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
              {cart.length === 0 ? 'Nothing packed yet' : `${cart.reduce((s, i) => s + i.quantity, 0)} ${cart.reduce((s, i) => s + i.quantity, 0) === 1 ? 'piece' : 'pieces'}`}
            </p>
          </div>
          <button
            onClick={() => setIsCartOpen(false)}
            aria-label="Close Shopping Bag"
            className="header-icon-btn"
            style={{ color: 'var(--text-primary)' }}
          >
            <X size={20} />
          </button>
        </div>

        {/* Bundle & Free Shipping Progress Banner */}
        {cart.length > 0 && (
          <div
            style={{
              padding: '0.8rem 1.5rem',
              backgroundColor: rewards.discountPct > 0 ? '#EDF7F1' : '#FFF8ED',
              borderBottom: '1px solid var(--border-subtle)'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', fontSize: '0.78rem', color: 'var(--text-primary)', lineHeight: 1.35 }}>
              {rewards.discountPct > 0 ? (
                <CheckCircle2 size={15} color="#1F7A4D" style={{ flexShrink: 0 }} />
              ) : (
                <Truck size={15} color="var(--color-fire)" style={{ flexShrink: 0 }} />
              )}
              <span>
                {cartItemCount < 2 ? (
                  <>Toss in <strong>1 more lighter</strong> and shipping&apos;s on me · Grab <strong>2 more</strong> for <strong>10% off + FREE shipping</strong></>
                ) : cartItemCount === 2 ? (
                  <><strong>Shipping&apos;s on me!</strong> Take <strong>1 more lighter</strong> and I&apos;ll knock <strong>10% off</strong> the whole lot</>
                ) : (
                  <><strong>Done deal—10% off + FREE shipping</strong> on the house!</>
                )}
              </span>
            </div>
            <div
              style={{
                marginTop: '0.5rem',
                height: '5px',
                borderRadius: '999px',
                backgroundColor: 'rgba(17, 17, 17, 0.1)',
                overflow: 'hidden'
              }}
            >
              <div
                style={{
                  width: `${rewardProgress}%`,
                  height: '100%',
                  backgroundColor: rewards.discountPct > 0 ? '#1F7A4D' : 'var(--color-fire)',
                  transition: 'width 0.25s ease'
                }}
              />
            </div>
          </div>
        )}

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
              <h3 style={{ fontFamily: 'var(--font-serif)', fontSize: '1.4rem', marginBottom: '0.5rem' }}>
                Bag khaali hai, friend
              </h3>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '1.25rem', maxWidth: '280px' }}>
                Come look at what&apos;s on the table—solid metal windproof flip-top flint lighters wrapped in vintage matchbox art.
              </p>
              <img
                src="/images/memes/empty-cart.jpg"
                alt=""
                aria-hidden="true"
                style={{
                  width: '124px',
                  height: '124px',
                  objectFit: 'cover',
                  objectPosition: 'center 20%',
                  borderRadius: '14px',
                  transform: 'rotate(-3deg)',
                  marginBottom: '1.5rem',
                }}
              />
              <button
                onClick={() => {
                  setIsCartOpen(false);
                  router.push('/shop');
                }}
                className="btn-primary"
              >
                See What&apos;s on the Table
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

          {cart.length > 0 && (
            <div>
              <p
                key={cartReaction.text}
                style={{
                  fontFamily: 'var(--font-serif)',
                  fontSize: '1.05rem',
                  fontWeight: 600,
                  marginBottom: '0.2rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.55rem',
                }}
              >
                <span>{cartReaction.text}</span>
                <img
                  src={cartReaction.src}
                  alt=""
                  aria-hidden="true"
                  style={{
                    width: '48px',
                    height: '48px',
                    objectFit: 'cover',
                    borderRadius: '8px',
                    flexShrink: 0,
                  }}
                />
              </p>
              {recommendations.length > 0 && (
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
              )}
            </div>
          )}
        </div>

        {/* Drawer Footer with Checkout */}
        {cart.length > 0 && (
          <div
            style={{
              padding: '1.25rem 1.5rem',
              borderTop: '1px solid var(--border-subtle)',
              backgroundColor: 'var(--bg-canvas)'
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
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', color: '#1F7A4D', fontWeight: 600 }}>
                  <span>Bundle Offer ({Math.round(rewards.discountPct * 100)}% off)</span>
                  <span>- {formatPrice(milestoneDiscount)}</span>
                </div>
              )}
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                <span>Shipping</span>
                <span style={{ color: shippingFee === 0 ? '#1F7A4D' : undefined, fontWeight: shippingFee === 0 ? 600 : undefined }}>
                  {shippingFee === 0 ? 'FREE' : formatPrice(shippingFee)}
                </span>
              </div>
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
              <span>Insured delivery · 7-day easy returns if unused</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
