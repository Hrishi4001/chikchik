'use client';

import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';
import { CONSENT_EVENT, getConsent, type Consent } from '@/lib/consent';
import { trackGoogleAdsPageView, updateGoogleConsent } from '@/lib/googleAds';

/**
 * Syncs cookie consent preferences with Google Consent Mode v2 and sends
 * Google Ads page_view events on client-side route transitions (excluding /admin).
 */
export default function GoogleAdsTag() {
  const pathname = usePathname();
  const lastTrackedPath = useRef<string | null>(null);

  useEffect(() => {
    const existing = getConsent();
    if (existing) {
      updateGoogleConsent(existing);
    }
    const onConsent = (event: Event) => {
      const detail = (event as CustomEvent<Consent>).detail;
      if (detail) updateGoogleConsent(detail);
    };
    window.addEventListener(CONSENT_EVENT, onConsent);
    return () => window.removeEventListener(CONSENT_EVENT, onConsent);
  }, []);

  useEffect(() => {
    // Initial page load is already tracked by gtag('config', ...) in RootLayout.
    if (lastTrackedPath.current === null) {
      lastTrackedPath.current = pathname;
      return;
    }
    if (lastTrackedPath.current === pathname) return;
    lastTrackedPath.current = pathname;
    trackGoogleAdsPageView(pathname);
  }, [pathname]);

  return null;
}
