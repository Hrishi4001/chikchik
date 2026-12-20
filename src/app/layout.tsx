import type { Metadata, Viewport } from 'next';
import Script from 'next/script';
import { Inter, Khand, Plus_Jakarta_Sans } from 'next/font/google';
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

// Display: Khand (Indian street signboard & matchbox poster energy). Text: Plus Jakarta Sans (crisp, legible).
const khand = Khand({
  variable: '--font-heading',
  subsets: ['latin', 'devanagari'],
  weight: ['400', '500', '600', '700']
});

const plusJakarta = Plus_Jakarta_Sans({
  variable: '--font-body',
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  style: ['normal', 'italic']
});

const adminInter = Inter({
  variable: '--font-admin-inter',
  subsets: ['latin']
});

const SITE_URL = 'https://chikchik.club';
const SITE_TITLE = 'Chikchik | Designer Lighters India – Retro Matchbox Art Flip-Top Flint Lighters';
const SITE_DESCRIPTION = 'Aao dekho—solid metal windproof flip-top flint lighters in vintage Indian matchbox art. Desi 90s vibe, bilkul boring nahi—gift-boxed & shipped across India.';

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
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
        areaServed: { '@type': 'Country', name: 'India' },
        address: {
          '@type': 'PostalAddress',
          streetAddress: 'Flat No 307, Sai Meadows, Kattigenahalli',
          addressLocality: 'Bengaluru',
          addressRegion: 'Karnataka',
          postalCode: '560064',
          addressCountry: 'IN'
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
    <html lang="en-IN" className={`${plusJakarta.variable} ${khand.variable} ${adminInter.variable}`}>
      <head>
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
            gtag('js', new Date());
            gtag('config', '${GOOGLE_ADS_ID}', {
              allow_enhanced_conversions: true,
              send_page_view: !window.location.pathname.startsWith('/admin')
            });
          `}
        </Script>
        <Script id="meta-pixel" strategy="afterInteractive">
          {`
            !function(f,b,e,v,n,t,s)
            {if(f.fbq)return;n=f.fbq=function(){n.callMethod?
            n.callMethod.apply(n,arguments):n.queue.push(arguments)};
            if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
            n.queue=[];t=b.createElement(e);t.async=!0;
            t.src=v;s=b.getElementsByTagName(e)[0];
            s.parentNode.insertBefore(t,s)}(window, document,'script',
            'https://connect.facebook.net/en_US/fbevents.js');
            fbq('init', '${META_PIXEL_ID}');
            if (!window.location.pathname.startsWith('/admin')) fbq('track', 'PageView');
          `}
        </Script>
        <noscript>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            height="1"
            width="1"
            style={{ display: 'none' }}
            alt=""
            src={`https://www.facebook.com/tr?id=${META_PIXEL_ID}&ev=PageView&noscript=1`}
          />
        </noscript>
        <StoreProvider>
          <SiteChrome>{children}</SiteChrome>
          <GoogleAdsTag />
          <MetaPixel />
          <ToastContainer />
          <CrackerBurst />
        </StoreProvider>
      </body>
    </html>
  );
}
