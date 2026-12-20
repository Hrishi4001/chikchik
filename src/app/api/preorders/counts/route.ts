import { NextResponse } from 'next/server';
import { getAllPreorderCounts, type PreorderCountsResult, type ProductPreorderSummary } from '@/lib/preorderCounts.server';

export const dynamic = 'force-dynamic';

export type PreorderProductCount = ProductPreorderSummary;
export type PreorderCountsResponse = PreorderCountsResult;

/**
 * Public aggregate pre-order counts read from the persistent DB counter store.
 * Incremented once per real paid order via recordPreorderForOrder().
 */
export async function GET() {
  try {
    const payload = await getAllPreorderCounts();
    return NextResponse.json(payload, {
      headers: {
        'Cache-Control': 'public, s-maxage=15, stale-while-revalidate=30'
      }
    });
  } catch (err) {
    console.error('Failed to read preorder counts', err);
    return NextResponse.json(
      { totalOrders: 0, totalUnits: 0, byProduct: {} } satisfies PreorderCountsResponse,
      { status: 200 }
    );
  }
}
