'use client';

import { useEffect, useState } from 'react';
import type { PreorderCountsResponse } from '@/app/api/preorders/counts/route';

let cachedCounts: PreorderCountsResponse | null = null;
let cachedAt = 0;
let inflight: Promise<PreorderCountsResponse | null> | null = null;

const TTL_MS = 30_000;

function fetchPreorderCounts(): Promise<PreorderCountsResponse | null> {
  if (cachedCounts && Date.now() - cachedAt < TTL_MS) {
    return Promise.resolve(cachedCounts);
  }
  if (!inflight) {
    inflight = fetch('/api/preorders/counts')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: PreorderCountsResponse | null) => {
        if (data && typeof data === 'object') {
          cachedCounts = data;
          cachedAt = Date.now();
        }
        return data;
      })
      .catch(() => null)
      .finally(() => {
        inflight = null;
      });
  }
  return inflight;
}

export function usePreorderCounts() {
  const [counts, setCounts] = useState<PreorderCountsResponse | null>(cachedCounts);

  useEffect(() => {
    let alive = true;
    fetchPreorderCounts().then((data) => {
      if (alive && data) setCounts(data);
    });
    return () => {
      alive = false;
    };
  }, []);

  return counts;
}
