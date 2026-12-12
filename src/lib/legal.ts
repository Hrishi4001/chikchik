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
