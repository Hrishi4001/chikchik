/** Storefront catalog copy & SEO metadata for the shop page. */
export interface Collection {
  id: string;
  label: string;
  /** Page heading on the shop page */
  heading: string;
  /** <title> without the brand suffix */
  seoTitle: string;
  /** Meta description, kept under ~160 characters */
  description: string;
  /** Short intro paragraph shown under the heading */
  intro: string;
}

export const ALL_COLLECTION: Collection = {
  id: 'all',
  label: 'All',
  heading: 'All Designer Lighters',
  seoTitle: 'Designer Lighters Online in India | Retro Jet & Flip-Top Lighters',
  description: 'Shop designer lighters inspired by vintage Indian matchbox labels. Refillable jet-flame and flip-top lighters, gift-boxed and shipped across India.',
  intro: 'Every Chikchik lighter wears a piece of 90s India: matchbox labels, filmy posters and kirana-shop graphics printed on a solid metal body. Pick one to carry, or a few to collect.'
};
