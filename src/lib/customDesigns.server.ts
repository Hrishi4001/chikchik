import { randomBytes } from 'node:crypto';
import sharp from 'sharp';
import { kvDelete, kvDeleteBytes, kvGet, kvGetBytes, kvList, kvSet, kvSetBytes } from './kv.server';

const RECORD_STORE = 'custom-designs';
const IMAGE_STORE = 'custom-design-images';

export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB
const MAX_DIMENSION = 1400;
const WEBP_QUALITY = 78;

export interface CustomDesignIdea {
  id: string;
  phone: string;
  email: string;
  idea?: string;
  imageKey: string;
  imageUrl: string;
  originalFileName: string;
  originalSize: number;
  compressedSize: number;
  createdAt: string;
}

export function normalisePhone(raw: string): string | null {
  const digits = raw.replace(/[^\d+]/g, '');
  const local = digits.replace(/^\+?91(?=\d{10}$)/, '').replace(/^0(?=\d{10}$)/, '');
  if (/^[6-9]\d{9}$/.test(local)) return `+91${local}`;
  if (/^\+\d{8,15}$/.test(digits)) return digits;
  return null;
}

export function normaliseEmail(raw: string): string | null {
  const email = raw.trim().toLowerCase();
  if (email.length > 254) return null;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return null;
  return email;
}

function safeSlug(s: string) {
  return (
    s
      .toLowerCase()
      .replace(/\.[^.]+$/, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 32) || 'design'
  );
}

export async function createCustomDesign(input: {
  phone: string;
  email: string;
  idea?: string;
  fileName: string;
  fileBuffer: Buffer;
}): Promise<CustomDesignIdea> {
  const compressed = await sharp(input.fileBuffer, { failOn: 'error' })
    .rotate() // respect EXIF orientation & strip metadata
    .resize({ width: MAX_DIMENSION, height: MAX_DIMENSION, fit: 'inside', withoutEnlargement: true })
    .webp({ quality: WEBP_QUALITY, effort: 4 })
    .toBuffer();

  const stamp = Date.now().toString(36);
  const rand = randomBytes(3).toString('hex');
  const id = `idea-${stamp}${rand}`;
  const imageKey = `${id}-${safeSlug(input.fileName)}`;

  const record: CustomDesignIdea = {
    id,
    phone: input.phone,
    email: input.email,
    idea: input.idea?.trim().slice(0, 500) || undefined,
    imageKey,
    imageUrl: `/api/admin/custom-designs/image/${imageKey}.webp`,
    originalFileName: input.fileName.slice(0, 140),
    originalSize: input.fileBuffer.byteLength,
    compressedSize: compressed.byteLength,
    createdAt: new Date().toISOString(),
  };

  await kvSetBytes(IMAGE_STORE, imageKey, compressed);
  await kvSet(RECORD_STORE, id, record);
  return record;
}

export async function listCustomDesigns(): Promise<CustomDesignIdea[]> {
  const items = await kvList<CustomDesignIdea>(RECORD_STORE);
  return items.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function getCustomDesignImage(key: string): Promise<Buffer | null> {
  if (!/^[A-Za-z0-9_-]{1,120}$/.test(key)) return null;
  return kvGetBytes(IMAGE_STORE, key);
}

export async function deleteCustomDesign(id: string): Promise<boolean> {
  const existing = await kvGet<CustomDesignIdea>(RECORD_STORE, id);
  if (!existing) return false;
  await kvDeleteBytes(IMAGE_STORE, existing.imageKey);
  await kvDelete(RECORD_STORE, id);
  return true;
}
