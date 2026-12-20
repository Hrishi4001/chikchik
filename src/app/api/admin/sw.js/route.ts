import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { SESSION_COOKIE, verifySessionToken } from '@/lib/auth';

export const runtime = 'nodejs';

const SW_SOURCE = `const CACHE_NAME = 'chikchik-admin-v1';
const STATIC_ASSETS = [
  '/admin-pwa/icon-192.png',
  '/admin-pwa/icon-512.png',
  '/admin-pwa/icon-512-maskable.png',
  '/admin-pwa/apple-touch-icon.png',
];

const OFFLINE_HTML = \`<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover" />
  <title>Chikchik Admin — Offline</title>
  <style>
    body{margin:0;min-height:100vh;display:grid;place-items:center;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Inter,sans-serif;background:#f1f1f1;color:#111;padding:24px;text-align:center}
    .card{background:#fff;border:1px solid #e2e2e2;border-radius:14px;padding:28px 24px;max-width:340px;box-shadow:0 2px 10px rgba(0,0,0,.04)}
    h1{font-size:18px;margin:0 0 8px}
    p{font-size:14px;color:#555;margin:0 0 18px;line-height:1.45}
    button{background:#111;color:#fff;border:0;border-radius:8px;padding:10px 18px;font-size:14px;font-weight:600;cursor:pointer}
  </style>
</head>
<body>
  <div class="card">
    <h1>You're offline</h1>
    <p>Chikchik Admin needs an internet connection to load live orders and pre-order counts.</p>
    <button onclick="location.reload()">Try again</button>
  </div>
</body>
</html>\`;

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(STATIC_ASSETS)).catch(() => undefined)
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k.startsWith('chikchik-admin-') && k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'CLEAR_ADMIN_CACHE') {
    event.waitUntil(
      caches.keys().then((keys) =>
        Promise.all(keys.filter((k) => k.startsWith('chikchik-admin-')).map((k) => caches.delete(k)))
      )
    );
  }
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Never cache API calls or sensitive dynamic admin data.
  if (url.pathname.startsWith('/api/')) return;

  // Cache-first for admin PWA icon assets.
  if (url.pathname.startsWith('/admin-pwa/')) {
    event.respondWith(
      caches.match(request).then(
        (cached) =>
          cached ||
          fetch(request).then((res) => {
            if (res.ok) {
              const copy = res.clone();
              caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
            }
            return res;
          })
      )
    );
    return;
  }

  // Network-first for /admin navigations with an offline fallback.
  if (request.mode === 'navigate' && url.pathname.startsWith('/admin')) {
    event.respondWith(
      fetch(request).catch(
        () =>
          new Response(OFFLINE_HTML, {
            status: 503,
            headers: { 'Content-Type': 'text/html; charset=utf-8' },
          })
      )
    );
  }
});
`;

export async function GET() {
  const session = await verifySessionToken((await cookies()).get(SESSION_COOKIE)?.value);
  if (!session) {
    return new NextResponse('Unauthorized', { status: 401 });
  }

  return new NextResponse(SW_SOURCE, {
    status: 200,
    headers: {
      'Content-Type': 'application/javascript; charset=utf-8',
      'Service-Worker-Allowed': '/admin',
      'Cache-Control': 'private, no-store',
    },
  });
}
