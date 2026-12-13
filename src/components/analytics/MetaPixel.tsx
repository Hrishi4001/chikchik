'use client';

import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';

declare global {
  interface Window {
    fbq?: (...args: unknown[]) => void;
  }
}

/** Sends Meta Pixel PageView on client-side route transitions (excluding /admin). */
export default function MetaPixel() {
  const pathname = usePathname();
  const lastTrackedPath = useRef<string | null>(null);

  useEffect(() => {
    // Initial page load is tracked by the inline pixel snippet in RootLayout.
    if (lastTrackedPath.current === null) {
      lastTrackedPath.current = pathname;
      return;
    }
    if (lastTrackedPath.current === pathname) return;
    lastTrackedPath.current = pathname;
    if (pathname.startsWith('/admin')) return;
    window.fbq?.('track', 'PageView');
  }, [pathname]);

  return null;
}
