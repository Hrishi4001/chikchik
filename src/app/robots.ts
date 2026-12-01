import { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      // Private, transactional and per-visitor pages stay out of search
      disallow: ['/admin', '/api/', '/checkout', '/order-success', '/wishlist'],
    },
    sitemap: 'https://chikchik.club/sitemap.xml',
    host: 'https://chikchik.club',
  };
}
