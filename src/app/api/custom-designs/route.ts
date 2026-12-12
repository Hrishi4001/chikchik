import { NextResponse } from 'next/server';
import sharp from 'sharp';
import {
  MAX_UPLOAD_BYTES,
  normaliseEmail,
  normalisePhone,
} from '@/lib/customDesigns.server';
import {
  EmailConfigError,
  EmailDeliveryError,
  sendCustomDesignEmail,
} from '@/lib/email.server';

export const runtime = 'nodejs';

const MAX_DIMENSION = 1600;

function safeBaseName(fileName: string): string {
  return (
    fileName
      .toLowerCase()
      .replace(/\.[^.]+$/, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 48) || 'custom-design'
  );
}

export async function POST(request: Request) {
  const form = await request.formData().catch(() => null);
  if (!form) {
    return NextResponse.json({ error: 'Invalid upload request' }, { status: 400 });
  }

  const phone = normalisePhone(String(form.get('phone') ?? ''));
  if (!phone) {
    return NextResponse.json({ error: 'Enter a valid 10-digit mobile number' }, { status: 400 });
  }

  const email = normaliseEmail(String(form.get('email') ?? ''));
  if (!email) {
    return NextResponse.json({ error: 'Enter a valid email address' }, { status: 400 });
  }

  const file = form.get('image');
  if (!(file instanceof File) || file.size === 0) {
    return NextResponse.json({ error: 'Please attach a design image' }, { status: 400 });
  }

  if (file.size > MAX_UPLOAD_BYTES) {
    return NextResponse.json({ error: 'Image must be under 5 MB' }, { status: 400 });
  }

  const idea = typeof form.get('idea') === 'string' ? String(form.get('idea')) : undefined;

  let attachmentBuffer: Buffer;
  let attachmentExt: 'png' | 'jpg';
  let originalSize: number;

  try {
    const fileBuffer = Buffer.from(await file.arrayBuffer());
    originalSize = fileBuffer.byteLength;
    if (originalSize > MAX_UPLOAD_BYTES) {
      return NextResponse.json({ error: 'Image must be under 5 MB' }, { status: 400 });
    }

    const image = sharp(fileBuffer, { failOn: 'error' });
    const meta = await image.metadata();
    const pipeline = image
      .rotate() // respect EXIF orientation & strip metadata
      .resize({
        width: MAX_DIMENSION,
        height: MAX_DIMENSION,
        fit: 'inside',
        withoutEnlargement: true,
      });

    if (meta.hasAlpha) {
      attachmentBuffer = await pipeline.png({ compressionLevel: 8 }).toBuffer();
      attachmentExt = 'png';
    } else {
      attachmentBuffer = await pipeline.jpeg({ quality: 85, mozjpeg: true }).toBuffer();
      attachmentExt = 'jpg';
    }
  } catch {
    return NextResponse.json(
      { error: 'Unsupported image file. Please upload a JPG, PNG, or WebP image.' },
      { status: 400 }
    );
  }

  try {
    const originalFileName = (file.name || 'design').slice(0, 140);
    const attachmentFilename = `${safeBaseName(originalFileName)}.${attachmentExt}`;

    const { id } = await sendCustomDesignEmail({
      phone,
      email,
      idea,
      attachmentFilename,
      attachmentBuffer,
      originalFileName,
      originalSize,
    });

    return NextResponse.json({
      ok: true,
      id,
      originalSize,
      compressedSize: attachmentBuffer.byteLength,
    });
  } catch (err) {
    if (err instanceof EmailConfigError) {
      console.error('[custom-designs] Email not configured:', err.message);
      return NextResponse.json(
        { error: 'Custom design emails are not configured yet. Please WhatsApp us instead.' },
        { status: 503 }
      );
    }
    if (err instanceof EmailDeliveryError) {
      console.error('[custom-designs] Email delivery failed:', err.message);
      return NextResponse.json(
        { error: 'Could not email your idea right now. Please try again in a moment.' },
        { status: 502 }
      );
    }
    console.error('[custom-designs] Unexpected error:', err);
    return NextResponse.json(
      { error: 'Could not send your idea right now. Please try again.' },
      { status: 500 }
    );
  }
}
