import { LEGAL } from './legal';

const RESEND_ENDPOINT = 'https://api.resend.com/emails';

export class EmailConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'EmailConfigError';
  }
}

export class EmailDeliveryError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'EmailDeliveryError';
  }
}

export function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export const isEmailConfigured = () => Boolean(process.env.RESEND_API_KEY?.trim());

const defaultFrom = () => process.env.RESEND_FROM_EMAIL?.trim() || `${LEGAL.brand} <onboarding@resend.dev>`;

/** Sends one email through Resend. */
export async function sendEmail(input: {
  to: string | string[];
  subject: string;
  html: string;
  text: string;
  replyTo?: string;
  from?: string;
  attachments?: { filename: string; content: string }[];
}): Promise<{ id: string }> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  if (!apiKey) throw new EmailConfigError('RESEND_API_KEY is not configured');
  const res = await fetch(RESEND_ENDPOINT, {
    method: 'POST',
    headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: input.from || defaultFrom(),
      to: input.to,
      ...(input.replyTo && { reply_to: input.replyTo }),
      subject: input.subject,
      html: input.html,
      text: input.text,
      ...(input.attachments && { attachments: input.attachments })
    })
  });
  const payload = (await res.json().catch(() => null)) as { id?: string; message?: string } | null;
  if (!res.ok || !payload?.id) throw new EmailDeliveryError(payload?.message || `Resend request failed with status ${res.status}`);
  return { id: payload.id };
}

export interface CustomDesignEmailInput {
  phone: string;
  email: string;
  idea?: string;
  attachmentFilename: string;
  attachmentBuffer: Buffer;
  originalFileName: string;
  originalSize: number;
}

export async function sendCustomDesignEmail(
  input: CustomDesignEmailInput
): Promise<{ id: string }> {
  if (!isEmailConfigured()) {
    throw new EmailConfigError('RESEND_API_KEY is not configured');
  }

  const to = (process.env.CUSTOM_DESIGN_TO_EMAIL?.trim() || LEGAL.email)
    .split(',')
    .map((addr) => addr.trim())
    .filter(Boolean);

  const from =
    process.env.RESEND_FROM_EMAIL?.trim() || `${LEGAL.brand} Workshop <onboarding@resend.dev>`;

  const waDigits = input.phone.replace(/\D/g, '');
  const waUrl = `https://wa.me/${waDigits}`;
  const cleanIdea = input.idea?.trim().slice(0, 500) || '';
  const submittedAt = new Date().toLocaleString('en-IN', {
    timeZone: 'Asia/Kolkata',
    dateStyle: 'medium',
    timeStyle: 'short',
  });

  const subject = `New Custom Design Idea — ${input.phone}`;

  const textLines = [
    `New custom design idea from ${LEGAL.website}`,
    '',
    `Phone: ${input.phone}`,
    `WhatsApp: ${waUrl}`,
    `Email: ${input.email}`,
    cleanIdea ? `Vibe / Note: ${cleanIdea}` : 'Vibe / Note: (none provided)',
    '',
    `Attached image: ${input.attachmentFilename} (original: ${input.originalFileName}, ${formatBytes(input.originalSize)})`,
    `Submitted: ${submittedAt} IST`,
  ];

  const html = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 560px; margin: 0 auto; color: #18181b; line-height: 1.5;">
      <h2 style="margin: 0 0 12px; font-size: 20px;">New Custom Design Idea</h2>
      <p style="margin: 0 0 16px; color: #52525b; font-size: 14px;">
        Someone dropped a custom lighter idea on <strong>${escapeHtml(LEGAL.website)}</strong>. Their artwork is attached to this email.
      </p>
      <table style="width: 100%; border-collapse: collapse; margin-bottom: 16px; font-size: 14px;">
        <tr>
          <td style="padding: 8px 12px; border: 1px solid #e4e4e7; background: #fafafa; width: 130px; font-weight: 600;">Phone</td>
          <td style="padding: 8px 12px; border: 1px solid #e4e4e7;">
            <a href="tel:${escapeHtml(input.phone)}" style="color: #18181b;">${escapeHtml(input.phone)}</a>
            &nbsp;&middot;&nbsp;
            <a href="${escapeHtml(waUrl)}" style="color: #15803d; font-weight: 600;">Open WhatsApp</a>
          </td>
        </tr>
        <tr>
          <td style="padding: 8px 12px; border: 1px solid #e4e4e7; background: #fafafa; font-weight: 600;">Email</td>
          <td style="padding: 8px 12px; border: 1px solid #e4e4e7;">
            <a href="mailto:${escapeHtml(input.email)}" style="color: #18181b;">${escapeHtml(input.email)}</a>
          </td>
        </tr>
        <tr>
          <td style="padding: 8px 12px; border: 1px solid #e4e4e7; background: #fafafa; font-weight: 600;">Vibe / Note</td>
          <td style="padding: 8px 12px; border: 1px solid #e4e4e7;">
            ${cleanIdea ? escapeHtml(cleanIdea) : '<span style="color: #71717a;">(none provided)</span>'}
          </td>
        </tr>
        <tr>
          <td style="padding: 8px 12px; border: 1px solid #e4e4e7; background: #fafafa; font-weight: 600;">Attachment</td>
          <td style="padding: 8px 12px; border: 1px solid #e4e4e7;">
            ${escapeHtml(input.attachmentFilename)}
            <span style="color: #71717a;">(original: ${escapeHtml(input.originalFileName)}, ${formatBytes(input.originalSize)})</span>
          </td>
        </tr>
      </table>
      <p style="margin: 0; color: #71717a; font-size: 12px;">
        Submitted ${escapeHtml(submittedAt)} IST &middot; Hit Reply to email the customer directly.
      </p>
    </div>
  `.trim();

  return sendEmail({
    from,
    to,
    replyTo: input.email,
    subject,
    html,
    text: textLines.join('\n'),
    attachments: [{ filename: input.attachmentFilename, content: input.attachmentBuffer.toString('base64') }]
  });
}
