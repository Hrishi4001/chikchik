'use client';

export type BehaviorEventType =
  | 'page_leave'
  | 'product_view'
  | 'quick_view'
  | 'add_to_cart'
  | 'remove_from_cart'
  | 'wishlist_add'
  | 'wishlist_remove'
  | 'search'
  | 'promo_apply'
  | 'begin_checkout'
  | 'purchase'
  | 'slot_spin'
  | 'custom_design_submit'
  | 'phone_lead';

const SID_KEY = 'chikchik_sid';

export function getSessionId(): string {
  if (typeof window === 'undefined') return '';
  try {
    let sid = window.sessionStorage.getItem(SID_KEY);
    if (!sid) {
      sid =
        typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
          ? crypto.randomUUID().replace(/-/g, '').slice(0, 16)
          : `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;
      window.sessionStorage.setItem(SID_KEY, sid);
    }
    return sid;
  } catch {
    return '';
  }
}

export function sendTrackPayload(payload: Record<string, unknown>, preferBeacon = false) {
  if (typeof window === 'undefined') return;
  const body = JSON.stringify(payload);
  if (preferBeacon && typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function') {
    try {
      const blob = new Blob([body], { type: 'application/json' });
      if (navigator.sendBeacon('/api/track', blob)) return;
    } catch {
      // fall back to keepalive fetch
    }
  }
  fetch('/api/track', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body,
    keepalive: true,
  }).catch(() => {});
}

export function trackBehavior(
  event: BehaviorEventType,
  opts?: {
    path?: string;
    label?: string;
    value?: number;
    meta?: Record<string, string | number | boolean>;
    preferBeacon?: boolean;
  }
) {
  if (typeof window === 'undefined') return;
  const path = opts?.path ?? window.location.pathname;
  if (!path || path.startsWith('/admin')) return;
  sendTrackPayload(
    {
      kind: 'event',
      event,
      sid: getSessionId(),
      path,
      label: opts?.label,
      value: opts?.value,
      meta: opts?.meta,
    },
    opts?.preferBeacon
  );
}
