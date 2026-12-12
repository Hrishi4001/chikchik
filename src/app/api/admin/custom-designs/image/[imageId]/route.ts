import { cookies } from 'next/headers';
import { SESSION_COOKIE, verifySessionToken } from '@/lib/auth';
import { getCustomDesignImage } from '@/lib/customDesigns.server';

export const runtime = 'nodejs';

export async function GET(_request: Request, ctx: RouteContext<'/api/admin/custom-designs/image/[imageId]'>) {
  if (!(await verifySessionToken((await cookies()).get(SESSION_COOKIE)?.value))) {
    return new Response('Unauthorized', { status: 401 });
  }
  const { imageId } = await ctx.params;
  const key = imageId.replace(/\.webp$/, '');
  const bytes = await getCustomDesignImage(key);
  if (!bytes) return new Response('Not found', { status: 404 });
  return new Response(new Uint8Array(bytes), {
    headers: {
      'Content-Type': 'image/webp',
      'Cache-Control': 'private, max-age=31536000, immutable',
    },
  });
}
