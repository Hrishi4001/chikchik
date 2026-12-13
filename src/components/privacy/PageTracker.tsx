'use client';

import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';
import { getSessionId, sendTrackPayload, trackBehavior } from '@/lib/behavior';

function currentScrollPct(): number {
  if (typeof window === 'undefined') return 0;
  const doc = document.documentElement;
  const scrollHeight = Math.max(doc.scrollHeight, document.body?.scrollHeight || 0);
  const viewHeight = window.innerHeight || doc.clientHeight || 0;
  if (scrollHeight <= viewHeight) return 100;
  const scrolled = window.scrollY + viewHeight;
  return Math.min(100, Math.max(0, Math.round((scrolled / scrollHeight) * 100)));
}

/**
 * Tracks page views (with session id & UTM params) and page engagement
 * (time on page + max scroll depth) sent via beacon on route change or page exit.
 */
export default function PageTracker() {
  const pathname = usePathname();
  const last = useRef<string | null>(null);
  const enteredAt = useRef<number>(0);
  const maxScroll = useRef<number>(0);
  const activePath = useRef<string | null>(null);
  const flushedForPath = useRef<boolean>(false);

  useEffect(() => {
    const flushLeave = (preferBeacon: boolean) => {
      const path = activePath.current;
      if (!path || flushedForPath.current || !enteredAt.current) return;
      const durationSec = Math.round((Date.now() - enteredAt.current) / 1000);
      // Ignore instantaneous bounces under 1s unless user scrolled
      if (durationSec < 1 && maxScroll.current === 0) return;
      flushedForPath.current = true;
      trackBehavior('page_leave', {
        path,
        value: Math.min(durationSec, 3600),
        meta: {
          durationSec: Math.min(durationSec, 3600),
          scrollDepth: maxScroll.current,
        },
        preferBeacon,
      });
    };

    const onScroll = () => {
      const pct = currentScrollPct();
      if (pct > maxScroll.current) maxScroll.current = pct;
    };

    const onVisibility = () => {
      if (document.visibilityState === 'hidden') {
        flushLeave(true);
      } else if (document.visibilityState === 'visible' && activePath.current) {
        // Reset timer if user returns to the tab
        enteredAt.current = Date.now();
        flushedForPath.current = false;
      }
    };

    const onPageHide = () => flushLeave(true);

    window.addEventListener('scroll', onScroll, { passive: true });
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('pagehide', onPageHide);

    return () => {
      window.removeEventListener('scroll', onScroll);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('pagehide', onPageHide);
    };
  }, []);

  useEffect(() => {
    // Guards against the dev-mode double effect counting a view twice
    if (last.current === pathname) return;

    // Flush engagement for previous route before switching
    if (activePath.current && !flushedForPath.current && enteredAt.current) {
      const durationSec = Math.round((Date.now() - enteredAt.current) / 1000);
      if (durationSec >= 1 || maxScroll.current > 0) {
        flushedForPath.current = true;
        trackBehavior('page_leave', {
          path: activePath.current,
          value: Math.min(durationSec, 3600),
          meta: {
            durationSec: Math.min(durationSec, 3600),
            scrollDepth: maxScroll.current,
          },
        });
      }
    }

    const referrer = last.current === null ? document.referrer : '';
    last.current = pathname;
    activePath.current = pathname;
    enteredAt.current = Date.now();
    maxScroll.current = currentScrollPct();
    flushedForPath.current = false;

    const params = new URLSearchParams(window.location.search);
    sendTrackPayload({
      path: pathname,
      referrer,
      sid: getSessionId(),
      utmSource: params.get('utm_source') || undefined,
      utmMedium: params.get('utm_medium') || undefined,
      utmCampaign: params.get('utm_campaign') || undefined,
    });
  }, [pathname]);

  return null;
}
