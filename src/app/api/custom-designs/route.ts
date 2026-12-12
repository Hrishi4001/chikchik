import { NextResponse } from 'next/server';
import {
  createCustomDesign,
  MAX_UPLOAD_BYTES,
  normaliseEmail,
  normalisePhone,
} from '@/lib/customDesigns.server';

export const runtime = 'nodejs';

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

  try {
    const fileBuffer = Buffer.from(await file.arrayBuffer());
    if (fileBuffer.byteLength > MAX_UPLOAD_BYTES) {
      return NextResponse.json({ error: 'Image must be under 5 MB' }, { status: 400 });
    }

    const record = await createCustomDesign({
      phone,
      email,
      idea,
      fileName: file.name || 'design',
      fileBuffer,
    });

    return NextResponse.json({
      ok: true,
      id: record.id,
      originalSize: record.originalSize,
      compressedSize: record.compressedSize,
    });
  } catch {
    return NextResponse.json(
      { error: 'Unsupported image file. Please upload a JPG, PNG, or WebP image.' },
      { status: 400 }
    );
  }
}
