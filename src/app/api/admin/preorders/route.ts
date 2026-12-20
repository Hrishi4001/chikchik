import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { SESSION_COOKIE, verifySessionToken } from '@/lib/auth';
import {
  addManualPreorder,
  deleteManualPreorder,
  getAdminPreorderOverview,
  type ManualPreorderSource
} from '@/lib/preorderCounts.server';

export const runtime = 'nodejs';

async function isAdmin() {
  return verifySessionToken((await cookies()).get(SESSION_COOKIE)?.value);
}

export async function GET() {
  if (!(await isAdmin())) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  return NextResponse.json(await getAdminPreorderOverview());
}

export async function POST(req: Request) {
  if (!(await isAdmin())) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  try {
    const body = (await req.json()) as {
      productId?: string;
      units?: number;
      source?: ManualPreorderSource;
      customerName?: string;
      note?: string;
    };
    const entry = await addManualPreorder({
      productId: String(body.productId || ''),
      units: Number(body.units),
      source: body.source as ManualPreorderSource,
      customerName: typeof body.customerName === 'string' ? body.customerName : undefined,
      note: typeof body.note === 'string' ? body.note : undefined
    });
    const overview = await getAdminPreorderOverview();
    return NextResponse.json({ entry, ...overview }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to log pre-order' },
      { status: 400 }
    );
  }
}

export async function DELETE(req: Request) {
  if (!(await isAdmin())) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const { searchParams } = new URL(req.url);
  const id = searchParams.get('id')?.trim() || '';
  if (!id) {
    return NextResponse.json({ error: 'Missing entry id' }, { status: 400 });
  }
  const removed = await deleteManualPreorder(id);
  if (!removed) {
    return NextResponse.json({ error: 'Entry not found' }, { status: 404 });
  }
  return NextResponse.json(await getAdminPreorderOverview());
}
