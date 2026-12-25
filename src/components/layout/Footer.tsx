'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { useStore } from '@/context/StoreContext';
import { INFO_PAGES, LEGAL, LEGAL_PAGES, SOCIAL_LINKS } from '@/lib/legal';
import { openCookiePreferences } from '@/lib/consent';
import styles from './footer.module.css';

function SocialIcon({ id }: { id: (typeof SOCIAL_LINKS)[number]['id'] }) {
  switch (id) {
    case 'instagram':
      return (
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="2.5" y="2.5" width="19" height="19" rx="5" />
          <circle cx="12" cy="12" r="4.2" />
          <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
        </svg>
      );
    case 'facebook':
      return (
        <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true">
          <path d="M13.5 21v-8.2h2.8l.4-3.2h-3.2V7.5c0-.9.3-1.6 1.6-1.6h1.7V3.1c-.3 0-1.3-.1-2.5-.1-2.5 0-4.1 1.5-4.1 4.2v2.4H7.5v3.2h2.7V21h3.3z" />
        </svg>
      );
    case 'x':
      return (
        <svg viewBox="0 0 24 24" width="17" height="17" fill="currentColor" aria-hidden="true">
          <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
        </svg>
      );
    case 'reddit':
      return (
        <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true">
          <path d="M12 22c5.523 0 10-4.477 10-10S17.523 2 12 2 2 6.477 2 12s4.477 10 10 10zm5.8-10.7a1.55 1.55 0 0 0-2.61-1.12 7.6 7.6 0 0 0-4.12-1.3l.7-3.3 2.3.49a1.1 1.1 0 1 0 .14-.67l-2.6-.55a.34.34 0 0 0-.4.26l-.78 3.68a7.6 7.6 0 0 0-4.2 1.3 1.55 1.55 0 1 0-1.7 2.53 3.1 3.1 0 0 0-.04.48c0 2.44 2.84 4.42 6.35 4.42s6.35-1.98 6.35-4.42c0-.16-.01-.32-.04-.48a1.55 1.55 0 0 0 .65-1.32zM9.4 13.1a1.05 1.05 0 1 1 0-2.1 1.05 1.05 0 0 1 0 2.1zm5.88 2.77a4.6 4.6 0 0 1-3.28 1.03 4.6 4.6 0 0 1-3.28-1.03.32.32 0 1 1 .45-.45 3.97 3.97 0 0 0 2.83.84 3.97 3.97 0 0 0 2.83-.84.32.32 0 1 1 .45.45zm-.68-2.77a1.05 1.05 0 1 1 0-2.1 1.05 1.05 0 0 1 0 2.1z" />
        </svg>
      );
    case 'youtube':
      return (
        <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true">
          <path d="M21.6 7.2a2.7 2.7 0 0 0-1.9-1.9C18 4.8 12 4.8 12 4.8s-6 0-7.7.5A2.7 2.7 0 0 0 2.4 7.2 28.4 28.4 0 0 0 2 12a28.4 28.4 0 0 0 .4 4.8 2.7 2.7 0 0 0 1.9 1.9c1.7.5 7.7.5 7.7.5s6 0 7.7-.5a2.7 2.7 0 0 0 1.9-1.9c.3-1.6.4-3.2.4-4.8s-.1-3.2-.4-4.8zM10 15.2V8.8L15.6 12 10 15.2z" />
        </svg>
      );
    case 'whatsapp':
      return (
        <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true">
          <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2 22l5.25-1.38a9.87 9.87 0 0 0 4.79 1.22h.01c5.46 0 9.91-4.45 9.91-9.91S17.5 2 12.04 2zm5.77 14.01c-.24.68-1.42 1.3-1.96 1.38-.5.07-1.14.1-1.84-.12-.43-.14-.98-.32-1.68-.62-2.96-1.28-4.89-4.27-5.04-4.47-.14-.2-1.2-1.6-1.2-3.05s.76-2.16 1.03-2.46c.27-.3.59-.37.79-.37h.57c.18 0 .43-.07.67.51.24.59.84 2.04.91 2.19.07.15.12.32.02.52-.1.2-.15.32-.3.5-.15.17-.31.38-.44.51-.15.15-.3.31-.13.61.17.3.76 1.25 1.63 2.03 1.12 1 2.06 1.31 2.36 1.46.3.15.47.12.64-.07.17-.2.74-.86.94-1.16.2-.3.39-.25.67-.15.27.1 1.73.81 2.02.96.3.15.49.22.57.35.07.12.07.72-.17 1.4z" />
        </svg>
      );
  }
}

export default function Footer() {
  const { showToast } = useStore();
  const [email, setEmail] = useState('');
  const [subscribing, setSubscribing] = useState(false);

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (subscribing) return;
    const trimmed = email.trim();
    if (!trimmed || !/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(trimmed)) {
      showToast('Drop a proper email address, friend', 'error');
      return;
    }
    setSubscribing(true);
    try {
      const res = await fetch('/api/newsletter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: trimmed }),
      });
      const data = (await res.json().catch(() => null)) as { ok?: boolean; error?: string } | null;
      if (!res.ok) {
        showToast(data?.error || 'Could not save your email. Please try again.', 'error');
        return;
      }
      showToast('You’re on my list—I’ll shout when fresh pieces land!', 'success');
      setEmail('');
    } catch {
      showToast('Network hiccup—try once more?', 'error');
    } finally {
      setSubscribing(false);
    }
  };

  return (
    <footer className={styles.footer}>
      <div className={`container ${styles.wrapper}`}>
        <div className={styles.top}>
          <div className={styles.blocks}>
            <div className={styles.block}>
              <p className={styles.heading}>Explore</p>
              <ul className={styles.menu}>
                {INFO_PAGES.map((p) => (
                  <li key={p.href}>
                    <Link href={p.href}>{p.label}</Link>
                  </li>
                ))}
              </ul>
            </div>

            <div className={styles.block}>
              <p className={styles.heading}>Policies</p>
              <ul className={styles.menu}>
                {LEGAL_PAGES.map((p) => (
                  <li key={p.href}>
                    <Link href={p.href}>{p.label}</Link>
                  </li>
                ))}
                <li>
                  <button type="button" onClick={openCookiePreferences}>
                    Cookie Preferences
                  </button>
                </li>
              </ul>
            </div>

            <div className={`${styles.block} ${styles.followBlock}`}>
              <p className={styles.heading}>Follow Us</p>
              <nav aria-label="Follow Chikchik on social media">
                <ul className={styles.socialMenu}>
                  {SOCIAL_LINKS.map((s) => (
                    <li key={s.id}>
                      <a
                        href={s.href}
                        target="_blank"
                        rel="noopener noreferrer me"
                        aria-label={`Follow Chikchik on ${s.label} (${s.handle})`}
                        className={styles.socialRowLink}
                      >
                        <span className={styles.socialIconBox}>
                          <SocialIcon id={s.id} />
                        </span>
                        <span>{s.label}</span>
                      </a>
                    </li>
                  ))}
                </ul>
              </nav>
            </div>
          </div>

          <div className={styles.subscribe}>
            <p className={styles.heading}>Stranger mat bano—Stay in Touch</p>
            <p className={styles.subscribeCopy}>
              Leave your email and I&rsquo;ll shout first whenever fresh lighters hit the table.
            </p>
            <form onSubmit={handleSubscribe} className={styles.form} noValidate>
              <label htmlFor="footer-email" className={styles.srOnly}>
                Email address
              </label>
              <input
                id="footer-email"
                type="email"
                autoComplete="email"
                placeholder="Your email address"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={styles.input}
              />
              <button type="submit" aria-label="Subscribe" className={styles.submit} disabled={subscribing}>
                <ArrowRight size={18} strokeWidth={1.75} />
              </button>
            </form>
          </div>
        </div>

        <div className={styles.bottom}>
          <span>© {new Date().getFullYear()} {LEGAL.brand}. All rights reserved.</span>
          <span>
            <a href={`mailto:${LEGAL.email}`}>{LEGAL.email}</a> · <a href={`tel:${LEGAL.whatsapp.replace(/\s+/g, '')}`}>{LEGAL.whatsapp}</a> · Mon–Sat, 10 AM–7 PM IST · {LEGAL.address}
          </span>
        </div>

        <p className={styles.disclaimer}>
          Secure payments powered by Razorpay (UPI, Visa, Mastercard, RuPay, NetBanking &amp; Wallets). All prices are inclusive of applicable taxes. Sold only to adults aged 18+.
        </p>
      </div>
    </footer>
  );
}
