import type { Product } from './types';

// Background-removed shots in /public/images/claw, for scenes where a lighter sits on its own
const CUTOUTS = new Set([
  'king-deluxe-jet', 'mexican-wrestler-flip-top', 'lucifer-flip-top'
]);

const CUTOUT_OVERRIDES: Record<string, string> = {
  'road-king-flip-top': '/images/claw/407-lorry-flip-top.png',
};

/** Cutout image for a product, falling back to its first photo for products added later. */
export function cutoutFor(p: Product) {
  const key = p.slug.replace(/-lighter$/, '');
  if (CUTOUT_OVERRIDES[key]) return CUTOUT_OVERRIDES[key];
  return CUTOUTS.has(key) ? `/images/claw/${key}.png` : p.images[0];
}
