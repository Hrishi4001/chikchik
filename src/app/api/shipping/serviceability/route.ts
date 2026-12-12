import { NextResponse } from 'next/server';
import { checkDelhiveryServiceability } from '@/lib/shipping/delhivery.server';

export const runtime = 'nodejs';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const pincode = searchParams.get('pincode') || '';
  const result = await checkDelhiveryServiceability(pincode);
  return NextResponse.json(result);
}
