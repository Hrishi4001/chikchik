import type { Metadata } from 'next';
import Link from 'next/link';
import PageShell from '@/components/legal/PageShell';
import { ContactNote } from '@/components/legal/PolicyPage';
import { LEGAL } from '@/lib/legal';

export const metadata: Metadata = {
  title: 'About Chikchik | Designer Lighters with a 90s Soul',
  description: 'Chikchik is an India-based direct-to-consumer store in Bengaluru offering solid metal windproof flip-top flint lighters wrapped in vintage Indian matchbox and street art.',
  alternates: { canonical: '/pages/about-us' },
};

const VALUES = [
  { title: 'Built Like Back Then', body: 'Solid metal bodies, crisp hinges, zero flimsy plastic—made for your pocket every day, not tossed in a week.' },
  { title: 'Straight Out of the 90s', body: 'Every print comes from something you and I actually remember: kirana matchboxes, highway trucks, filmy posters, and old street art.' },
  { title: 'Small Batches Only', body: 'I print these in small runs, so when you pull yours out at the table, nobody else is carrying the exact same one.' },
  { title: 'Ready to Hand Over', body: 'Every lighter comes in a proper box—no hunting for gift wrap, just pass it straight to your friend.' },
];

export default function AboutUsPage() {
  return (
    <PageShell title="Kaun Hai Behind the Stall?" currentHref="/pages/about-us">
      <div className="policy-body">
        <p style={{ fontSize: '1.1rem', fontFamily: 'var(--font-heading-family)' }}>
          Remember the 90s? Rewinding cassettes with a pencil, arcade tokens jingling in your pocket, and the sharp metallic click of a flip-top lighter.
        </p>
        <p>
          I started Chikchik because I missed things that actually felt solid in your hand. Bold colours, loud Indian matchbox art, and proper metal you can feel the weight of—every piece on my table is a little throwback to the decade we grew up in.
        </p>
      </div>

      <section style={{ marginTop: '2.5rem' }}>
        <h2 style={{ fontFamily: 'var(--font-heading-family)', fontSize: '1.2rem', fontWeight: 500, marginBottom: '1.25rem' }}>Mera Promise to You</h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem' }}>
          {VALUES.map((v) => (
            <div key={v.title} style={{ padding: '1.25rem', border: '1px solid var(--border-subtle)', borderRadius: '4px' }}>
              <h3 style={{ fontFamily: 'var(--font-heading-family)', fontSize: '1rem', fontWeight: 500, marginBottom: '0.4rem' }}>{v.title}</h3>
              <p style={{ fontSize: '0.88rem', color: 'var(--text-muted)', margin: 0 }}>{v.body}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="policy-body" style={{ marginTop: '2.5rem' }}>
        <h2 style={{ fontFamily: 'var(--font-heading-family)', fontSize: '1.2rem', fontWeight: 500, marginBottom: '0.75rem' }}>Table Pe Kya Hai? Our Range</h2>
        <p>
          Classic windproof flip-top flint lighters, all wrapped in vintage matchbox and highway art—whether you want one for yourself, a gift for a friend, or a whole set to collect. Drop your email in the footer and I&rsquo;ll shout first when new designs land.
        </p>
        <Link href="/shop" className="btn-primary" style={{ marginTop: '0.5rem', textDecoration: 'none' }}>Come See the Lighters</Link>
      </section>

      <section className="policy-body" style={{ marginTop: '2.5rem' }}>
        <h2 style={{ fontFamily: 'var(--font-heading-family)', fontSize: '1.2rem', fontWeight: 500, marginBottom: '0.75rem' }}>Business &amp; Fulfillment Details</h2>
        <ul>
          <li><strong>Store &amp; Business Model:</strong> {LEGAL.brand} ({LEGAL.website}) is an independent direct-to-consumer online retail brand based in Bengaluru, Karnataka, India. All orders are fulfilled directly from our Bengaluru inventory and shipped across India via Delhivery.</li>
          <li><strong>Address:</strong> {LEGAL.address}</li>
          <li><strong>Customer Support:</strong> Monday–Saturday, 10:00 AM – 7:00 PM IST · Phone / WhatsApp: <a href={`tel:${LEGAL.whatsapp.replace(/\s+/g, '')}`}>{LEGAL.whatsapp}</a> · Email: <a href={`mailto:${LEGAL.email}`}>{LEGAL.email}</a></li>
          <li><strong>Payments &amp; Policies:</strong> Secure prepaid checkout powered by Razorpay (UPI, Cards, NetBanking, Wallets). See our <Link href="/pages/shipping-policy">Shipping Policy</Link> and <Link href="/pages/return-exchange-policy">Return &amp; Exchange Policy</Link>.</li>
        </ul>
      </section>

      <ContactNote />
    </PageShell>
  );
}
