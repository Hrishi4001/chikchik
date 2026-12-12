import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { SESSION_COOKIE, verifySessionToken } from '@/lib/auth';
import { deleteCustomDesign } from '@/lib/customDesigns.server';

export const runtime = 'nodejs';

export async function DELETE(_request: Request, ctx: RouteContext<'/api/admin/custom-designs/[id]'>) {
  if (!(await verifySessionToken((await cookies()).get(SESSION_COOKIE)?.value))) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const { id } = await ctx.params;
  const deleted = await deleteCustomDesign(id);
  if (!deleted) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  return NextResponse.json({ ok: true });
}
