import { MetadataRoute } from 'next';
import { listProducts } from '@/lib/products.server';
import { INFO_PAGES, LEGAL_PAGES } from '@/lib/legal';

const baseUrl = 'https://chikchik.club';
const absolute = (src: string) => (src.startsWith('http') ? src : `${baseUrl}${src}`);

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const products = await listProducts();

  // Product pages carry their sunburst OG banner + product photos for image search
  const productUrls = products.map((prod) => ({
    url: `${baseUrl}/product/${prod.slug}`,
    lastModified: now,
    changeFrequency: 'weekly' as const,
    priority: 0.9,
    images: [absolute(`/images/og/${prod.slug}.jpg`), ...prod.images.map(absolute)],
  }));

  return [
    {
      url: baseUrl,
      lastModified: now,
      changeFrequency: 'daily',
      priority: 1.0,
      images: [absolute('/images/og-banner.jpg')],
    },
    {
      url: `${baseUrl}/shop`,
      lastModified: now,
      changeFrequency: 'daily',
      priority: 0.9,
      images: [absolute('/images/og-banner.jpg')],
    },
    {
      url: `${baseUrl}/jackpot`,
      lastModified: now,
      changeFrequency: 'weekly',
      priority: 0.8,
      images: [absolute('/images/og/jackpot.jpg')],
    },
    ...productUrls,
    ...[...INFO_PAGES, ...LEGAL_PAGES].map((p) => ({
      url: `${baseUrl}${p.href}`,
      lastModified: now,
      changeFrequency: 'yearly' as const,
      priority: p.href === '/pages/faq' || p.href === '/pages/about-us' ? 0.5 : 0.3,
    })),
  ];
}
