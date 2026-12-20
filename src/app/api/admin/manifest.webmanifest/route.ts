import { NextResponse } from 'next/server';

export const runtime = 'nodejs';

export async function GET() {
  const manifest = {
    id: '/admin/login',
    name: 'Chikchik Admin',
    short_name: 'CC Admin',
    description: 'Chikchik store admin console login.',
    start_url: '/admin/login',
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
  };

  return new NextResponse(JSON.stringify(manifest), {
    status: 200,
    headers: {
      'Content-Type': 'application/manifest+json; charset=utf-8',
      'Cache-Control': 'no-cache',
    },
  });
}
