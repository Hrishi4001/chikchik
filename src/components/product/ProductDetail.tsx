'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import {
  Heart,
  Share2,
  Truck,
  ChevronRight,
  ChevronLeft,
  X,
  Plus,
  Minus,
  Gift,
  Lock,
  ShieldCheck,
  CheckCircle2,
  AlarmClock,
  MapPin,
  Loader2,
  Droplet
} from 'lucide-react';
import FlameIcon from '@/components/ui/FlameIcon';
import { useStore } from '@/context/StoreContext';
import { Product, SizeOption } from '@/lib/types';
import { LEGAL } from '@/lib/legal';
import ProductCard from '@/components/product/ProductCard';
import ProductReviews, { Stars } from '@/components/product/ProductReviews';
import { averageRating, useReviews } from '@/lib/reviews';
import { trackViewItem } from '@/lib/googleAds';
import { usePreorderCounts } from '@/lib/usePreorderCounts';

const SHOW_DELIVERY_CHECKER = false;

function deliveryDate(days: number) {
  return new Date(Date.now() + days * 86400000).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });
}

export default function ProductDetail({ slug }: { slug: string }) {
  const { products, productsLoaded } = useStore();
  const product = products.find((p) => p.slug === slug);

  if (!product) {
    // Admin-added products only exist after the browser catalog loads
    if (!productsLoaded) return <div className="product-page-main" style={{ minHeight: '70vh' }} />;
    return (
      <section className="container page-container" style={{ minHeight: '60vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center', gap: '0.9rem' }}>
        <h1 className="page-title" style={{ marginBottom: 0 }}>Arre, can&apos;t find that piece on the table</h1>
        <p className="page-subtitle" style={{ maxWidth: '420px' }}>
          Either it&apos;s sold out or the link&apos;s off. Come look at what else I&apos;ve got ready for you.
        </p>
        <Link href="/shop" className="btn-primary" style={{ marginTop: '0.5rem' }}>See all lighters</Link>
      </section>
    );
  }

  return <ProductView key={product.id} product={product} />;
}

function ProductView({ product }: { product: Product }) {
  const { 
    products, 
    addToCart, 
    formatPrice, 
    isInWishlist, 
    toggleWishlist, 
    checkPincode, 
    showToast 
  } = useStore();

  const [selectedImage, setSelectedImage] = useState(0);
  const [qty, setQty] = useState(1);

  const trackedProductId = useRef<string | null>(null);
  useEffect(() => {
    if (trackedProductId.current === product.id) return;
    trackedProductId.current = product.id;
    trackViewItem(product);
  }, [product]);
  const isFreeSizeProduct = product.sizes.length <= 1;
  // Never pre-select a size for multi-size pieces; a silent default leads to wrong-size orders
  const [selectedSize, setSelectedSize] = useState<SizeOption | null>(isFreeSizeProduct ? product.sizes[0] || 'Free Size' : null);
  const [sizeError, setSizeError] = useState(false);
  const sizeBlockRef = useRef<HTMLDivElement>(null);
  const [pincodeInput, setPincodeInput] = useState('');
  const [checkingPincode, setCheckingPincode] = useState(false);
  const [pincodeResult, setPincodeResult] = useState<{
    checked: boolean;
    pincode?: string;
    serviceable: boolean;
    city?: string;
    state?: string;
    days?: number;
    expressDays?: number;
    cod?: boolean;
    prepaid?: boolean;
    isOda?: boolean;
    source?: 'delhivery' | 'fallback';
    tatSource?: 'delhivery' | 'estimate';
  } | null>(null);
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState(0);
  const [openAccordions, setOpenAccordions] = useState<Record<string, boolean>>({
    details: true,
    washcare: false,
    delivery: false,
    reviews: false
  });

  const [isStickyVisible, setIsStickyVisible] = useState(false);
  const mainBuyCtaRef = useRef<HTMLDivElement>(null);

  const { reviews: storeReviews, addReview } = useReviews();
  const allReviews = [...storeReviews.filter((r) => r.productId === product.id), ...product.reviews];
  const reviewAverage = averageRating(allReviews);

  const isFavorited = isInWishlist(product.id);
  const isSoldOut = !product.inStock || product.stockCount <= 0;
  const isPreorder = !!product.isPreorder;
  const preorderCounts = usePreorderCounts();
  const productPreorder = preorderCounts?.byProduct[product.id];
  const editionSize = product.editionSize ?? 500;
  const claimedUnits = productPreorder?.units ?? 0;
  const claimedPct = Math.min(100, Math.round((claimedUnits / editionSize) * 100));
  const shipWindow = product.preorderShipWindow || 'Batch 01 unlocks at 500 orders';
  const remainingUnits = Math.max(0, editionSize - claimedUnits);
  const isBatchLocked = claimedUnits >= editionSize;
  // Single pack size: show it as a fact instead of a picker
  const isFreeSize = product.sizes.length <= 1;
  const savings = product.compareAtPrice && product.compareAtPrice > product.price ? product.compareAtPrice - product.price : 0;
  const sku = product.id.toUpperCase();
  const isJetFlame = /jet[- ]?flame/i.test(product.fabric + product.subtitle);
  const lighterType = isJetFlame ? 'Jet Flame Lighter' : 'Flip-Top Flint Lighter';

  // Track scroll position to reveal sticky Add to Cart bar
  useEffect(() => {
    const handleScroll = () => {
      if (mainBuyCtaRef.current) {
        const rect = mainBuyCtaRef.current.getBoundingClientRect();
        setIsStickyVisible(rect.bottom < 0);
      }
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    if (!isLightboxOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      setIsLightboxOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isLightboxOpen]);

  const toggleAccordion = (key: string) => {
    setOpenAccordions(prev => ({
      ...prev,
      [key]: !prev[key]
    }));
  };

  const runPincodeCheck = async (rawPin: string) => {
    const clean = rawPin.replace(/\D/g, '').slice(0, 6);
    if (!clean) return;
    if (clean.length !== 6) {
      setPincodeResult({ checked: true, pincode: clean, serviceable: false });
      return;
    }
    setCheckingPincode(true);
    try {
      try {
        localStorage.setItem('chikchik_pincode', clean);
      } catch {}
      const r = await fetch(`/api/shipping/serviceability?pincode=${clean}`);
      if (r.ok) {
        const data = await r.json();
        setPincodeResult({
          checked: true,
          pincode: clean,
          serviceable: !!data.serviceable,
          city: data.city,
          state: data.state,
          days: data.days,
          expressDays: data.expressDays,
          cod: data.cod,
          prepaid: data.prepaid,
          isOda: data.isOda,
          source: data.source,
          tatSource: data.tatSource
        });
        return;
      }
    } catch {}
    finally {
      setCheckingPincode(false);
    }
    const res = checkPincode(clean);
    setPincodeResult({ checked: true, pincode: clean, ...res, source: 'fallback', tatSource: 'estimate' });
  };

  useEffect(() => {
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled || !SHOW_DELIVERY_CHECKER) return;
      try {
        const saved = localStorage.getItem('chikchik_pincode');
        if (saved && /^\d{6}$/.test(saved)) {
          setPincodeInput(saved);
          runPincodeCheck(saved);
        }
      } catch {}
    });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handlePincodeCheck = (e: React.FormEvent) => {
    e.preventDefault();
    runPincodeCheck(pincodeInput);
  };

  const requireSize = (): SizeOption | null => {
    if (selectedSize) return selectedSize;
    setSizeError(true);
    sizeBlockRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    return null;
  };

  const handleAddToCart = () => {
    const size = requireSize();
    if (size) addToCart(product, size, undefined, qty);
  };

  const handleBuyNow = () => {
    const size = requireSize();
    if (!size) return;
    addToCart(product, size, undefined, qty, true);
  };

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({ title: product.title, url: window.location.href });
      } catch {}
      return;
    }
    if (navigator.clipboard) {
      navigator.clipboard.writeText(window.location.href);
      showToast('Link copied—go show your friends!', 'info');
    }
  };

  const galleryTrackRef = useRef<HTMLDivElement>(null);
  const galleryCount = product.images.length;

  // Mobile carousel only; on desktop the track is a static grid and never scrolls
  // Image a programmatic scroll is heading to; scroll events on the way there are ignored
  const scrollTargetRef = useRef<number | null>(null);

  const goToImage = (idx: number) => {
    const track = galleryTrackRef.current;
    const target = track?.children[idx] as HTMLElement | undefined;
    if (track && target) {
      scrollTargetRef.current = idx;
      track.scrollTo({ left: target.offsetLeft, behavior: 'smooth' });
    }
    setSelectedImage(idx);
  };

  const handleGalleryScroll = () => {
    const track = galleryTrackRef.current;
    const first = track?.children[0] as HTMLElement | undefined;
    if (!track || !first) return;
    const idx = Math.min(galleryCount - 1, Math.round(track.scrollLeft / (first.offsetWidth + 8)));
    if (scrollTargetRef.current !== null) {
      if (idx !== scrollTargetRef.current) return;
      scrollTargetRef.current = null;
    }
    if (idx !== selectedImage) setSelectedImage(idx);
  };

  const openLightbox = (index: number) => {
    setLightboxIndex(index);
    setIsLightboxOpen(true);
  };

  // Other in-stock pieces first
  const relatedProducts = products
    .filter((p) => p.id !== product.id)
    .sort((a, b) => Number(b.inStock && b.stockCount > 0) - Number(a.inStock && a.stockCount > 0))
    .slice(0, 4);

  const badges = [
    { icon: <ShieldCheck size={26} strokeWidth={1.6} />, label: 'Solid metal build' },
    { icon: <Gift size={26} strokeWidth={1.6} />, label: 'Boxed to gift' },
    { icon: <Truck size={26} strokeWidth={1.6} />, label: 'Dispatches in 1–2 business days' },
    { icon: <Lock size={26} strokeWidth={1.6} />, label: 'Safe checkout' }
  ];

  const accordion = (key: string, title: string, body: React.ReactNode, id?: string) => (
    <div className="pdp-accordion" id={id}>
      <button className="pdp-accordion-header" onClick={() => toggleAccordion(key)} aria-expanded={openAccordions[key]}>
        <span>{title}</span>
        <span className={`pdp-accordion-icon ${openAccordions[key] ? 'is-open' : ''}`}><Plus size={14} /></span>
      </button>
      {openAccordions[key] && <div className="pdp-accordion-body">{body}</div>}
    </div>
  );

  return (
    <div className="pdp-main">

      {/* Main Product Hero: image stack left, sticky details right (stacked on mobile) */}
      <div className="pdp-layout">
        {/* Gallery: one large image then a two-up grid on desktop; swipeable carousel on mobile */}
        <div className="pdp-gallery">
          <div
            ref={galleryTrackRef}
            className="pdp-gallery-track"
            onScroll={handleGalleryScroll}
          >
            {product.images.map((img, idx) => (
              <button key={idx} type="button" className="pdp-gallery-item" onClick={() => openLightbox(idx)} aria-label={`Zoom image ${idx + 1}`}>
                <img
                  src={img}
                  alt={`${product.title}, designer lighter, view ${idx + 1} of ${galleryCount}`}
                  fetchPriority={idx === 0 ? 'high' : undefined}
                  loading={idx === 0 ? 'eager' : 'lazy'}
                />
              </button>
            ))}
          </div>

          {galleryCount > 1 && (
            <div className="pdp-gallery-dots">
              {product.images.map((_, idx) => (
                <button
                  key={idx}
                  type="button"
                  className={`pdp-dot ${idx === selectedImage ? 'is-active' : ''}`}
                  onClick={() => goToImage(idx)}
                  aria-label={`Show image ${idx + 1} of ${galleryCount}`}
                  aria-current={idx === selectedImage || undefined}
                />
              ))}
            </div>
          )}
        </div>

        {/* Details panel */}
        <div className="pdp-info">
          <nav className="pdp-breadcrumb" aria-label="Breadcrumb">
            <Link href="/">Home</Link>
            <span aria-hidden="true">•</span>
            <Link href="/shop">Shop</Link>
            <span aria-hidden="true">•</span>
            <span className="is-current">{product.title}</span>
          </nav>

          <p className="pdp-eyebrow">
            <span>{LEGAL.brand}</span>
            <span aria-hidden="true">·</span>
            <span>{product.editionNumber ? `Drop 01 · ${product.editionNumber}` : lighterType}</span>
            <span aria-hidden="true">·</span>
            <span>SKU: {sku}</span>
          </p>

          <h1 className="pdp-title">{product.title}</h1>
          {product.tagline && <p className="pdp-tagline">{product.tagline}</p>}

          <div className="pdp-price">
            <span>{formatPrice(product.price)}</span>
            {savings > 0 && (
              <>
                <s>{formatPrice(product.compareAtPrice!)}</s>
                <em>{Math.round((savings / product.compareAtPrice!) * 100)}% off</em>
              </>
            )}
          </div>

          <p className="pdp-tax">Taxes included. ₹{LEGAL.standardShippingFee} delivery per order · Take {LEGAL.bundleDiscountMinQty}+, get {LEGAL.bundleDiscountPct}% off + free delivery.</p>

          <p className="pdp-included-note">
            <Droplet size={15} strokeWidth={2} aria-hidden="true" />
            <span><strong>Included in the package:</strong> 5 ml liquid bottle</span>
          </p>

          {allReviews.length > 0 && (
            <button
              type="button"
              className="pdp-rating"
              onClick={() => {
                setOpenAccordions((prev) => ({ ...prev, reviews: true }));
                setTimeout(() => document.getElementById('product-reviews')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50);
              }}
            >
              <Stars value={Math.round(reviewAverage)} size={13} />
              <span>{reviewAverage.toFixed(1)} · {allReviews.length} {allReviews.length === 1 ? 'review' : 'reviews'}</span>
            </button>
          )}

          {!isFreeSize && (
            <div className="variant-option-block" ref={sizeBlockRef}>
              <span className="variant-label-title" id="sizeLabel" style={sizeError ? { color: '#B3261E' } : undefined}>
                {selectedSize ? `Option: ${selectedSize}` : sizeError ? 'Please select an option' : 'Select an option'}
              </span>
              <div className="size-pill-row" role="radiogroup" aria-labelledby="sizeLabel">
                {product.sizes.map((sz) => (
                  <button
                    key={sz}
                    type="button"
                    role="radio"
                    aria-checked={selectedSize === sz}
                    className={`size-pill ${selectedSize === sz ? 'is-active' : ''}`}
                    onClick={() => {
                      setSelectedSize(sz);
                      setSizeError(false);
                    }}
                  >
                    {sz}
                  </button>
                ))}
              </div>
            </div>
          )}

          {!isSoldOut && product.stockCount <= 5 && !isPreorder && (
            <p className="pdp-stock"><AlarmClock size={15} /> Hurry—only {product.stockCount} left on the table</p>
          )}

          {isPreorder && (
            <div className="pdp-preorder-box" aria-live="polite">
              <div className="pdp-preorder-head">
                <span className="pdp-preorder-pill">
                  {isBatchLocked ? 'Batch locked · In production' : 'Batch 01 Pre-order'}
                </span>
                <span className="pdp-preorder-window">{shipWindow}</span>
              </div>
              <div className="pdp-preorder-bar" role="progressbar" aria-valuenow={claimedUnits} aria-valuemin={0} aria-valuemax={editionSize}>
                <span style={{ width: `${claimedUnits > 0 ? Math.max(2, claimedPct) : 0}%` }} />
              </div>
              <div className="pdp-preorder-stats">
                <span>
                  {isBatchLocked ? (
                    <><strong>{claimedUnits}</strong>/{editionSize} locked — heading to production</>
                  ) : claimedUnits > 0 ? (
                    <><strong>{claimedUnits}</strong>/{editionSize} locked · <strong>{remainingUnits}</strong> left to ship</>
                  ) : (
                    <>Goal: <strong>{editionSize}</strong> orders to unlock production</>
                  )}
                </span>
              </div>
              <p className="pdp-preorder-note" style={{ margin: '0.45rem 0 0', fontSize: '0.78rem', opacity: 0.78, lineHeight: 1.4 }}>
                Free swap or 100% refund if this design doesn&apos;t hit {editionSize}. Mixed pre-orders ship together once all selected pieces unlock.
              </p>
            </div>
          )}

          <div ref={mainBuyCtaRef} className="pdp-ctas">
            {isSoldOut ? (
              <button className="pdp-btn pdp-btn--cart" disabled>Sold out</button>
            ) : (
              <div className="pdp-btn pdp-btn--cart pdp-cart-combo">
                <div className="pdp-qty" role="group" aria-label="Quantity">
                  <button type="button" onClick={() => setQty((q) => Math.max(1, q - 1))} disabled={qty <= 1} aria-label="Decrease quantity">
                    <Minus size={16} strokeWidth={2.25} />
                  </button>
                  <span aria-live="polite">{qty}</span>
                  <button type="button" onClick={() => setQty((q) => Math.min(product.stockCount, q + 1))} disabled={qty >= product.stockCount} aria-label="Increase quantity">
                    <Plus size={16} strokeWidth={2.25} />
                  </button>
                </div>
                <button type="button" onClick={handleAddToCart} className="pdp-cart-add">
                  <FlameIcon count={2} size={18} />
                  {isPreorder ? 'Reserve my spot' : 'Add to cart'}
                </button>
              </div>
            )}
            {isSoldOut ? (
              <a
                className="pdp-btn pdp-btn--buy"
                href={`https://wa.me/${LEGAL.whatsapp.replace(/\D/g, '')}?text=${encodeURIComponent(`Hey! Ping me when "${product.title}" is back on the table.`)}`}
              >
                Ping me on WhatsApp when back
              </a>
            ) : (
              <button onClick={handleBuyNow} className="pdp-btn pdp-btn--buy">
                {isPreorder ? 'Pay & lock spot' : 'Take it now'}
              </button>
            )}
          </div>

          <div className="pdp-icon-row">
            <button type="button" onClick={() => toggleWishlist(product.id)} aria-label={isFavorited ? 'Remove from wishlist' : 'Add to wishlist'} aria-pressed={isFavorited}>
              <Heart size={15} fill={isFavorited ? 'currentColor' : 'none'} />
              <span>{isFavorited ? 'Saved' : 'Save'}</span>
            </button>
            <button type="button" onClick={handleShare} aria-label="Share">
              <Share2 size={15} />
              <span>Share</span>
            </button>
          </div>

          {SHOW_DELIVERY_CHECKER && (
          <div className="pdp-delivery-box" aria-live="polite">
            <form onSubmit={handlePincodeCheck} className="pdp-pincode">
              <MapPin size={15} />
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                placeholder="Drop your PIN code to check delivery"
                aria-label="Delivery PIN code"
                value={pincodeInput}
                onChange={(e) => {
                  const clean = e.target.value.replace(/\D/g, '').slice(0, 6);
                  setPincodeInput(clean);
                  if (clean.length === 6) runPincodeCheck(clean);
                  else if (pincodeResult) setPincodeResult(null);
                }}
              />
              <button type="submit" disabled={checkingPincode}>
                {checkingPincode ? <Loader2 size={14} style={{ animation: 'spin 1s linear infinite' }} /> : 'Check'}
              </button>
            </form>

            {checkingPincode && (
              <p className="pdp-delivery-note">Checking how fast it reaches you…</p>
            )}

            {!checkingPincode && pincodeResult?.checked && (
              pincodeResult.serviceable ? (
                <div className="pdp-delivery-result">
                  <p className="pdp-delivery-ok">
                    <CheckCircle2 size={14} />
                    <span>
                      Reaches <strong>{[pincodeResult.city, pincodeResult.state].filter(Boolean).join(', ') || pincodeResult.pincode}</strong> by{' '}
                      <strong>{deliveryDate((pincodeResult.days ?? 4) + 1)}</strong> (₹{LEGAL.standardShippingFee} delivery · Free on {LEGAL.freeShippingMinQty}+{pincodeResult.isOda ? ' · Extended area' : ''})
                    </span>
                  </p>
                </div>
              ) : (
                <p className="pdp-delivery-err">
                  {pincodeResult.pincode && pincodeResult.pincode.length === 6
                    ? `Ah, my courier doesn't reach ${pincodeResult.pincode} yet—ping me on WhatsApp and we'll figure it out.`
                    : 'Type a proper 6-digit PIN code, friend.'}
                </p>
              )
            )}
          </div>
          )}

          <p className="pdp-description">{product.description}</p>

          <ul className="pdp-badges">
            {badges.map((b) => (
              <li key={b.label}>
                {b.icon}
                <span>{b.label}</span>
              </li>
            ))}
          </ul>

          <p className="pdp-policy-links">
            ₹{LEGAL.standardShippingFee} delivery · Free + {LEGAL.bundleDiscountPct}% off on {LEGAL.bundleDiscountMinQty}+ (<Link href="/pages/shipping-policy">Shipping Policy</Link>) · {LEGAL.returnWindowDays}-day returns on unused pieces (<Link href="/pages/return-exchange-policy">Return Policy</Link>).
          </p>

          <div className="pdp-accordions">
            {accordion('details', 'What you’re getting (specs & details)', (
              <>
                <dl className="pdp-specs">
                  {product.editionNumber && (
                    <div><dt>Series</dt><dd>Drop 01 &middot; Piece {product.editionNumber} (Limited Batch)</dd></div>
                  )}
                  <div><dt>Product type</dt><dd>{lighterType} &middot; Pocket Art Collectible</dd></div>
                  <div><dt>Ignition</dt><dd>{isJetFlame ? 'Piezo push-button' : 'Flint wheel (manual strike)'}</dd></div>
                  <div><dt>Flame</dt><dd>{isJetFlame ? 'Windproof jet flame' : 'Windproof soft flame (perforated chimney)'}</dd></div>
                  <div><dt>Fuel</dt><dd>{isJetFlame ? 'Refillable butane gas' : 'Refillable liquid lighter fluid (petrol/naphtha)'}</dd></div>
                  <div><dt>Material &amp; finish</dt><dd>{product.fabric}</dd></div>
                  <div><dt>Artwork / print</dt><dd>{product.craft}</dd></div>
                  <div><dt>Colour</dt><dd>{product.color}</dd></div>
                  <div><dt>In the box</dt><dd>1 × Lighter, 1 × 5 ml Liquid Bottle, Gift Box</dd></div>
                  {!isFreeSize && <div><dt>Option</dt><dd>{product.sizes.join(', ')}</dd></div>}
                </dl>
                {product.craftsmanshipDetails.length > 0 && (
                  <ul className="pdp-detail-list" style={{ marginTop: '1rem' }}>
                    {product.craftsmanshipDetails.map((value, i) => (
                      <li key={i}>
                        <CheckCircle2 size={14} />
                        <span>{value}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </>
            ))}

            {accordion('washcare', 'Care & safety', (
              <ul className="pdp-bullets">
                {product.washCare.map((w) => <li key={w}>{w}</li>)}
              </ul>
            ))}

            {accordion('delivery', 'Delivery & returns', (
              <>
                {isPreorder ? (
                  <p>
                    <strong>Pre-order only · Limited stock:</strong> <strong>{shipWindow}</strong> via Delhivery (₹{LEGAL.standardShippingFee} delivery per order)—get {LEGAL.bundleDiscountPct}% off + free delivery when you reserve {LEGAL.bundleDiscountMinQty}+. <Link href="/pages/shipping-policy">Shipping policy</Link>
                  </p>
                ) : (
                  <p>
                    <strong>Leaves my desk in 1–2 business days</strong> via Delhivery and reaches you in 3–7 business days anywhere in India. Standard delivery is ₹{LEGAL.standardShippingFee} per order—get {LEGAL.bundleDiscountPct}% off + free delivery when you take {LEGAL.bundleDiscountMinQty}+. <Link href="/pages/shipping-policy">Shipping policy</Link>
                  </p>
                )}
                <p>
                  <strong>Arrived damaged or wrong piece?</strong> Send me photos of the unused lighter within {LEGAL.returnWindowDays} days and I&apos;ll send a fresh replacement or refund you. Just remember—once filled or lit, I can&apos;t take it back for safety reasons. <Link href="/pages/return-exchange-policy">Return policy</Link>
                </p>
              </>
            ))}

            {accordion('reviews', allReviews.length > 0 ? `What folks say (${allReviews.length})` : 'Leave a word', (
              <ProductReviews product={product} reviews={allReviews} onSubmit={addReview} />
            ), 'product-reviews')}
          </div>
        </div>
      </div>

      {/* Complete the series */}
      {relatedProducts.length > 0 && (
        <section className="pdp-related">
          <h2 className="pdp-related-title">
            <span>Complete Drop 01 — Collect all 06</span>
            <img
              src="/images/memes/ek-nazar.jpg"
              alt=""
              aria-hidden="true"
              className="pdp-related-meme"
            />
          </h2>
          <div className="pdp-related-grid">
            {relatedProducts.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}

      {/* 5. Sticky Add to Cart Bar on Scroll */}
      <div className={`product-sticky-cart-bar ${isStickyVisible ? 'is-visible' : ''}`}>
        <div className="sticky-cart-info-left">
          <div className="sticky-cart-thumb">
            <img src={product.images[0]} alt={product.title} />
          </div>
          <div className="sticky-cart-meta">
            <span className="sticky-cart-title">{product.title}</span>
            <span className="sticky-cart-sub">{isFreeSize ? product.sizes[0] : selectedSize ? selectedSize : 'Select an option'}</span>
          </div>
        </div>

        <div className="sticky-cart-actions">
          <div className="sticky-cart-price">
            {formatPrice(product.price)}
          </div>
          <button
            onClick={handleAddToCart}
            className="btn-add-to-cart"
            disabled={isSoldOut}
            style={{ width: '180px', height: '44px', ...(isSoldOut && { opacity: 0.45, cursor: 'not-allowed' }) }}
          >
            {!isSoldOut && selectedSize && <FlameIcon count={2} size={16} />}
            {isSoldOut ? 'Sold out' : selectedSize ? (isPreorder ? 'Reserve spot' : 'Add to cart') : 'Select an option'}
          </button>
        </div>
      </div>


      {/* 7. Lightbox Zoom Fullscreen Modal */}
      {isLightboxOpen && (
        <div className="lightbox-modal-wrap" onClick={() => setIsLightboxOpen(false)}>
          <button 
            className="lightbox-close-btn"
            onClick={() => setIsLightboxOpen(false)}
            aria-label="Close image zoom"
          >
            <X size={32} />
          </button>

          <div 
            className="lightbox-image-box"
            onClick={(e) => e.stopPropagation()}
          >
            <img 
              src={product.images[lightboxIndex]} 
              alt={product.title} 
            />

            {product.images.length > 1 && (
              <>
                <button
                  onClick={() => setLightboxIndex((prev) => (prev - 1 + product.images.length) % product.images.length)}
                  className="gallery-nav-arrow gallery-nav-prev"
                  style={{ left: '-60px' }}
                  aria-label="Previous image"
                >
                  <ChevronLeft size={24} />
                </button>
                <button
                  onClick={() => setLightboxIndex((prev) => (prev + 1) % product.images.length)}
                  className="gallery-nav-arrow gallery-nav-next"
                  style={{ right: '-60px' }}
                  aria-label="Next image"
                >
                  <ChevronRight size={24} />
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
