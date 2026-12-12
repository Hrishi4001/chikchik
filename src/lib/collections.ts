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
  heading: 'Aao dekho—Everything on the Table',
  seoTitle: 'Designer Lighters Online in India | Retro Flip-Top Flint Lighters',
  description: 'Solid metal designer lighters inspired by vintage Indian matchbox labels. Refillable windproof flip-top flint lighters, boxed and shipped across India.',
  intro: 'Come have a proper look—every lighter here wears a piece of 90s India: matchbox labels, filmy posters, and highway art printed on solid metal. Pick one for your pocket, or grab a few for the gang.'
};
