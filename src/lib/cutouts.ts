import type { Product } from './types';

// Background-removed shots in /public/images/claw, for scenes where a lighter sits on its own
const CUTOUTS = new Set([
  'anti-nazar-jet', 'husn-ki-teeli-jet', 'quality-eyes-jet', 'king-deluxe-jet', 'tiger-jet',
  'kolhapuri-flip-top', '407-lorry-flip-top', 'mexican-wrestler-flip-top', 'lucifer-flip-top'
]);

/** Cutout image for a product, falling back to its first photo for products added later. */
export function cutoutFor(p: Product) {
  const key = p.slug.replace(/-lighter$/, '');
  return CUTOUTS.has(key) ? `/images/claw/${key}.png` : p.images[0];
}
