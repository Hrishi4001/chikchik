import type { Metadata } from 'next';
import { Clock, Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import PageShell from '@/components/legal/PageShell';
import ContactForm from '@/components/legal/ContactForm';
import { LEGAL } from '@/lib/legal';

export const metadata: Metadata = {
  title: 'Contact Us | Chikchik',
  description: 'Contact Chikchik by phone, WhatsApp, or email for help with designer lighter orders, shipping, delivery, and returns.',
  alternates: { canonical: '/pages/contact-us' },
};

export default function ContactUsPage() {
  const details = [
    { icon: Phone, label: 'Phone', value: LEGAL.whatsapp, href: `tel:${LEGAL.whatsapp.replace(/\s+/g, '')}` },
    { icon: MessageCircle, label: 'WhatsApp', value: LEGAL.whatsapp, href: `https://wa.me/${LEGAL.whatsapp.replace(/\D/g, '')}` },
    { icon: Mail, label: 'Email', value: LEGAL.email, href: `mailto:${LEGAL.email}` },
    { icon: Clock, label: 'Support Hours', value: 'Monday – Saturday, 10:00 AM – 7:00 PM IST' },
    { icon: MapPin, label: 'Business Address', value: LEGAL.address },
  ];

  return (
    <PageShell title="Bolo—Talk to Me" currentHref="/pages/contact-us">
      <p style={{ marginBottom: '2rem' }}>
        Got a question about your order, a finish, or which lighter makes the best gift? Just shout—ping me straight on WhatsApp or drop a message
        below. I usually get back to you within a working day (Monday–Saturday, 10 AM–7 PM IST).
      </p>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', marginBottom: '2.5rem' }}>
        {details.map(({ icon: Icon, label, value, href }) => (
          <div key={label} style={{ padding: '1.25rem', backgroundColor: 'var(--bg-subtle)', borderRadius: '4px' }}>
            <Icon size={18} aria-hidden />
            <div style={{ fontSize: '0.7rem', letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--text-muted)', margin: '0.6rem 0 0.25rem' }}>{label}</div>
            {href ? (
              <a href={href} style={{ fontWeight: 500, wordBreak: 'break-word' }}>{value}</a>
            ) : (
              <span style={{ fontWeight: 500 }}>{value}</span>
            )}
          </div>
        ))}
      </div>

      <h2 style={{ fontFamily: 'var(--font-heading-family)', fontSize: '1.2rem', fontWeight: 500, marginBottom: '1rem' }}>Drop Me a Message, Yaar</h2>
      <ContactForm />
    </PageShell>
  );
}
