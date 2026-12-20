import type { Metadata, Viewport } from 'next';
import AdminShell from './AdminShell';

export const viewport: Viewport = {
  themeColor: '#111111',
};

export const metadata: Metadata = {
  title: 'Chikchik Admin',
  applicationName: 'Chikchik Admin',
  manifest: '/api/admin/manifest.webmanifest',
  robots: { index: false, follow: false },
  appleWebApp: {
    capable: true,
    title: 'Chikchik Admin',
    statusBarStyle: 'black-translucent',
  },
  icons: {
    icon: [
      { url: '/admin-pwa/icon-192.png', sizes: '192x192', type: 'image/png' },
      { url: '/admin-pwa/icon-512.png', sizes: '512x512', type: 'image/png' },
    ],
    apple: [{ url: '/admin-pwa/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }],
  },
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <AdminShell>{children}</AdminShell>;
}
