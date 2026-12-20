import type { Order, FulfillmentStatus, PaymentStatus } from '@/lib/types';

export const FULFILLMENT_FLOW: FulfillmentStatus[] = ['Processing', 'Packing', 'Quality Check', 'Dispatched', 'Delivered'];
export const LOW_STOCK_THRESHOLD = 3;

/** Admin figures are shown in INR. */
export function inr(amount: number, compact = false) {
  if (compact && amount >= 100000) return `₹${(amount / 100000).toFixed(amount >= 1000000 ? 1 : 2)}L`;
  if (compact && amount >= 1000) return `₹${(amount / 1000).toFixed(1)}k`;
  return `₹${Math.round(amount).toLocaleString('en-IN')}`;
}

export function formatDateTime(iso?: string) {
  if (!iso) return '—';
  return new Date(iso).toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

export function orderTime(o: Order) {
  // Orders created before `createdAt` existed only carry a display date
  return new Date(o.createdAt || o.date).getTime();
}

/** An order counts as a sale once it is paid, or confirmed as COD, and has not been cancelled or refunded. */
export function isSale(o: Order) {
  if (o.fulfillmentStatus === 'Cancelled' || o.paymentStatus === 'Refunded' || o.paymentStatus === 'Failed') return false;
  return o.paymentStatus === 'Paid' || o.paymentMethod === 'COD';
}

export function itemCount(o: Order) {
  return o.items.reduce((s, i) => s + i.quantity, 0);
}

export type Tone = 'good' | 'warning' | 'critical' | 'neutral' | 'info';

export function paymentTone(status: PaymentStatus): Tone {
  return status === 'Paid' ? 'good' : status === 'Pending' ? 'warning' : status === 'Failed' ? 'critical' : 'neutral';
}

export function fulfillmentTone(status: FulfillmentStatus): Tone {
  if (status === 'Delivered') return 'good';
  if (status === 'Cancelled') return 'critical';
  if (status === 'Dispatched') return 'info';
  return 'warning';
}

export function paymentLabel(o: Order) {
  if (o.paymentMethod === 'COD' && o.paymentStatus === 'Pending') return 'COD · Due';
  return o.paymentStatus;
}

export interface AddressLike {
  street?: string;
  apartment?: string;
  city?: string;
  state?: string;
  pincode?: string;
  country?: string;
}

/** Formats non-empty address parts as display lines (never renders stray commas). */
export function formatAddressLines(addr?: AddressLike | null): string[] {
  if (!addr) return [];
  const line1 = [addr.street, addr.apartment].filter(Boolean).join(', ');
  const cityState = [addr.city, addr.state].filter(Boolean).join(', ');
  const line2 = [cityState, addr.pincode].filter(Boolean).join(' ').trim();
  const hasCore = Boolean(line1 || line2);
  if (!hasCore) return [];
  return [line1, line2, addr.country].filter((s): s is string => Boolean(s));
}

/** Compact single-line address summary for table cells. */
export function formatAddressOneLine(addr?: AddressLike | null): string {
  if (!addr) return '';
  return [addr.street, addr.apartment, addr.city, addr.state, addr.pincode].filter(Boolean).join(', ');
}

export type DatePreset = 'today' | 'week' | 'month' | 'custom';

export interface DateRangeValue {
  preset: DatePreset;
  /** YYYY-MM-DD in local time, used when preset === 'custom' */
  from: string;
  /** YYYY-MM-DD in local time, used when preset === 'custom' */
  to: string;
}

export interface ResolvedDateRange {
  preset: DatePreset;
  start: number;
  end: number;
  prevStart: number;
  prevEnd: number;
  days: number;
  isSingleDay: boolean;
  label: string;
  comparisonLabel: string;
  from: string;
  to: string;
}

/** Local YYYY-MM-DD key so IST/local-midnight buckets never shift to the previous UTC day. */
export function toLocalDateKey(input: number | Date): string {
  const d = typeof input === 'number' ? new Date(input) : input;
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function parseLocalDate(ymd: string, endOfDay = false): number {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(ymd.trim());
  if (!m) {
    const fallback = new Date();
    if (endOfDay) fallback.setHours(23, 59, 59, 999);
    else fallback.setHours(0, 0, 0, 0);
    return fallback.getTime();
  }
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  if (endOfDay) d.setHours(23, 59, 59, 999);
  else d.setHours(0, 0, 0, 0);
  return d.getTime();
}

export function defaultDateRange(preset: DatePreset = 'month'): DateRangeValue {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const to = toLocalDateKey(today);
  const fromDate = new Date(today);
  if (preset === 'week') fromDate.setDate(fromDate.getDate() - 6);
  else if (preset === 'month') fromDate.setDate(fromDate.getDate() - 29);
  return { preset, from: toLocalDateKey(fromDate), to };
}

function fmtShortDay(ms: number): string {
  return new Date(ms).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

export function resolveDateRange(value: DateRangeValue): ResolvedDateRange {
  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0).getTime();
  const todayEnd = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999).getTime();

  let start = todayStart;
  let end = todayEnd;
  let label = 'Today';
  let comparisonLabel = 'vs yesterday';

  if (value.preset === 'today') {
    start = todayStart;
    end = todayEnd;
    label = `Today (${fmtShortDay(start)})`;
    comparisonLabel = 'vs yesterday';
  } else if (value.preset === 'week') {
    const d = new Date(todayStart);
    d.setDate(d.getDate() - 6);
    start = d.getTime();
    end = todayEnd;
    label = 'Last 7 days';
    comparisonLabel = 'vs previous 7d';
  } else if (value.preset === 'month') {
    const d = new Date(todayStart);
    d.setDate(d.getDate() - 29);
    start = d.getTime();
    end = todayEnd;
    label = 'Last 30 days';
    comparisonLabel = 'vs previous 30d';
  } else {
    const rawFrom = parseLocalDate(value.from || toLocalDateKey(todayStart), false);
    const rawTo = parseLocalDate(value.to || toLocalDateKey(todayEnd), true);
    start = Math.min(rawFrom, rawTo);
    const endDayDate = new Date(Math.max(rawFrom, rawTo));
    endDayDate.setHours(23, 59, 59, 999);
    end = endDayDate.getTime();
    const startDay = toLocalDateKey(start);
    const endDay = toLocalDateKey(end);
    label = startDay === endDay ? fmtShortDay(start) : `${fmtShortDay(start)} – ${fmtShortDay(end)}`;
  }

  const spanMs = end - start + 1;
  const days = Math.max(1, Math.round(spanMs / 86400000));
  const prevEnd = start - 1;
  const prevStart = prevEnd - spanMs + 1;
  if (value.preset === 'custom') {
    comparisonLabel = days === 1 ? 'vs previous day' : `vs previous ${days}d`;
  }

  return {
    preset: value.preset,
    start,
    end,
    prevStart,
    prevEnd,
    days,
    isSingleDay: days === 1,
    label,
    comparisonLabel,
    from: toLocalDateKey(start),
    to: toLocalDateKey(end)
  };
}

export function inDateRange(timestampMs: number | undefined | null, start: number, end: number): boolean {
  if (timestampMs == null || !Number.isFinite(timestampMs)) return false;
  return timestampMs >= start && timestampMs <= end;
}

export function filterOrdersByRange(orders: Order[], start: number, end: number): Order[] {
  return orders.filter((o) => inDateRange(orderTime(o), start, end));
}

export function filterByDays(orders: Order[], days: number, offsetDays = 0) {
  const end = Date.now() - offsetDays * 86400000;
  const start = end - days * 86400000;
  return orders.filter((o) => {
    const t = orderTime(o);
    return t > start && t <= end;
  });
}

export interface DayPoint {
  key: string;
  label: string;
  revenue: number;
  orders: number;
}

export function salesByDay(orders: Order[], days: number): DayPoint[] {
  const buckets = new Map<string, DayPoint>();
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(today.getTime() - i * 86400000);
    const key = toLocalDateKey(d);
    buckets.set(key, { key, label: d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }), revenue: 0, orders: 0 });
  }
  for (const o of orders) {
    if (!isSale(o)) continue;
    const b = buckets.get(toLocalDateKey(orderTime(o)));
    if (b) {
      b.revenue += o.total;
      b.orders += 1;
    }
  }
  return [...buckets.values()];
}

/** Hourly series for single-day ranges, local-date daily series for multi-day ranges. */
export function salesSeries(orders: Order[], range: ResolvedDateRange): DayPoint[] {
  if (range.isSingleDay) {
    const buckets: DayPoint[] = Array.from({ length: 24 }, (_, h) => ({
      key: `${range.from}T${String(h).padStart(2, '0')}`,
      label: `${String(h).padStart(2, '0')}:00`,
      revenue: 0,
      orders: 0
    }));
    for (const o of orders) {
      const t = orderTime(o);
      if (!isSale(o) || !inDateRange(t, range.start, range.end)) continue;
      const h = new Date(t).getHours();
      buckets[h].revenue += o.total;
      buckets[h].orders += 1;
    }
    return buckets;
  }

  const buckets = new Map<string, DayPoint>();
  const cursor = new Date(range.start);
  cursor.setHours(0, 0, 0, 0);
  const maxDays = 366;
  let count = 0;
  while (cursor.getTime() <= range.end && count < maxDays) {
    const key = toLocalDateKey(cursor);
    buckets.set(key, {
      key,
      label: cursor.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }),
      revenue: 0,
      orders: 0
    });
    cursor.setDate(cursor.getDate() + 1);
    count += 1;
  }
  for (const o of orders) {
    const t = orderTime(o);
    if (!isSale(o) || !inDateRange(t, range.start, range.end)) continue;
    const b = buckets.get(toLocalDateKey(t));
    if (b) {
      b.revenue += o.total;
      b.orders += 1;
    }
  }
  return [...buckets.values()];
}

export function groupSum<T>(rows: T[], key: (r: T) => string, value: (r: T) => number) {
  const map = new Map<string, number>();
  for (const r of rows) map.set(key(r), (map.get(key(r)) || 0) + value(r));
  return [...map.entries()].map(([label, v]) => ({ label, value: v })).sort((a, b) => b.value - a.value);
}

export function pctChange(current: number, previous: number) {
  if (!previous) return null;
  return ((current - previous) / previous) * 100;
}

export function downloadCsv(filename: string, rows: (string | number)[][]) {
  const csv = rows.map((r) => r.map((c) => `"${String(c ?? '').replace(/"/g, '""')}"`).join(',')).join('\n');
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

/** Customers who bought in the last `days` and had also bought before that window. */
export function returningCustomers(orders: Order[], days: number) {
  const start = Date.now() - days * 86400000;
  const before = new Set(orders.filter((o) => isSale(o) && orderTime(o) <= start).map((o) => o.customerEmail.toLowerCase()));
  const during = new Set(orders.filter((o) => isSale(o) && orderTime(o) > start).map((o) => o.customerEmail.toLowerCase()));
  return [...during].filter((c) => before.has(c)).length;
}

/** Customers who bought in `[start, end]` and had also bought before `start`. */
export function returningCustomersInRange(orders: Order[], start: number, end: number) {
  const before = new Set(orders.filter((o) => isSale(o) && orderTime(o) < start).map((o) => o.customerEmail.toLowerCase()));
  const during = new Set(orders.filter((o) => isSale(o) && inDateRange(orderTime(o), start, end)).map((o) => o.customerEmail.toLowerCase()));
  return [...during].filter((c) => before.has(c)).length;
}
