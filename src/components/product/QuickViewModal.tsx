'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import FlameIcon from '@/components/ui/FlameIcon';
import { X, Truck, Scissors, ArrowRight, Droplet } from 'lucide-react';
import { useStore } from '@/context/StoreContext';
import { SizeOption, StitchingOption } from '@/lib/types';
import { trackBehavior } from '@/lib/behavior';

export default function QuickViewModal() {
  const { quickViewProduct, setQuickViewProduct, addToCart, formatPrice, checkPincode } = useStore();

  const [selectedImage, setSelectedImage] = useState(0);
  const [selectedSize, setSelectedSize] = useState<SizeOption>('');
  const [selectedStitching, setSelectedStitching] = useState<StitchingOption | undefined>(undefined);
  const [pincodeInput, setPincodeInput] = useState('');
  const [pincodeResult, setPincodeResult] = useState<{ checked: boolean; serviceable: boolean; city?: string; days?: number } | null>(null);

  useEffect(() => {
    if (!quickViewProduct) return;
    trackBehavior('quick_view', {
      label: quickViewProduct.title,
      value: quickViewProduct.price,
      meta: { productId: quickViewProduct.id },
    });
  }, [quickViewProduct]);

  if (!quickViewProduct) return null;

  const currentSize = quickViewProduct.sizes.includes(selectedSize)
    ? selectedSize
    : quickViewProduct.sizes[0] || '';

  const handlePincodeCheck = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pincodeInput.trim()) return;
    const res = checkPincode(pincodeInput);
    setPincodeResult({ checked: true, ...res });
  };

  const handleAddToCart = () => {
    addToCart(quickViewProduct, currentSize, selectedStitching, 1);
    setQuickViewProduct(null);
  };

  return (
    <div className="modal-backdrop" onClick={() => setQuickViewProduct(null)}>
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '100%',
          maxWidth: '920px',
          backgroundColor: 'var(--paper)',
          borderRadius: 'var(--radius-lg)',
          boxShadow: 'var(--shadow-modal)',
          maxHeight: '90vh',
          overflowY: 'auto',
          margin: '1.5rem',
          position: 'relative',
          animation: 'slideInUp 0.25s var(--ease-luxury) forwards'
        }}
      >
        <button
          onClick={() => setQuickViewProduct(null)}
          aria-label="Close modal"
          className="header-icon-btn"
          style={{
            position: 'absolute',
            top: '0.85rem',
            right: '0.85rem',
            zIndex: 20,
            backgroundColor: 'rgba(255, 255, 255, 0.92)',
            color: 'var(--text-primary)'
          }}
        >
          <X size={20} />
        </button>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))' }}>
          {/* Gallery Side */}
          <div style={{ padding: '1.5rem', backgroundColor: 'var(--bg-canvas)' }}>
            <div
              style={{
                width: '100%',
                aspectRatio: '3/4',
                borderRadius: '6px',
                overflow: 'hidden',
                backgroundColor: 'var(--bg-subtle)',
                marginBottom: '1rem'
              }}
            >
              <img
                src={quickViewProduct.images[selectedImage] || quickViewProduct.images[0]}
                alt={quickViewProduct.title}
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              />
            </div>

            {/* Thumbnail selector */}
            {quickViewProduct.images.length > 1 && (
              <div style={{ display: 'flex', gap: '0.6rem' }}>
                {quickViewProduct.images.map((img, idx) => (
                  <button
                    key={idx}
                    onClick={() => setSelectedImage(idx)}
                    style={{
                      width: '60px',
                      height: '75px',
                      borderRadius: '4px',
                      overflow: 'hidden',
                      border: selectedImage === idx ? '2px solid #111111' : '1px solid var(--border-medium)',
                      padding: 0
                    }}
                  >
                    <img src={img} alt="thumbnail" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Details & Action Side */}
          <div style={{ padding: '2rem 1.75rem', display: 'flex', flexDirection: 'column' }}>
            <span style={{ fontSize: '0.75rem', letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--color-orange)', fontWeight: 700 }}>
              {quickViewProduct.sizes.join(' / ')}
            </span>

            <h3 style={{ fontFamily: 'var(--font-heading-family)', fontSize: '1.75rem', fontWeight: 800, color: 'var(--text-primary)', marginTop: '0.25rem', lineHeight: 1.15 }}>
              {quickViewProduct.title}
            </h3>

            <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', marginTop: '0.4rem', lineHeight: 1.5 }}>
              {quickViewProduct.subtitle}
            </p>

            <p className="pdp-included-note" style={{ marginTop: '0.65rem' }}>
              <Droplet size={14} strokeWidth={2} aria-hidden="true" />
              <span><strong>Included in the package:</strong> 5 ml liquid bottle</span>
            </p>

            {/* Price */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginTop: '1rem', paddingBottom: '1rem', borderBottom: '1px solid var(--border-subtle)' }}>
              <span style={{ fontFamily: 'var(--font-heading-family)', fontSize: '1.4rem', fontWeight: 700, color: 'var(--text-primary)', fontVariantNumeric: 'tabular-nums' }}>
                {formatPrice(quickViewProduct.price + (selectedStitching?.price || 0))}
              </span>
              {quickViewProduct.compareAtPrice && (
                <span style={{ fontSize: '0.95rem', color: 'var(--text-muted)', textDecoration: 'line-through' }}>
                  {formatPrice(quickViewProduct.compareAtPrice)}
                </span>
              )}
              <span
                style={{
                  fontSize: '0.72rem',
                  fontWeight: 700,
                  padding: '0.2rem 0.55rem',
                  borderRadius: 'var(--radius-full)',
                  backgroundColor: 'var(--color-sulphur)',
                  color: 'var(--ink)'
                }}
              >
                Gift-Boxed
              </span>
            </div>

            {/* Size Selector */}
            <div style={{ marginTop: '1.25rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                <span style={{ fontSize: '0.78rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  Option
                </span>
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                {quickViewProduct.sizes.map((size) => (
                  <button
                    key={size}
                    onClick={() => setSelectedSize(size)}
                    style={{
                      padding: '0.55rem 1rem',
                      border: currentSize === size ? '1.5px solid var(--text-primary)' : '1px solid var(--border-medium)',
                      backgroundColor: currentSize === size ? 'var(--text-primary)' : '#FFFFFF',
                      color: currentSize === size ? '#FFFFFF' : 'var(--text-primary)',
                      borderRadius: '4px',
                      fontSize: '0.82rem',
                      fontWeight: currentSize === size ? 600 : 400,
                      transition: 'all 0.2s ease'
                    }}
                  >
                    {size}
                  </button>
                ))}
              </div>
            </div>

            {/* Optional add-ons (unused for lighters; kept for products that define them) */}
            {quickViewProduct.stitchingOptions && quickViewProduct.stitchingOptions.length > 0 && (
              <div style={{ marginTop: '1.25rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', marginBottom: '0.5rem' }}>
                  <Scissors size={14} color="#111111" />
                  <span style={{ fontSize: '0.78rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                    Add-on
                  </span>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                  {quickViewProduct.stitchingOptions.map((opt) => (
                    <button
                      key={opt.id}
                      onClick={() => setSelectedStitching(opt.id === selectedStitching?.id ? undefined : opt)}
                      style={{
                        textAlign: 'left',
                        padding: '0.65rem 0.85rem',
                        borderRadius: '4px',
                        border: selectedStitching?.id === opt.id ? '1.5px solid #111111' : '1px solid var(--border-subtle)',
                        backgroundColor: selectedStitching?.id === opt.id ? '#FDF9F8' : 'var(--bg-canvas)',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center'
                      }}
                    >
                      <div>
                        <p style={{ fontSize: '0.8rem', fontWeight: 600 }}>{opt.name}</p>
                        <p style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>{opt.description}</p>
                      </div>
                      <span style={{ fontSize: '0.78rem', fontWeight: 600, color: '#111111' }}>
                        {opt.price === 0 ? 'Included' : `+ ${formatPrice(opt.price)}`}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Delivery Pincode Checker */}
            <div style={{ marginTop: '1.25rem', padding: '0.9rem', backgroundColor: 'var(--bg-canvas)', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-md)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', marginBottom: '0.5rem' }}>
                <Truck size={14} color="var(--accent-emerald)" />
                <span style={{ fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                  Delivery Serviceability
                </span>
              </div>
              <form onSubmit={handlePincodeCheck} style={{ display: 'flex', gap: '0.5rem' }}>
                <input
                  type="text"
                  placeholder="Enter 6-digit Pincode (e.g. 110001)"
                  maxLength={6}
                  value={pincodeInput}
                  onChange={(e) => setPincodeInput(e.target.value)}
                  className="ui-input"
                  style={{ flex: 1, minHeight: '38px', padding: '0.45rem 0.7rem', fontSize: '0.82rem' }}
                />
                <button type="submit" className="btn-secondary" style={{ minHeight: '38px', padding: '0.45rem 0.9rem', fontSize: '0.78rem' }}>
                  Check
                </button>
              </form>

              {pincodeResult?.checked && (
                <div style={{ marginTop: '0.4rem', fontSize: '0.72rem' }}>
                  {pincodeResult.serviceable ? (
                    <p style={{ color: 'var(--accent-emerald)', fontWeight: 500 }}>
                      ✓ Yes, I ship to {pincodeResult.city || 'your area'}—reaches you in about {pincodeResult.days || 3} working days.
                    </p>
                  ) : (
                    <p style={{ color: 'red' }}>
                      Ah, can&apos;t ship express to that pincode right now.
                    </p>
                  )}
                </div>
              )}
            </div>

            {/* Add to Bag CTA */}
            <div style={{ display: 'flex', gap: '0.75rem', marginTop: '1.5rem' }}>
              <button
                onClick={handleAddToCart}
                className="btn-primary"
                style={{ flex: 1, padding: '0.9rem', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}
              >
                <FlameIcon count={2} size={18} />
                Put in My Bag
              </button>
              <Link
                href={`/product/${quickViewProduct.slug}`}
                onClick={() => setQuickViewProduct(null)}
                className="btn-secondary"
                style={{ padding: '0.9rem 1.25rem' }}
                title="View full product page with zoom and craftsmanship story"
              >
                <span>See Closer</span>
                <ArrowRight size={14} />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
