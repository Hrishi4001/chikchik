import { kvClaim, kvGet, kvSet } from './kv.server';
import { listProducts } from './products.server';
import type { Order } from './types';

const COUNT_STORE = 'preorder-counts';
const CLAIM_STORE = 'preorder-counted';

export interface PreorderCounterRecord {
  productId: string;
  /** Real units incremented when an order is paid/confirmed. */
  realUnits: number;
  /** Number of distinct paid/confirmed orders containing this product. */
  orderCount: number;
  updatedAt: string;
}

export interface ProductPreorderSummary {
  units: number;
  buyers: number;
  editionSize: number;
  remaining: number;
}

export interface PreorderCountsResult {
  totalOrders: number;
  totalUnits: number;
  byProduct: Record<string, ProductPreorderSummary>;
}

async function ensureCounter(productId: string): Promise<PreorderCounterRecord> {
  const existing = await kvGet<PreorderCounterRecord>(COUNT_STORE, productId);
  if (existing) return existing;
  const fresh: PreorderCounterRecord = {
    productId,
    realUnits: 0,
    orderCount: 0,
    updatedAt: new Date().toISOString()
  };
  await kvSet(COUNT_STORE, productId, fresh);
  return fresh;
}

/**
 * Increments the persistent DB counter for each product in a real, paid/confirmed order.
 * Uses a once-only kvClaim lock keyed by order.id so duplicate webhooks never double-count.
 */
export async function recordPreorderForOrder(order: Order): Promise<void> {
  if (!order?.id || !Array.isArray(order.items) || order.items.length === 0) return;
  if (order.fulfillmentStatus === 'Cancelled') return;

  const claimed = await kvClaim(CLAIM_STORE, order.id, {
    orderId: order.id,
    at: new Date().toISOString()
  });
  if (!claimed) return;

  const qtyByProduct = new Map<string, number>();
  for (const item of order.items) {
    const qty = Math.max(0, Math.floor(Number(item.quantity) || 0));
    if (!qty || !item.productId) continue;
    qtyByProduct.set(item.productId, (qtyByProduct.get(item.productId) || 0) + qty);
  }

  const now = new Date().toISOString();
  for (const [productId, qty] of qtyByProduct.entries()) {
    const current = await ensureCounter(productId);
    const next: PreorderCounterRecord = {
      productId,
      realUnits: Math.max(0, Number(current.realUnits) || 0) + qty,
      orderCount: Math.max(0, Number(current.orderCount) || 0) + 1,
      updatedAt: now
    };
    await kvSet(COUNT_STORE, productId, next);
  }
}

/**
 * Reads persisted pre-order counts for every product in the catalog.
 * Automatically creates a 0-initialized counter record for any product missing from the DB.
 */
export async function getAllPreorderCounts(): Promise<PreorderCountsResult> {
  const products = await listProducts();
  const byProduct: Record<string, ProductPreorderSummary> = {};
  let totalOrders = 0;
  let totalUnits = 0;

  await Promise.all(
    products.map(async (p) => {
      const record = await ensureCounter(p.id);
      const editionSize = p.editionSize ?? 500;
      const units = Math.max(0, Number(record.realUnits) || 0);
      const buyers = Math.max(0, Number(record.orderCount) || 0);
      totalUnits += units;
      totalOrders += buyers;
      byProduct[p.id] = {
        units,
        buyers,
        editionSize,
        remaining: Math.max(0, editionSize - units)
      };
    })
  );

  return { totalOrders, totalUnits, byProduct };
}
