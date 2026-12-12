import type { Metadata } from 'next';
import JackpotAutoOpen from './JackpotAutoOpen';

const TITLE = 'Chikchik 777 Slot Machine — Spin & Win a Free Designer Lighter!';
const DESCRIPTION =
  'You get 3 spins on the Chikchik 777 Slot Machine. Match 3 retro matchbox-art lighters in a row and win a FREE solid metal lighter—pull the chrome arm & test your luck!';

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
        alt: 'Chikchik 777 Slot Machine — Match 3 lighters to win',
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
