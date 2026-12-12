import { NextResponse } from 'next/server';
import { DelhiveryError, trackDelhiveryShipment } from '@/lib/shipping/delhivery.server';

export const runtime = 'nodejs';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const waybill = searchParams.get('waybill')?.trim() || '';
  if (!waybill) {
    return NextResponse.json({ error: 'Missing waybill parameter' }, { status: 400 });
  }

  try {
    const tracking = await trackDelhiveryShipment(waybill);
    return NextResponse.json({ tracking });
  } catch (err) {
    const status = err instanceof DelhiveryError ? err.status : 502;
    const message = err instanceof Error ? err.message : 'Unable to fetch tracking';
    return NextResponse.json({ error: message }, { status });
  }
}
