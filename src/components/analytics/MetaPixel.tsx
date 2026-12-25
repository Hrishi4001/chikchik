'use client';

import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';
import { CONSENT_EVENT, getConsent, type Consent } from '@/lib/consent';
import { ensureFbqStub } from '@/lib/metaPixel';

function initMetaPixel(pixelId: string) {
  if (typeof window === 'undefined' || !pixelId) return;
  const fbq = ensureFbqStub();
  if (!fbq) return;

  if (!document.querySelector('script[src*="connect.facebook.net/en_US/fbevents.js"]')) {
    const script = document.createElement('script');
    script.async = true;
    script.src = 'https://connect.facebook.net/en_US/fbevents.js';
    document.head.appendChild(script);
  }
  fbq('consent', 'grant');
  fbq('init', pixelId);
}

/** Loads Meta Pixel and tracks PageView only after the visitor grants marketing consent (excluding /admin). */
export default function MetaPixel({ pixelId }: { pixelId: string }) {
  const pathname = usePathname();
  const initializedRef = useRef(false);
  const lastTrackedPath = useRef<string | null>(null);

  useEffect(() => {
    const syncConsent = (consent: Consent | null) => {
      if (!consent?.marketing) {
        if (initializedRef.current) window.fbq?.('consent', 'revoke');
        return;
      }
      if (!initializedRef.current) {
        initMetaPixel(pixelId);
        initializedRef.current = true;
        if (!pathname.startsWith('/admin')) {
          lastTrackedPath.current = pathname;
          window.fbq?.('track', 'PageView');
        }
      } else {
        window.fbq?.('consent', 'grant');
      }
    };

    syncConsent(getConsent());
    const onConsent = (event: Event) => {
      syncConsent((event as CustomEvent<Consent>).detail ?? null);
    };
    window.addEventListener(CONSENT_EVENT, onConsent);
    return () => window.removeEventListener(CONSENT_EVENT, onConsent);
  }, [pixelId, pathname]);

  useEffect(() => {
    if (!initializedRef.current || !getConsent()?.marketing) return;
    if (lastTrackedPath.current === pathname) return;
    lastTrackedPath.current = pathname;
    if (pathname.startsWith('/admin')) return;
    window.fbq?.('track', 'PageView');
  }, [pathname]);

  return null;
}
