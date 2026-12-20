import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { SESSION_COOKIE, verifySessionToken } from '@/lib/auth';

export const runtime = 'nodejs';

export async function GET() {
  const session = await verifySessionToken((await cookies()).get(SESSION_COOKIE)?.value);
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const manifest = {
    id: '/admin',
    name: 'Chikchik Admin',
    short_name: 'CC Admin',
    description: 'Chikchik store admin console — orders, pre-orders, inventory, and analytics.',
    start_url: '/admin',
    scope: '/admin',
    display: 'standalone',
    orientation: 'portrait',
    background_color: '#f1f1f1',
    theme_color: '#111111',
    categories: ['business', 'productivity'],
    icons: [
      {
        src: '/admin-pwa/icon-192.png',
        sizes: '192x192',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/admin-pwa/icon-512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/admin-pwa/icon-512-maskable.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
    ],
    shortcuts: [
      {
        name: 'Orders',
        short_name: 'Orders',
        url: '/admin/orders',
        icons: [{ src: '/admin-pwa/icon-192.png', sizes: '192x192', type: 'image/png' }],
      },
      {
        name: 'Pre-orders',
        short_name: 'Pre-orders',
        url: '/admin/preorders',
        icons: [{ src: '/admin-pwa/icon-192.png', sizes: '192x192', type: 'image/png' }],
      },
      {
        name: 'Visitors',
        short_name: 'Visitors',
        url: '/admin/visitors',
        icons: [{ src: '/admin-pwa/icon-192.png', sizes: '192x192', type: 'image/png' }],
      },
    ],
  };

  return new NextResponse(JSON.stringify(manifest), {
    status: 200,
    headers: {
      'Content-Type': 'application/manifest+json; charset=utf-8',
      'Cache-Control': 'private, no-store',
    },
  });
}
