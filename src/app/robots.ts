import { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      // Private admin/API/post-order routes stay out of crawl; /checkout uses meta noindex so Google Storebot can still verify checkout
      disallow: ['/admin', '/api/', '/order-success', '/wishlist'],
    },
    sitemap: 'https://chikchik.club/sitemap.xml',
    host: 'https://chikchik.club',
  };
}
