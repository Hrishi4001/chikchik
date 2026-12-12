import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { SESSION_COOKIE, verifySessionToken } from '@/lib/auth';
import { getOrder, saveOrder } from '@/lib/orders.server';
import {
  DelhiveryError,
  cancelDelhiveryShipment,
  createDelhiveryShipment,
  getDelhiveryConfig,
  getDelhiveryLabelUrl,
  requestDelhiveryPickup,
  trackDelhiveryShipment
} from '@/lib/shipping/delhivery.server';
import type { FulfillmentStatus, Order } from '@/lib/types';

export const runtime = 'nodejs';

type ActionBody =
  | {
      action: 'ship';
      pickupLocation?: string;
      shippingMode?: 'Surface' | 'Express';
      weightGrams?: number;
      lengthCm?: number;
      widthCm?: number;
      heightCm?: number;
    }
  | { action: 'track' }
  | { action: 'label' }
  | { action: 'cancel' }
  | {
      action: 'pickup';
      pickupLocation?: string;
      pickupDate: string;
      pickupTime?: string;
      expectedPackageCount?: number;
    };

function mapDelhiveryStatusToFulfillment(status: string, current: FulfillmentStatus): FulfillmentStatus {
  const s = status.toLowerCase();
  if (s.includes('delivered') && !s.includes('undelivered')) return 'Delivered';
  if (s.includes('in transit') || s.includes('dispatched') || s.includes('pending') || s.includes('picked')) {
    return current === 'Delivered' ? 'Delivered' : 'Dispatched';
  }
  return current;
}

export async function POST(request: Request, ctx: RouteContext<'/api/admin/orders/[orderId]/delhivery'>) {
  if (!(await verifySessionToken((await cookies()).get(SESSION_COOKIE)?.value))) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { orderId } = await ctx.params;
  const order = await getOrder(orderId).catch(() => null);
  if (!order) {
    return NextResponse.json({ error: 'Order not found' }, { status: 404 });
  }

  let body: ActionBody;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  try {
    if (body.action === 'ship') {
      if (order.delhivery?.waybill && !order.delhivery.cancelledAt) {
        return NextResponse.json({ error: `Shipment already created (AWB ${order.delhivery.waybill})` }, { status: 409 });
      }
      const created = await createDelhiveryShipment(order, {
        pickupLocation: body.pickupLocation,
        shippingMode: body.shippingMode,
        weightGrams: body.weightGrams,
        lengthCm: body.lengthCm,
        widthCm: body.widthCm,
        heightCm: body.heightCm
      });

      const now = new Date().toISOString();
      const updated: Order = {
        ...order,
        courier: 'Delhivery',
        trackingNumber: created.waybill,
        fulfillmentStatus: order.fulfillmentStatus === 'Processing' ? 'Packing' : order.fulfillmentStatus,
        delhivery: {
          waybill: created.waybill,
          pickupLocation: created.pickupLocation,
          shippingMode: created.shippingMode,
          status: created.status,
          createdAt: now
        },
        history: [
          ...(order.history || []),
          {
            at: now,
            label: 'Delhivery shipment created',
            note: `AWB ${created.waybill} · ${created.shippingMode} · Pickup: ${created.pickupLocation}`
          }
        ]
      };
      await saveOrder(updated);
      return NextResponse.json({ order: updated, shipment: created });
    }

    if (body.action === 'track') {
      const waybill = order.delhivery?.waybill || order.trackingNumber;
      if (!waybill) {
        return NextResponse.json({ error: 'No tracking number on this order' }, { status: 400 });
      }
      const tracking = await trackDelhiveryShipment(waybill);
      const now = new Date().toISOString();
      const nextFulfillment = mapDelhiveryStatusToFulfillment(tracking.status, order.fulfillmentStatus);
      const statusChanged = nextFulfillment !== order.fulfillmentStatus;

      const updated: Order = {
        ...order,
        fulfillmentStatus: nextFulfillment,
        delhivery: {
          ...(order.delhivery || {
            waybill,
            pickupLocation: getDelhiveryConfig().pickupLocation,
            shippingMode: order.shippingMethod === 'express' ? 'Express' : 'Surface',
            createdAt: now
          }),
          waybill: tracking.waybill,
          status: tracking.status,
          statusLocation: tracking.statusLocation,
          statusDateTime: tracking.statusDateTime,
          expectedDeliveryDate: tracking.expectedDeliveryDate,
          lastTrackedAt: now,
          scans: tracking.scans
        },
        history: statusChanged
          ? [
              ...(order.history || []),
              {
                at: now,
                label: `Delhivery: ${tracking.status}`,
                note: [tracking.statusLocation, tracking.instructions].filter(Boolean).join(' · ') || undefined
              }
            ]
          : order.history
      };
      await saveOrder(updated);
      return NextResponse.json({ order: updated, tracking });
    }

    if (body.action === 'label') {
      const waybill = order.delhivery?.waybill || order.trackingNumber;
      if (!waybill) {
        return NextResponse.json({ error: 'No tracking number on this order' }, { status: 400 });
      }
      const label = await getDelhiveryLabelUrl(waybill);
      if (label.pdfUrl && order.delhivery) {
        const updated: Order = {
          ...order,
          delhivery: { ...order.delhivery, labelUrl: label.pdfUrl }
        };
        await saveOrder(updated);
        return NextResponse.json({ order: updated, pdfUrl: label.pdfUrl });
      }
      return NextResponse.json({ order, pdfUrl: label.pdfUrl, raw: label.raw });
    }

    if (body.action === 'cancel') {
      const waybill = order.delhivery?.waybill || order.trackingNumber;
      if (!waybill) {
        return NextResponse.json({ error: 'No Delhivery AWB to cancel' }, { status: 400 });
      }
      const res = await cancelDelhiveryShipment(waybill);
      const now = new Date().toISOString();
      const updated: Order = {
        ...order,
        delhivery: order.delhivery
          ? { ...order.delhivery, status: 'Cancelled', cancelledAt: now }
          : undefined,
        history: [
          ...(order.history || []),
          { at: now, label: 'Delhivery shipment cancelled', note: `AWB ${waybill}` }
        ]
      };
      await saveOrder(updated);
      return NextResponse.json({ order: updated, message: res.message });
    }

    if (body.action === 'pickup') {
      const pickupDate = body.pickupDate?.trim();
      if (!pickupDate || !/^\d{4}-\d{2}-\d{2}$/.test(pickupDate)) {
        return NextResponse.json({ error: 'Provide pickupDate in YYYY-MM-DD format' }, { status: 400 });
      }
      const pickupTime = body.pickupTime?.trim() || '14:00:00';
      const res = await requestDelhiveryPickup({
        pickupLocation: body.pickupLocation || order.delhivery?.pickupLocation,
        pickupDate,
        pickupTime,
        expectedPackageCount: body.expectedPackageCount || 1
      });
      const now = new Date().toISOString();
      const updated: Order = {
        ...order,
        delhivery: order.delhivery
          ? { ...order.delhivery, pickupId: res.pickupId || order.delhivery.pickupId, pickupDate }
          : undefined,
        history: [
          ...(order.history || []),
          {
            at: now,
            label: 'Delhivery pickup scheduled',
            note: [pickupDate, pickupTime, res.pickupId && `ID ${res.pickupId}`].filter(Boolean).join(' · ')
          }
        ]
      };
      await saveOrder(updated);
      return NextResponse.json({ order: updated, pickupId: res.pickupId, message: res.message });
    }

    return NextResponse.json({ error: 'Unknown Delhivery action' }, { status: 400 });
  } catch (err) {
    const status = err instanceof DelhiveryError ? err.status : 502;
    const message = err instanceof Error ? err.message : 'Delhivery request failed';
    return NextResponse.json({ error: message }, { status });
  }
}
