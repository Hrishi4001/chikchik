'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { X } from 'lucide-react';
import { getConsent, openCookiePreferences, saveConsent } from '@/lib/consent';
import { trackBehavior } from '@/lib/behavior';
import styles from './PhoneLeadPopup.module.css';

const STORAGE_KEY = 'chikchik_phone_popup_v1';
const DISMISS_COOLDOWN_MS = 7 * 24 * 60 * 60 * 1000; // 7 days
const SCROLL_TRIGGER_PX = 120;

export const OPEN_PHONE_POPUP_EVENT = 'chikchik:open-phone-popup';

type SavedState =
  | { status: 'accepted' }
  | { status: 'submitted' }
  | { status: 'dismissed'; until: number };

function readSavedState(): SavedState | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as SavedState;
  } catch {
    return null;
  }
}

function writeSavedState(state: SavedState) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage errors (private browsing, quota)
  }
}

export default function PhoneLeadPopup() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [phone, setPhone] = useState('');
  const [consent, setConsent] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isSuppressedRoute =
    pathname.startsWith('/admin') ||
    pathname.startsWith('/checkout') ||
    pathname.startsWith('/order-success');

  const handleDismiss = useCallback(() => {
    setOpen(false);
    if (!submitted) {
      writeSavedState({ status: 'dismissed', until: Date.now() + DISMISS_COOLDOWN_MS });
    }
  }, [submitted]);

  const handleBiscuitChoice = useCallback((choice: { analytics: boolean; marketing: boolean }) => {
    saveConsent(choice);
    writeSavedState({ status: 'accepted' });
    setOpen(false);
  }, []);

  useEffect(() => {
    const onManualOpen = () => {
      setError(null);
      setOpen(true);
    };
    window.addEventListener(OPEN_PHONE_POPUP_EVENT, onManualOpen);
    return () => window.removeEventListener(OPEN_PHONE_POPUP_EVENT, onManualOpen);
  }, []);

  useEffect(() => {
    if (isSuppressedRoute) return;

    const params = new URLSearchParams(window.location.search);
    if (params.get('phone-popup') === '1') {
      const immediate = window.setTimeout(() => setOpen(true), 0);
      return () => window.clearTimeout(immediate);
    }

    // Once accepted or submitted, never ask again
    if (getConsent()) return;
    const saved = readSavedState();
    if (saved?.status === 'accepted' || saved?.status === 'submitted') return;
    if (saved?.status === 'dismissed' && saved.until > Date.now()) return;

    let triggered = false;
    const onScroll = () => {
      if (triggered) return;
      if (window.scrollY >= SCROLL_TRIGGER_PX) {
        triggered = true;
        setOpen(true);
        window.removeEventListener('scroll', onScroll);
      }
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [isSuppressedRoute]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') handleDismiss();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, handleDismiss]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    setSubmitting(true);
    try {
      const res = await fetch('/api/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phone: phone.trim(),
          consent,
          whatsapp: consent,
          source: 'meme-popup',
        }),
      });
      const data = (await res.json().catch(() => null)) as { ok?: boolean; error?: string } | null;
      if (!res.ok) {
        setError(data?.error || 'Enter a valid 10-digit mobile number.');
        return;
      }

      if (!getConsent()) {
        saveConsent({ analytics: true, marketing: true });
      }
      setSubmitted(true);
      trackBehavior('phone_lead', { label: 'meme-popup', meta: { marketingOptIn: consent } });
      writeSavedState({ status: 'accepted' });
    } catch {
      setError('Network hiccup—try once more?');
    } finally {
      setSubmitting(false);
    }
  };

  if (!open) return null;

  return (
    <div
      className={styles.overlay}
      onClick={(e) => {
        if (e.target === e.currentTarget) handleDismiss();
      }}
    >
      <div
        className={styles.modal}
        role="dialog"
        aria-modal="true"
        aria-labelledby="phone-lead-popup-title"
      >
        <button
          type="button"
          className={styles.close}
          aria-label="Close popup"
          onClick={handleDismiss}
        >
          <X size={18} strokeWidth={2.5} />
        </button>

        {submitted ? (
          <>
            <span className={styles.badge}>VIP LIST LOCKED IN</span>
            <div className={styles.memeFrame}>
              <img
                src="/images/memes/order-complete.jpg"
                alt="Cheers meme"
                className={styles.memeImg}
              />
            </div>
            <h2 id="phone-lead-popup-title" className={styles.heading}>
              Arey wah, respect!
            </h2>
            <p className={styles.subcopy}>
              {consent
                ? 'Number save ho gaya (aur biscuits bhi set hain). Agla limited-batch drop aate hi sabse pehle tumhe WhatsApp pe ping karenge.'
                : 'Number save ho gaya—and promise, we won\u2019t bug you with WhatsApp or SMS pings.'}
            </p>
            <button
              type="button"
              className={styles.submitBtn}
              onClick={() => setOpen(false)}
            >
              Back to the stall
            </button>
          </>
        ) : (
          <>
            <span className={styles.badge}>SECRET DROP LIST</span>
            <div className={styles.memeFrame}>
              <img
                src="/images/memes/number-de-do-monkey.jpg"
                alt="New phone who dis monkey meme"
                className={styles.memeImg}
              />
            </div>
            <h2 id="phone-lead-popup-title" className={styles.heading}>
              Number de do yaar...
            </h2>
            <p className={styles.subcopy}>
              Zero spam—only fresh drops &amp; secret offers on WhatsApp.
            </p>

            <form className={styles.form} onSubmit={handleSubmit} noValidate>
              <div className={styles.phoneRow}>
                <span className={styles.prefix} aria-hidden="true">+91</span>
                <input
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel-national"
                  placeholder="98765 43210"
                  aria-label="Mobile number"
                  className={styles.input}
                  value={phone}
                  onChange={(e) => {
                    setPhone(e.target.value);
                    if (error) setError(null);
                  }}
                  required
                />
              </div>

              <label className={styles.consentLabel}>
                <input
                  type="checkbox"
                  checked={consent}
                  onChange={(e) => {
                    setConsent(e.target.checked);
                    if (error) setError(null);
                  }}
                />
                <span>
                  Send me drops on WhatsApp/SMS.{' '}
                  <Link href="/pages/privacy-policy" onClick={handleDismiss}>
                    Privacy Policy
                  </Link>
                </span>
              </label>

              {error && (
                <p className={styles.error} role="alert">
                  {error}
                </p>
              )}

              <button type="submit" className={styles.submitBtn} disabled={submitting}>
                {submitting ? 'Saving...' : 'Le lo mera number'}
              </button>
            </form>

            <div className={styles.biscuitSection} role="region" aria-label="Biscuit preferences">
              <p className={styles.biscuitText}>
                Biscuits (cookies)?{' '}
                <Link href="/pages/cookie-policy" onClick={handleDismiss}>
                  Policy
                </Link>{' '}
                ·{' '}
                <button
                  type="button"
                  className={styles.biscuitLinkBtn}
                  onClick={() => {
                    setOpen(false);
                    openCookiePreferences();
                  }}
                >
                  Manage
                </button>
              </p>
              <div className={styles.biscuitActions}>
                <button
                  type="button"
                  className={styles.biscuitBtn}
                  onClick={() => handleBiscuitChoice({ analytics: false, marketing: false })}
                >
                  Essential
                </button>
                <button
                  type="button"
                  className={styles.biscuitBtnPrimary}
                  onClick={() => handleBiscuitChoice({ analytics: true, marketing: true })}
                >
                  Accept
                </button>
              </div>
            </div>

            <p className={styles.memeNote}>
              Note: All memes on this site are for entertainment only—please don&apos;t take them seriously. But buy the products seriously.
            </p>
          </>
        )}
      </div>
    </div>
  );
}
