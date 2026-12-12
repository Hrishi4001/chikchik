import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Page not found | Chikchik',
};

export default function NotFound() {
  return (
    <section className="container page-container" style={{ minHeight: '60vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center', gap: '0.9rem' }}>
      <p style={{ fontSize: '0.78rem', fontWeight: 700, letterSpacing: '0.14em', textTransform: 'uppercase', color: 'var(--color-orange)' }}>404</p>
      <h1 className="page-title" style={{ marginBottom: 0 }}>
        Galat gali mein aa gaye, friend
      </h1>
      <p className="page-subtitle" style={{ maxWidth: '440px' }}>
        Nothing set up at this corner—come on back to the main table where the good stuff is.
      </p>
      <div style={{ display: 'flex', gap: '0.85rem', flexWrap: 'wrap', justifyContent: 'center', marginTop: '0.75rem' }}>
        <Link href="/shop" className="btn-primary">See all lighters</Link>
        <Link href="/" className="btn-secondary">Back to the stall</Link>
      </div>
    </section>
  );
}
