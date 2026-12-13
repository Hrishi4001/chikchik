import { NextResponse } from 'next/server';
import { EXPRESS_SHIPPING_FEE, STANDARD_SHIPPING_FEE } from '@/lib/cartRewards';
import { findOrderByGatewayId, listOrders } from '@/lib/orders.server';
import { checkDelhiveryServiceability } from '@/lib/shipping/delhivery.server';

export const runtime = 'nodejs';

interface MagicAddressInput {
  id?: string;
  zipcode?: string;
  state_code?: string;
  country?: string;
}

interface MagicShippingInfoRequest {
  order_id?: string;
  razorpay_order_id?: string;
  email?: string;
  contact?: string;
  addresses?: MagicAddressInput[];
}

function isIndiaCountry(country?: string): boolean {
  if (!country) return true;
  const c = country.trim().toUpperCase();
  return c === 'IN' || c === 'IND' || c === 'INDIA';
}

function getCodFeePaise(): number {
  const raw = Number(process.env.MAGIC_COD_FEE_INR ?? '0');
  if (!Number.isFinite(raw) || raw <= 0) return 0;
  return Math.round(raw * 100);
}

/**
 * Razorpay Magic Checkout — Shipping Info API.
 * Dashboard → Magic Checkout → Shipping Setup → URL for shipping info:
 *   https://chikchik.club/api/magic/shipping-info
 *
 * Returns shipping serviceability, COD serviceability, shipping fee and COD fee
 * (all fees in paise) for each address in the request.
 */
export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as MagicShippingInfoRequest | null;
  if (!body || !Array.isArray(body.addresses)) {
    return NextResponse.json({ error: 'Invalid request: addresses array is required' }, { status: 400 });
  }

  const gatewayOrderId =
    (typeof body.razorpay_order_id === 'string' && body.razorpay_order_id.trim()) ||
    (typeof body.order_id === 'string' && body.order_id.trim()) ||
    '';

  let order = gatewayOrderId ? await findOrderByGatewayId(gatewayOrderId) : undefined;
  if (!order && typeof body.order_id === 'string' && body.order_id.trim()) {
    const receipt = body.order_id.trim();
    const orders = await listOrders();
    order = orders.find((o) => o.orderNumber === receipt || o.id === receipt);
  }

  const freeStandardShipping = order ? order.shippingFee === 0 : false;
  const standardFeePaise = freeStandardShipping ? 0 : STANDARD_SHIPPING_FEE * 100;
  const expressFeePaise = EXPRESS_SHIPPING_FEE * 100;
  const codFeePaise = getCodFeePaise();

  const addresses = await Promise.all(
    body.addresses.map(async (addr, index) => {
      const id = addr.id != null ? String(addr.id) : String(index);
      const zipcode = typeof addr.zipcode === 'string' ? addr.zipcode.trim() : '';
      const country = typeof addr.country === 'string' && addr.country.trim() ? addr.country.trim() : 'IN';

      if (!isIndiaCountry(country)) {
        return {
          id,
          zipcode,
          ...(addr.state_code ? { state_code: addr.state_code } : {}),
          country,
          shipping_methods: [
            {
              id: 'standard',
              name: 'Standard Delivery',
              description: 'Currently we only ship within India',
              serviceable: false,
              shipping_fee: 0,
              cod: false,
              cod_fee: 0
            }
          ]
        };
      }

      const svc = await checkDelhiveryServiceability(zipcode);
      const stateCode = addr.state_code || svc.stateCode;

      if (!svc.serviceable) {
        return {
          id,
          zipcode,
          ...(stateCode ? { state_code: stateCode } : {}),
          country,
          shipping_methods: [
            {
              id: 'standard',
              name: 'Standard Delivery',
              description: svc.remarks || 'Not serviceable at this pincode',
              serviceable: false,
              shipping_fee: 0,
              cod: false,
              cod_fee: 0
            }
          ]
        };
      }

      const stdDays = svc.days > 0 ? svc.days : 4;
      const expDays = svc.expressDays && svc.expressDays > 0 ? svc.expressDays : Math.max(1, stdDays - 1);
      const codAvailable = Boolean(svc.cod);

      return {
        id,
        zipcode,
        ...(stateCode ? { state_code: stateCode } : {}),
        country,
        shipping_methods: [
          {
            id: 'standard',
            name: 'Standard Delivery',
            description: freeStandardShipping
              ? `Free shipping · Delivery in ${stdDays} days`
              : `Delivery in ${stdDays} days`,
            serviceable: true,
            shipping_fee: standardFeePaise,
            cod: codAvailable,
            cod_fee: codAvailable ? codFeePaise : 0
          },
          {
            id: 'express',
            name: 'Express Delivery',
            description: `Priority delivery in ${expDays} ${expDays === 1 ? 'day' : 'days'}`,
            serviceable: true,
            shipping_fee: expressFeePaise,
            cod: false,
            cod_fee: 0
          }
        ]
      };
    })
  );

  return NextResponse.json({ addresses });
}
