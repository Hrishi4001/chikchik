import { CART_MILESTONES, EXPRESS_SHIPPING_FEE, STANDARD_SHIPPING_FEE } from './cartRewards';

/** Business details referenced across the policy pages. Fill in the TODO fields before launch. */
export const LEGAL = {
  brand: 'Chikchik',
  website: 'chikchik.club',
  whatsapp: '+91 7892683961',
  email: 'info@chikchik.club',
  address: 'India', // TODO: registered business address
  jurisdiction: 'India', // TODO: city for courts' jurisdiction, e.g. "Hyderabad, Telangana"
  grievanceOfficer: 'Customer Care Team', // TODO: name of Grievance Officer (IT Rules 2021 / DPDP Act 2023)
  lastUpdated: '7 October 2026',
  // Same thresholds the cart and server use to waive shipping & apply bundle discounts
  freeShippingMinQty: CART_MILESTONES.find((m) => m.freeShipping)!.minQuantity,
  bundleDiscountMinQty: CART_MILESTONES.find((m) => m.discountPct > 0)!.minQuantity,
  bundleDiscountPct: Math.round(CART_MILESTONES.find((m) => m.discountPct > 0)!.discountPct * 100),
  standardShippingFee: STANDARD_SHIPPING_FEE,
  expressShippingFee: EXPRESS_SHIPPING_FEE,
  returnWindowDays: 7,
};

export const LEGAL_PAGES = [
  { href: '/pages/shipping-policy', label: 'Shipping Policy' },
  { href: '/pages/return-exchange-policy', label: 'Return & Exchange' },
  { href: '/pages/privacy-policy', label: 'Privacy Policy' },
  { href: '/pages/cookie-policy', label: 'Cookie Policy' },
  { href: '/pages/terms', label: 'Terms & Conditions' },
] as const;

export const INFO_PAGES = [
  { href: '/pages/about-us', label: 'About Us' },
  { href: '/pages/contact-us', label: 'Contact Us' },
  { href: '/pages/faq', label: 'FAQ' },
] as const;

export const TWITTER_HANDLE = '@chikchikclub';

export const SOCIAL_LINKS = [
  { id: 'instagram', label: 'Instagram', handle: '@chikchik.club', href: 'https://www.instagram.com/chikchik.club/' },
  { id: 'facebook', label: 'Facebook', handle: 'chikchik.club', href: 'https://www.facebook.com/chikchik.club/' },
  { id: 'x', label: 'X (Twitter)', handle: '@chikchikclub', href: 'https://x.com/chikchikclub' },
  { id: 'reddit', label: 'Reddit', handle: 'u/chikchikclub', href: 'https://www.reddit.com/user/chikchikclub/' },
  { id: 'youtube', label: 'YouTube', handle: '@chikchikclub', href: 'https://www.youtube.com/@chikchikclub' },
  { id: 'whatsapp', label: 'WhatsApp', handle: LEGAL.whatsapp, href: `https://wa.me/${LEGAL.whatsapp.replace(/\D/g, '')}` },
] as const;

/** Public profile URLs for Schema.org Organization/OnlineStore `sameAs`. */
export const SOCIAL_SAME_AS = SOCIAL_LINKS.filter((s) => s.id !== 'whatsapp').map((s) => s.href);
