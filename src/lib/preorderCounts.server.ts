import { randomBytes } from 'node:crypto';
import { kvClaim, kvDelete, kvGet, kvList, kvSet } from './kv.server';
import { listProducts } from './products.server';
import type { Order } from './types';

const COUNT_STORE = 'preorder-counts';
const CLAIM_STORE = 'preorder-counted';
const MANUAL_LOG_STORE = 'preorder-manual-log';

export type ManualPreorderSource = 'whatsapp' | 'offline' | 'wholesale';

export interface PreorderCounterRecord {
  productId: string;
  /** Real units incremented when a website order is paid/confirmed. */
  realUnits: number;
  /** Number of distinct paid/confirmed website orders containing this product. */
  orderCount: number;
  /** Genuine units logged manually via admin (WhatsApp / offline / wholesale). */
  manualUnits?: number;
  /** Number of manual pre-order entries recorded for this product. */
  manualOrderCount?: number;
  updatedAt: string;
}

export interface ManualPreorderEntry {
  id: string;
  productId: string;
  productTitle: string;
  units: number;
  source: ManualPreorderSource;
  customerName?: string;
  note?: string;
  recordedAt: string;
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

export interface AdminProductPreorderRow {
  productId: string;
  editionNumber?: string;
  title: string;
  editionSize: number;
  realUnits: number;
  realOrders: number;
  manualUnits: number;
  manualOrders: number;
  totalUnits: number;
  remaining: number;
}

export interface AdminPreorderOverview {
  totals: {
    realUnits: number;
    realOrders: number;
    manualUnits: number;
    manualOrders: number;
    totalUnits: number;
    totalOrders: number;
    totalCapacity: number;
    totalRemaining: number;
  };
  products: AdminProductPreorderRow[];
  entries: ManualPreorderEntry[];
}

async function ensureCounter(productId: string): Promise<PreorderCounterRecord> {
  const existing = await kvGet<PreorderCounterRecord>(COUNT_STORE, productId);
  if (existing) {
    return {
      productId,
      realUnits: Math.max(0, Number(existing.realUnits) || 0),
      orderCount: Math.max(0, Number(existing.orderCount) || 0),
      manualUnits: Math.max(0, Number(existing.manualUnits) || 0),
      manualOrderCount: Math.max(0, Number(existing.manualOrderCount) || 0),
      updatedAt: existing.updatedAt || new Date().toISOString()
    };
  }
  const fresh: PreorderCounterRecord = {
    productId,
    realUnits: 0,
    orderCount: 0,
    manualUnits: 0,
    manualOrderCount: 0,
    updatedAt: new Date().toISOString()
  };
  await kvSet(COUNT_STORE, productId, fresh);
  return fresh;
}

/**
 * Increments the persistent DB counter for each product in a real, paid website order.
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
      ...current,
      realUnits: current.realUnits + qty,
      orderCount: current.orderCount + 1,
      updatedAt: now
    };
    await kvSet(COUNT_STORE, productId, next);
  }
}

/**
 * Logs a genuine offline, WhatsApp, or wholesale pre-order into the persistent DB store
 * and increments manualUnits / manualOrderCount on the product counter.
 */
export async function addManualPreorder(input: {
  productId: string;
  units: number;
  source: ManualPreorderSource;
  customerName?: string;
  note?: string;
}): Promise<ManualPreorderEntry> {
  const products = await listProducts();
  const product = products.find((p) => p.id === input.productId);
  if (!product) throw new Error('Product not found');

  const units = Math.floor(Number(input.units));
  const editionSize = product.editionSize ?? 500;
  if (!(units >= 1 && units <= editionSize)) {
    throw new Error(`Units must be between 1 and ${editionSize}`);
  }

  const validSources: ManualPreorderSource[] = ['whatsapp', 'offline', 'wholesale'];
  if (!validSources.includes(input.source)) {
    throw new Error('Choose a valid order source');
  }

  const now = new Date().toISOString();
  const entry: ManualPreorderEntry = {
    id: `man-${Date.now().toString(36)}-${randomBytes(3).toString('hex')}`,
    productId: product.id,
    productTitle: product.title,
    units,
    source: input.source,
    customerName: input.customerName?.trim().slice(0, 80) || undefined,
    note: input.note?.trim().slice(0, 200) || undefined,
    recordedAt: now
  };

  await kvSet(MANUAL_LOG_STORE, entry.id, entry);

  const current = await ensureCounter(product.id);
  const next: PreorderCounterRecord = {
    ...current,
    manualUnits: (current.manualUnits || 0) + units,
    manualOrderCount: (current.manualOrderCount || 0) + 1,
    updatedAt: now
  };
  await kvSet(COUNT_STORE, product.id, next);

  return entry;
}

/**
 * Removes a manually logged pre-order entry (e.g. entered by mistake) and adjusts the counter.
 */
export async function deleteManualPreorder(entryId: string): Promise<boolean> {
  const entry = await kvGet<ManualPreorderEntry>(MANUAL_LOG_STORE, entryId);
  if (!entry) return false;

  await kvDelete(MANUAL_LOG_STORE, entryId);
  const current = await ensureCounter(entry.productId);
  const next: PreorderCounterRecord = {
    ...current,
    manualUnits: Math.max(0, (current.manualUnits || 0) - entry.units),
    manualOrderCount: Math.max(0, (current.manualOrderCount || 0) - 1),
    updatedAt: new Date().toISOString()
  };
  await kvSet(COUNT_STORE, entry.productId, next);
  return true;
}

export async function listManualPreorders(): Promise<ManualPreorderEntry[]> {
  return (await kvList<ManualPreorderEntry>(MANUAL_LOG_STORE)).sort((a, b) =>
    b.recordedAt.localeCompare(a.recordedAt)
  );
}

/**
 * Reads persisted pre-order counts (website paid + genuine logged offline/WhatsApp/wholesale)
 * for every product in the catalog.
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
      const units = record.realUnits + (record.manualUnits || 0);
      const buyers = record.orderCount + (record.manualOrderCount || 0);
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

/**
 * Admin overview showing website paid counts separately from logged offline/WhatsApp/wholesale entries.
 */
export async function getAdminPreorderOverview(): Promise<AdminPreorderOverview> {
  const [catalog, entries] = await Promise.all([listProducts(), listManualPreorders()]);
  const rows: AdminProductPreorderRow[] = await Promise.all(
    catalog.map(async (p) => {
      const record = await ensureCounter(p.id);
      const editionSize = p.editionSize ?? 500;
      const manualUnits = record.manualUnits || 0;
      const manualOrders = record.manualOrderCount || 0;
      const totalUnits = record.realUnits + manualUnits;
      return {
        productId: p.id,
        editionNumber: p.editionNumber,
        title: p.title,
        editionSize,
        realUnits: record.realUnits,
        realOrders: record.orderCount,
        manualUnits,
        manualOrders,
        totalUnits,
        remaining: Math.max(0, editionSize - totalUnits)
      };
    })
  );

  const totals = rows.reduce(
    (acc, r) => ({
      realUnits: acc.realUnits + r.realUnits,
      realOrders: acc.realOrders + r.realOrders,
      manualUnits: acc.manualUnits + r.manualUnits,
      manualOrders: acc.manualOrders + r.manualOrders,
      totalUnits: acc.totalUnits + r.totalUnits,
      totalOrders: acc.totalOrders + r.realOrders + r.manualOrders,
      totalCapacity: acc.totalCapacity + r.editionSize,
      totalRemaining: acc.totalRemaining + r.remaining
    }),
    {
      realUnits: 0,
      realOrders: 0,
      manualUnits: 0,
      manualOrders: 0,
      totalUnits: 0,
      totalOrders: 0,
      totalCapacity: 0,
      totalRemaining: 0
    }
  );

  return { totals, products: rows, entries };
}
