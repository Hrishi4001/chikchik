import type { Metadata } from 'next';
import JackpotAutoOpen from './JackpotAutoOpen';

const TITLE = 'Chikchik 777 Slot Machine — Retro Arcade Mini-Game';
const DESCRIPTION =
  'Take 3 spins on the Chikchik 777 arcade slot machine just for fun and discover our retro matchbox-art solid metal flip-top lighters.';

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: '/jackpot' },
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    url: '/jackpot',
    siteName: 'Chikchik',
    type: 'website',
    locale: 'en_IN',
    images: [
      {
        url: '/images/og/jackpot.jpg',
        width: 1200,
        height: 630,
        alt: 'Chikchik 777 Slot Machine — Retro Arcade Mini-Game',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: TITLE,
    description: DESCRIPTION,
    images: ['/images/og/jackpot.jpg'],
  },
};

export default function JackpotPage() {
  return <JackpotAutoOpen />;
}
