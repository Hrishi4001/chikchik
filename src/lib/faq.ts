import { LEGAL } from '@/lib/legal';

const inr = (n: number) => `₹${n.toLocaleString('en-IN')}`;

export interface Faq {
  q: string;
  a: string;
  link?: { href: string; label: string };
}

export const FAQ_GROUPS: { heading: string; items: Faq[] }[] = [
  {
    heading: 'Orders & Payments',
    items: [
      { q: 'How do I order?', a: 'Pick the lighter you want, toss it in your bag, and head to checkout. Drop your address, pay however you like, and I’ll send your confirmation straight over SMS/email.' },
      { q: 'How can I pay?', a: 'UPI, credit or debit cards, net banking, and all the usual wallets—all handled through our secure checkout.' },
      { q: 'Can I change or cancel my order?', a: `Sure—just ping me on WhatsApp at ${LEGAL.whatsapp} before I hand your parcel to the courier.` },
    ],
  },
  {
    heading: 'Shipping & Delivery',
    items: [
      { q: 'What do you charge for shipping?', a: `Standard shipping is ${inr(LEGAL.standardShippingFee)} if you’re taking one lighter. Take ${LEGAL.freeShippingMinQty} or more and shipping’s on me. Take ${LEGAL.bundleDiscountMinQty} or more and I’ll knock ${LEGAL.bundleDiscountPct}% off on top of free shipping. In a rush? Priority Delivery is ${inr(LEGAL.expressShippingFee)}.`, link: { href: '/pages/shipping-policy', label: 'Read the full Shipping Policy' } },
      { q: 'How fast will it reach me?', a: 'I pack and dispatch ready stock within 1–2 working days, and it usually lands at your door in 3–7 working days.' },
      { q: 'How do I track my parcel?', a: 'The moment it leaves my desk, I’ll send you the courier name and tracking link on SMS/email so you can watch it all the way home.' },
      { q: 'Do you ship outside India?', a: `Right now I ship all across India. If you’re ordering from abroad, message me on WhatsApp at ${LEGAL.whatsapp} first and let’s work it out.` },
    ],
  },
  {
    heading: 'Products & Gifting',
    items: [
      { q: 'What are these lighters made of?', a: 'Proper solid metal bodies—none of that disposable plastic—wrapped full-body in matte or gloss prints of vintage matchbox and street art. Exact finish is listed right on each lighter’s page.' },
      { q: 'What fuel do these lighters use?', a: 'All Chikchik lighters are classic windproof flip-top flint lighters—refill them with standard liquid lighter fluid (petrol/naphtha), not butane gas. Check the Care & safety tab on any product page for full details.' },
      { q: 'Are they good for gifting?', a: 'Oh, they’re made for it. Every single lighter comes in a gift-ready box. Not sure which one fits your friend? Ping me on WhatsApp and I’ll help you pick.' },
      { q: 'Any age limit?', a: 'Yes, friend—I only sell lighters to folks aged 18 and above.' },
    ],
  },
  {
    heading: 'Returns & Exchanges',
    items: [
      { q: 'What’s your return policy?', a: `For safety reasons, once a lighter’s been filled, lit, or used, I can’t take it back. If it’s unused and still in its original box, you can send it back within ${LEGAL.returnWindowDays} days of delivery.`, link: { href: '/pages/return-exchange-policy', label: 'Read the Return & Exchange Policy' } },
      { q: 'How long do refunds take?', a: 'Once your returned lighter passes a quick check at my end, your refund lands back in your original payment account in 5–7 working days.' },
      { q: 'What if it arrives damaged or I got the wrong one?', a: 'Message me within 48 hours of delivery with a few photos (an unboxing clip helps loads). I’ll send you a fresh replacement or give you a full refund, no drama.' },
    ],
  },
  {
    heading: 'Care & Safety',
    items: [
      { q: 'How should I store it?', a: 'Keep it somewhere cool and dry, away from harsh sun, heat, and anything flammable—and definitely out of reach of kids.' },
      { q: 'How do I keep the print looking sharp?', a: 'Give it a quick wipe with a soft, dry cloth now and then, and try not to toss it in the same pocket as your keys and coins—they’ll scratch up the art.' },
    ],
  },
];
