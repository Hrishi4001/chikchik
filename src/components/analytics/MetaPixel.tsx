'use client';

import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';
import { CONSENT_EVENT, getConsent, type Consent } from '@/lib/consent';

declare global {
  interface Window {
    fbq?: ((...args: unknown[]) => void) & {
      callMethod?: (...args: unknown[]) => void;
      queue?: unknown[][];
      loaded?: boolean;
      version?: string;
      push?: (...args: unknown[]) => void;
    };
    _fbq?: unknown;
  }
}

function initMetaPixel(pixelId: string) {
  if (typeof window === 'undefined' || !pixelId) return;
  if (!window.fbq) {
    const fbq = function (...args: unknown[]) {
      if (fbq.callMethod) fbq.callMethod(...args);
      else fbq.queue?.push(args);
    } as NonNullable<Window['fbq']>;
    fbq.queue = [];
    fbq.loaded = true;
    fbq.version = '2.0';
    fbq.push = fbq;
    window.fbq = fbq;
    window._fbq = fbq;

    const script = document.createElement('script');
    script.async = true;
    script.src = 'https://connect.facebook.net/en_US/fbevents.js';
    document.head.appendChild(script);
  }
  window.fbq('consent', 'grant');
  window.fbq('init', pixelId);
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
