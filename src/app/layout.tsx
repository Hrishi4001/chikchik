import type { Metadata, Viewport } from 'next';
import Script from 'next/script';
import './globals.css';
import { StoreProvider } from '@/context/StoreContext';
import ToastContainer from '@/components/ui/ToastContainer';
import CrackerBurst from '@/components/ui/CrackerBurst';
import SiteChrome from '@/components/layout/SiteChrome';
import GoogleAdsTag from '@/components/analytics/GoogleAdsTag';
import MetaPixel from '@/components/analytics/MetaPixel';
import { LEGAL, SOCIAL_SAME_AS, TWITTER_HANDLE } from '@/lib/legal';

const GOOGLE_ADS_ID = process.env.NEXT_PUBLIC_GOOGLE_ADS_ID?.trim() || 'AW-18631348420';
const META_PIXEL_ID = process.env.NEXT_PUBLIC_META_PIXEL_ID?.trim() || '2189847198280965';

const GOOGLE_FONTS_URL =
  'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Khand:wght@400;500;600;700&family=Plus+Jakarta+Sans:ital,wght@0,400;0,500;0,600;0,700;1,400;1,500;1,600;1,700&display=swap';

const SITE_URL = 'https://chikchik.club';
const SITE_TITLE = 'Chikchik | Designer Lighters India – Retro Matchbox Art Flip-Top Flint Lighters';
const SITE_DESCRIPTION = 'Aao dekho—solid metal windproof flip-top flint lighters in vintage Indian matchbox art. Desi 90s vibe, bilkul boring nahi—gift-boxed & shipped across India.';

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: SITE_TITLE,
  description: SITE_DESCRIPTION,
  applicationName: 'Chikchik',
  authors: [{ name: 'Chikchik', url: SITE_URL }],
  creator: 'Chikchik',
  publisher: 'Chikchik',
  category: 'shopping',
  alternates: { canonical: '/' },
  verification: {
    google: 'gFh5YhOGzTl9AwJtDGc5qKICkKBKwNtaWeLKitKIvLc'
  },
  keywords: [
    'Chikchik',
    'designer lighters',
    'designer lighters India',
    'buy lighter online India',
    'flint lighter',
    'flip top flint lighter',
    'windproof lighter',
    'refillable lighter',
    'flip top lighter',
    'metal lighter',
    'retro lighter',
    'vintage matchbox art',
    'Indian matchbox label',
    'collectible lighters',
    'lighter gift for men',
    'gift lighter India'
  ],
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, 'max-image-preview': 'large', 'max-snippet': -1 }
  },
  openGraph: {
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    url: SITE_URL,
    siteName: 'Chikchik',
    images: [
      {
        url: '/images/og-banner.jpg',
        width: 1200,
        height: 630,
        alt: 'Chikchik designer lighters with vintage matchbox art'
      }
    ],
    locale: 'en_IN',
    type: 'website'
  },
  twitter: {
    card: 'summary_large_image',
    site: TWITTER_HANDLE,
    creator: TWITTER_HANDLE,
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    images: ['/images/og-banner.jpg']
  }
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // Store + website structured data, shared by every page
  const siteSchema = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'OnlineStore',
        '@id': `${SITE_URL}/#store`,
        name: 'Chikchik',
        url: SITE_URL,
        logo: `${SITE_URL}/images/logo.png`,
        image: `${SITE_URL}/images/og-banner.jpg`,
        description: SITE_DESCRIPTION,
        slogan: 'Designer lighters with a 90s soul',
        telephone: LEGAL.whatsapp,
        email: LEGAL.email,
        priceRange: '₹₹',
        currenciesAccepted: 'INR',
        paymentAccepted: 'UPI, Credit Card, Debit Card, Net Banking, Wallets',
        areaServed: { '@type': 'Country', name: 'India' },
        address: {
          '@type': 'PostalAddress',
          streetAddress: 'Flat No 307, Sai Meadows, Kattigenahalli',
          addressLocality: 'Bengaluru',
          addressRegion: 'Karnataka',
          postalCode: '560064',
          addressCountry: 'IN'
        },
        openingHoursSpecification: [
          {
            '@type': 'OpeningHoursSpecification',
            dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
            opens: '10:00',
            closes: '19:00'
          }
        ],
        hasMerchantReturnPolicy: {
          '@type': 'MerchantReturnPolicy',
          applicableCountry: 'IN',
          returnPolicyCategory: 'https://schema.org/MerchantReturnFiniteReturnWindow',
          merchantReturnDays: LEGAL.returnWindowDays,
          returnMethod: 'https://schema.org/ReturnByMail',
          returnFees: 'https://schema.org/FreeReturn',
          refundType: 'https://schema.org/FullRefund',
          merchantReturnLink: `${SITE_URL}/pages/return-exchange-policy`
        },
        sameAs: SOCIAL_SAME_AS,
        contactPoint: {
          '@type': 'ContactPoint',
          contactType: 'customer service',
          telephone: LEGAL.whatsapp,
          email: LEGAL.email,
          areaServed: 'IN',
          availableLanguage: ['English', 'Hindi']
        }
      },
      {
        '@type': 'WebSite',
        '@id': `${SITE_URL}/#website`,
        url: SITE_URL,
        name: 'Chikchik',
        inLanguage: 'en-IN',
        publisher: { '@id': `${SITE_URL}/#store` },
        potentialAction: {
          '@type': 'SearchAction',
          target: `${SITE_URL}/shop?q={search_term_string}`,
          'query-input': 'required name=search_term_string'
        }
      }
    ]
  };

  return (
    <html lang="en-IN">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link rel="stylesheet" href={GOOGLE_FONTS_URL} />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(siteSchema) }}
        />
      </head>
      <body>
        <Script
          src={`https://www.googletagmanager.com/gtag/js?id=${GOOGLE_ADS_ID}`}
          strategy="afterInteractive"
        />
        <Script id="google-ads-gtag" strategy="afterInteractive">
          {`
            window.dataLayer = window.dataLayer || [];
            function gtag(){dataLayer.push(arguments);}
            window.gtag = gtag;
            gtag('consent', 'default', {
              ad_storage: 'denied',
              ad_user_data: 'denied',
              ad_personalization: 'denied',
              analytics_storage: 'denied',
              wait_for_update: 500
            });
            gtag('js', new Date());
            gtag('config', '${GOOGLE_ADS_ID}', {
              allow_enhanced_conversions: true,
              send_page_view: !window.location.pathname.startsWith('/admin')
            });
          `}
        </Script>
        <StoreProvider>
          <SiteChrome>{children}</SiteChrome>
          <GoogleAdsTag />
          <MetaPixel pixelId={META_PIXEL_ID} />
          <ToastContainer />
          <CrackerBurst />
        </StoreProvider>
      </body>
    </html>
  );
}
