import type { Metadata } from 'next';
import { ALL_COLLECTION } from '@/lib/collections';
import ShopClient from './ShopClient';

export const metadata: Metadata = {
  title: `${ALL_COLLECTION.seoTitle} | Chikchik`,
  description: ALL_COLLECTION.description,
  alternates: { canonical: '/shop' },
  openGraph: {
    title: `${ALL_COLLECTION.seoTitle} | Chikchik`,
    description: ALL_COLLECTION.description,
    url: '/shop',
    images: [{ url: '/images/og-banner.jpg', width: 1200, height: 630, alt: 'Chikchik designer lighters' }]
  },
  twitter: {
    card: 'summary_large_image',
    title: `${ALL_COLLECTION.seoTitle} | Chikchik`,
    description: ALL_COLLECTION.description,
    images: ['/images/og-banner.jpg']
  }
};

export default function ShopPage() {
  return <ShopClient />;
}
