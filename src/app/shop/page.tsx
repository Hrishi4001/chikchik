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
    images: [{ url: '/images/og.jpg', width: 1200, height: 630, alt: 'Chikchik designer lighters' }]
  }
};

export default function ShopPage() {
  return <ShopClient />;
}
