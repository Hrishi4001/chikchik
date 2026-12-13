import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { NextResponse } from 'next/server';
import { listProducts } from '@/lib/products.server';
import { EXPRESS_SHIPPING_FEE, STANDARD_SHIPPING_FEE } from '@/lib/cartRewards';
import { LEGAL } from '@/lib/legal';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const SITE_URL = 'https://chikchik.club';
const GOOGLE_PRODUCT_CATEGORY = 'Hardware > Tools > Lighters & Matches';
const imageHashCache = new Map<string, string>();

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function toAbsoluteUrl(pathOrUrl: string): string {
  if (/^https?:\/\//i.test(pathOrUrl)) return pathOrUrl;
  return `${SITE_URL}${pathOrUrl.startsWith('/') ? '' : '/'}${pathOrUrl}`;
}

function getImageVersion(pathOrUrl: string): string {
  if (/^https?:\/\//i.test(pathOrUrl)) return '';
  const cleanPath = pathOrUrl.split('?')[0].replace(/^\/+/, '');
  if (!cleanPath.startsWith('images/')) return '';

  const cached = imageHashCache.get(cleanPath);
  if (cached !== undefined) return cached;

  try {
    const filePath = path.join(process.cwd(), 'public', cleanPath);
    const hash = crypto.createHash('md5').update(fs.readFileSync(filePath)).digest('hex').slice(0, 8);
    imageHashCache.set(cleanPath, hash);
    return hash;
  } catch {
    // Fallback when public/ is not bundled in serverless runtime
    const deployRef = (process.env.COMMIT_REF || process.env.DEPLOY_ID || '').slice(0, 8);
    imageHashCache.set(cleanPath, deployRef);
    return deployRef;
  }
}

function toVersionedImageUrl(pathOrUrl: string): string {
  const absUrl = toAbsoluteUrl(pathOrUrl);
  const version = getImageVersion(pathOrUrl);
  if (!version || /[?&]v=/.test(absUrl)) return absUrl;
  return `${absUrl}${absUrl.includes('?') ? '&' : '?'}v=${version}`;
}

export async function GET() {
  const products = await listProducts();

  const itemsXml = products
    .map((product) => {
      const title = `${LEGAL.brand} ${product.title}${product.subtitle ? ` - ${product.subtitle}` : ''}`.slice(0, 150);
      const description = (product.description || product.subtitle || product.title).slice(0, 5000);
      const link = `${SITE_URL}/product/${product.slug}`;
      const primaryImage = product.images[0] ? toVersionedImageUrl(product.images[0]) : `${SITE_URL}/chik-chik-logo.png`;
      const additionalImages = Array.from(new Set(product.images.slice(1)))
        .slice(0, 10)
        .map((img) => `      <g:additional_image_link>${escapeXml(toVersionedImageUrl(img))}</g:additional_image_link>`)
        .join('\n');

      const availability = product.inStock && product.stockCount > 0 ? 'in_stock' : 'out_of_stock';
      const hasSale = !!product.compareAtPrice && product.compareAtPrice > product.price;
      const regularPrice = `${Number(hasSale ? product.compareAtPrice : product.price).toFixed(2)} INR`;
      const salePriceXml = hasSale
        ? `\n      <g:sale_price>${escapeXml(`${Number(product.price).toFixed(2)} INR`)}</g:sale_price>`
        : '';
      const standardShippingPrice = `${STANDARD_SHIPPING_FEE.toFixed(2)} INR`;
      const expressShippingPrice = `${EXPRESS_SHIPPING_FEE.toFixed(2)} INR`;
      const productType = `Lighters > ${product.categoryLabel || 'Designer Lighters'}`;
      const colorXml = product.color ? `\n      <g:color>${escapeXml(product.color)}</g:color>` : '';
      const materialXml = product.fabric ? `\n      <g:material>${escapeXml(product.fabric.slice(0, 200))}</g:material>` : '';
      const sizeXml = product.sizes?.[0] ? `\n      <g:size>${escapeXml(product.sizes[0])}</g:size>` : '';
      const highlights = (product.craftsmanshipDetails ?? [])
        .map((item) => item.trim().slice(0, 150))
        .filter(Boolean)
        .slice(0, 10);
      const highlightsXml =
        highlights.length >= 2
          ? `\n${highlights.map((h) => `      <g:product_highlight>${escapeXml(h)}</g:product_highlight>`).join('\n')}`
          : '';
      const customLabel0 = product.categoryLabel || product.category || 'Designer Lighters';
      const customLabel1 = product.isBestseller ? 'bestseller' : product.isNewArrival ? 'new_arrival' : 'catalog';

      return `    <item>
      <g:id>${escapeXml(product.id)}</g:id>
      <g:title>${escapeXml(title)}</g:title>
      <g:description>${escapeXml(description)}</g:description>
      <g:link>${escapeXml(link)}</g:link>
      <g:image_link>${escapeXml(primaryImage)}</g:image_link>${additionalImages ? `\n${additionalImages}` : ''}
      <g:availability>${availability}</g:availability>
      <g:price>${escapeXml(regularPrice)}</g:price>${salePriceXml}
      <g:brand>${escapeXml(LEGAL.brand)}</g:brand>
      <g:condition>new</g:condition>
      <g:identifier_exists>no</g:identifier_exists>
      <g:google_product_category>${escapeXml(GOOGLE_PRODUCT_CATEGORY)}</g:google_product_category>
      <g:product_type>${escapeXml(productType)}</g:product_type>${colorXml}${materialXml}${sizeXml}${highlightsXml}
      <g:custom_label_0>${escapeXml(customLabel0)}</g:custom_label_0>
      <g:custom_label_1>${escapeXml(customLabel1)}</g:custom_label_1>
      <g:shipping>
        <g:country>IN</g:country>
        <g:service>Standard</g:service>
        <g:price>${escapeXml(standardShippingPrice)}</g:price>
        <g:min_handling_time>1</g:min_handling_time>
        <g:max_handling_time>2</g:max_handling_time>
        <g:min_transit_time>3</g:min_transit_time>
        <g:max_transit_time>7</g:max_transit_time>
      </g:shipping>
      <g:shipping>
        <g:country>IN</g:country>
        <g:service>Priority Delivery</g:service>
        <g:price>${escapeXml(expressShippingPrice)}</g:price>
        <g:min_handling_time>0</g:min_handling_time>
        <g:max_handling_time>1</g:max_handling_time>
        <g:min_transit_time>2</g:min_transit_time>
        <g:max_transit_time>5</g:max_transit_time>
      </g:shipping>
    </item>`;
    })
    .join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0">
  <channel>
    <title>Chikchik Designer Lighters</title>
    <link>${SITE_URL}</link>
    <description>Designer collectible lighters with vintage Indian matchbox and truck art by Chikchik.</description>
${itemsXml}
  </channel>
</rss>
`;

  return new NextResponse(xml, {
    status: 200,
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=600',
    },
  });
}
