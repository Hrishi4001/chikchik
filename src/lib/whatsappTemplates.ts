import type { FulfillmentStatus, Order } from './types';

export type WhatsAppTemplateKey =
  | 'order_confirmed'
  | 'order_dispatched'
  | 'order_delivered';

export interface WhatsAppTemplateButton {
  type: 'URL' | 'QUICK_REPLY';
  text: string;
  url?: string;
  sampleUrl?: string;
}

export interface WhatsAppTemplateSpec {
  key: WhatsAppTemplateKey;
  name: string;
  category: 'UTILITY';
  language: 'en';
  header: string;
  body: string;
  footer: string;
  variables: {
    index: number;
    field: 'customerName' | 'productName';
    sample: string;
  }[];
  buttons: WhatsAppTemplateButton[];
}

/**
 * Chikchik WhatsApp Business message templates (Meta Utility compliant).
 * Brand tone: warm, playful, founder-at-the-stall Hinglish.
 * Intentionally omits order ID and price/cost — only customer name ({{1}}) and product name ({{2}}).
 */
export const WHATSAPP_TEMPLATES: Record<WhatsAppTemplateKey, WhatsAppTemplateSpec> = {
  order_confirmed: {
    key: 'order_confirmed',
    name: 'chikchik_order_confirmed',
    category: 'UTILITY',
    language: 'en',
    header: 'Order Pakka! 🔥',
    body:
      'Hey {{1}}! Your *{{2}}* is confirmed 🎁✨ Pyaar se gift-box mein pack ho raha hai — dispatch hote hi update mil jayega!',
    footer: 'Chikchik · chikchik.club',
    variables: [
      { index: 1, field: 'customerName', sample: 'Rishi' },
      { index: 2, field: 'productName', sample: 'Road King Flip-Top Lighter' },
    ],
    buttons: [],
  },

  order_dispatched: {
    key: 'order_dispatched',
    name: 'chikchik_order_dispatched',
    category: 'UTILITY',
    language: 'en',
    header: 'Maal On The Way! 🚚',
    body:
      'Hey {{1}}! Your *{{2}}* has been dispatched 🔥📦 Bas thoda intezaar — arriving soon!',
    footer: 'Chikchik · chikchik.club',
    variables: [
      { index: 1, field: 'customerName', sample: 'Rishi' },
      { index: 2, field: 'productName', sample: 'Road King Flip-Top Lighter' },
    ],
    buttons: [
      {
        type: 'URL',
        text: 'Track Package',
        url: 'https://www.delhivery.com/track-v2/package/{{1}}',
        sampleUrl: 'https://www.delhivery.com/track-v2/package/1490823412345',
      },
    ],
  },

  order_delivered: {
    key: 'order_delivered',
    name: 'chikchik_order_delivered',
    category: 'UTILITY',
    language: 'en',
    header: 'Chikchik Delivered! 🎉',
    body:
      'Hey {{1}}! Your *{{2}}* has been delivered ✨🔥 Umeed hai pasand aaya — need anything? Just reply here!',
    footer: 'Chikchik · chikchik.club',
    variables: [
      { index: 1, field: 'customerName', sample: 'Rishi' },
      { index: 2, field: 'productName', sample: 'Road King Flip-Top Lighter' },
    ],
    buttons: [
      { type: 'QUICK_REPLY', text: 'Mast hai, loved it!' },
      { type: 'QUICK_REPLY', text: 'Need help' },
    ],
  },
};

/**
 * Builds the Meta Graph API payload for creating a template under `POST /{waba-id}/message_templates`.
 */
export function buildMetaTemplateCreatePayload(spec: WhatsAppTemplateSpec) {
  const components: Record<string, unknown>[] = [
    { type: 'HEADER', format: 'TEXT', text: spec.header },
    {
      type: 'BODY',
      text: spec.body,
      example: {
        body_text: [spec.variables.map((v) => v.sample)],
      },
    },
    { type: 'FOOTER', text: spec.footer },
  ];

  if (spec.buttons.length > 0) {
    components.push({
      type: 'BUTTONS',
      buttons: spec.buttons.map((b) =>
        b.type === 'URL'
          ? {
              type: 'URL',
              text: b.text,
              url: b.url,
              ...(b.sampleUrl ? { example: [b.sampleUrl] } : {}),
            }
          : { type: 'QUICK_REPLY', text: b.text },
      ),
    });
  }

  return {
    name: spec.name,
    category: spec.category,
    language: spec.language,
    components,
  };
}

export const WHATSAPP_TEMPLATE_LIST: { key: WhatsAppTemplateKey; shortLabel: string }[] = [
  { key: 'order_confirmed', shortLabel: 'Confirmed' },
  { key: 'order_dispatched', shortLabel: 'Dispatched' },
  { key: 'order_delivered', shortLabel: 'Delivered' },
];

export function formatWhatsAppPhone(phone: string): string {
  let digits = (phone || '').replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('00')) digits = digits.slice(2);
  if (digits.length === 13 && digits.startsWith('910')) digits = `91${digits.slice(3)}`;
  if (digits.length === 11 && digits.startsWith('0')) digits = `91${digits.slice(1)}`;
  if (digits.length === 10) digits = `91${digits}`;
  if (digits.length < 7 || digits.length > 15 || digits.startsWith('0')) return '';
  return digits;
}

export function getCustomerFirstName(customerName: string): string {
  const first = (customerName || '').trim().split(/\s+/)[0];
  return first || 'there';
}

export function getOrderProductSummary(items: Order['items']): string {
  const titles = Array.from(
    new Set(
      (items || [])
        .map((item) => item.productTitle?.trim())
        .filter((t): t is string => Boolean(t)),
    ),
  );
  if (titles.length === 0) return 'Chikchik Lighter';
  if (titles.length === 1) return titles[0];
  if (titles.length === 2) return `${titles[0]} & ${titles[1]}`;
  return `${titles[0]} + ${titles.length - 1} more lighters`;
}

export function defaultTemplateForStatus(status: FulfillmentStatus): WhatsAppTemplateKey {
  if (status === 'Delivered') return 'order_delivered';
  if (status === 'Dispatched') return 'order_dispatched';
  return 'order_confirmed';
}

/**
 * Renders a ready-to-send WhatsApp message (Header + Body + Footer)
 * for manual sending via wa.me — includes only customer first name and product name(s).
 */
export function renderWhatsAppOrderMessage(
  key: WhatsAppTemplateKey,
  order: Pick<Order, 'customerName' | 'items'>,
): string {
  const spec = WHATSAPP_TEMPLATES[key];
  const firstName = getCustomerFirstName(order.customerName);
  const productSummary = getOrderProductSummary(order.items);
  const body = spec.body
    .replaceAll('{{1}}', firstName)
    .replaceAll('{{2}}', productSummary);

  return `*${spec.header}*\n\n${body}\n\n_${spec.footer}_`;
}

export function buildWhatsAppSendUrl(phone: string, text: string): string {
  const digits = formatWhatsAppPhone(phone);
  if (!digits) return '';
  return `https://api.whatsapp.com/send?phone=${digits}&text=${encodeURIComponent(text)}`;
}

