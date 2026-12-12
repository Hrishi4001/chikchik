import type { Metadata } from 'next';
import { getProductBySlug } from '@/lib/products.server';
import { LEGAL } from '@/lib/legal';
import ProductDetail from '@/components/product/ProductDetail';
import type { Product } from '@/lib/types';

interface PageProps {
  params: Promise<{ slug: string }>;
}

const SITE_URL = 'https://chikchik.club';
const GOOGLE_PRODUCT_CATEGORY = 'Home & Garden > Smoking Accessories > Lighters';
const absolute = (src: string) => (src.startsWith('http') ? src : `${SITE_URL}${src}`);

// Search snippets cut off around 160 characters; end on a whole word
function snippet(text: string, max = 158) {
  if (text.length <= max) return text;
  return `${text.slice(0, text.lastIndexOf(' ', max - 1))}…`;
}

const lighterType = (p: Product) => (/flip-top/i.test(p.fabric + p.subtitle) ? 'Flip-Top Lighter' : 'Jet Flame Lighter');

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) return { title: 'Lighter not found | Chikchik', robots: { index: false } };

  const title = `${product.title} | Designer ${lighterType(product)} | Chikchik`;
  const description = snippet(`${product.title}: designer ${lighterType(product).toLowerCase()} with vintage matchbox art. ${product.description}`);
  const inStock = product.inStock && product.stockCount > 0;
  const sku = product.id.toUpperCase();

  return {
    title,
    description,
    keywords: [product.title, `${product.title} price`, 'designer lighter', lighterType(product).toLowerCase(), 'matchbox art lighter', 'gift lighter India'],
    alternates: { canonical: `/product/${product.slug}` },
    openGraph: {
      title,
      description,
      url: `/product/${product.slug}`,
      images: product.images.slice(0, 4).map((src) => ({ url: src, width: 1200, height: 1200, alt: product.title }))
    },
    twitter: { card: 'summary_large_image', title, description, images: product.images.slice(0, 1) },
    other: {
      'product:brand': LEGAL.brand,
      'product:availability': inStock ? 'in stock' : 'out of stock',
      'product:condition': 'new',
      'product:price:amount': product.price.toFixed(2),
      'product:price:currency': 'INR',
      'product:retailer_item_id': sku,
      'product:category': GOOGLE_PRODUCT_CATEGORY
    }
  };
}

function productJsonLd(product: Product) {
  const url = `${SITE_URL}/product/${product.slug}`;
  const inStock = product.inStock && product.stockCount > 0;
  const sku = product.id.toUpperCase();
  const hasCompareAt = !!product.compareAtPrice && product.compareAtPrice > product.price;
  const shippingFee = product.price >= LEGAL.freeShippingThreshold ? 0 : LEGAL.standardShippingFee;
  const validFrom = new Date().toISOString().slice(0, 10);
  const priceValidUntil = new Date(Date.now() + 365 * 86400000).toISOString().slice(0, 10);

  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Product',
        '@id': `${url}#product`,
        name: product.title,
        description: product.description,
        image: product.images.map(absolute),
        sku,
        mpn: sku,
        url,
        category: GOOGLE_PRODUCT_CATEGORY,
        color: product.color,
        material: product.fabric,
        ...(product.sizes[0] && { size: product.sizes[0] }),
        brand: { '@type': 'Brand', name: LEGAL.brand },
        countryOfOrigin: { '@type': 'Country', name: product.origin || 'India' },
        audience: { '@type': 'PeopleAudience', suggestedMinAge: 18 },
        offers: {
          '@type': 'Offer',
          url,
          priceCurrency: 'INR',
          price: product.price.toFixed(2),
          validFrom,
          priceValidUntil,
          availability: inStock ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
          itemCondition: 'https://schema.org/NewCondition',
          seller: { '@type': 'Organization', '@id': `${SITE_URL}/#store`, name: LEGAL.brand },
          ...(hasCompareAt && {
            priceSpecification: [
              {
                '@type': 'UnitPriceSpecification',
                priceType: 'https://schema.org/SalePrice',
                price: product.price.toFixed(2),
                priceCurrency: 'INR'
              },
              {
                '@type': 'UnitPriceSpecification',
                priceType: 'https://schema.org/StrikethroughPrice',
                price: product.compareAtPrice!.toFixed(2),
                priceCurrency: 'INR'
              }
            ]
          }),
          shippingDetails: {
            '@type': 'OfferShippingDetails',
            shippingDestination: { '@type': 'DefinedRegion', addressCountry: 'IN' },
            shippingRate: { '@type': 'MonetaryAmount', currency: 'INR', value: shippingFee.toFixed(2) },
            deliveryTime: {
              '@type': 'ShippingDeliveryTime',
              handlingTime: { '@type': 'QuantitativeValue', minValue: 1, maxValue: 3, unitCode: 'DAY' },
              transitTime: { '@type': 'QuantitativeValue', minValue: 3, maxValue: 7, unitCode: 'DAY' }
            }
          },
          hasMerchantReturnPolicy: {
            '@type': 'MerchantReturnPolicy',
            applicableCountry: 'IN',
            returnPolicyCategory: 'https://schema.org/MerchantReturnFiniteReturnWindow',
            merchantReturnDays: LEGAL.returnWindowDays,
            returnMethod: 'https://schema.org/ReturnByMail',
            returnFees: 'https://schema.org/FreeReturn'
          }
        },
        ...(product.reviewCount > 0 && {
          aggregateRating: { '@type': 'AggregateRating', ratingValue: product.rating, reviewCount: product.reviewCount }
        })
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: SITE_URL },
          { '@type': 'ListItem', position: 2, name: 'Designer Lighters', item: `${SITE_URL}/shop` },
          { '@type': 'ListItem', position: 3, name: product.title, item: url }
        ]
      }
    ]
  };
}

export default async function ProductPage({ params }: PageProps) {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  return (
    <>
      {product && (
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(productJsonLd(product)) }} />
      )}
      <ProductDetail slug={slug} />
    </>
  );
}
