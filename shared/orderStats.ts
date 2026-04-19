/**
 * Pure-function statistics over orders. No I/O, no mocks, no dates from side
 * effects — the caller injects `now` so tests stay deterministic across
 * midnight / DST / timezones.
 *
 * Trend comparison is "same-day-last-week" by design: gastronomy is weekly
 * cyclical (Friday is not Monday). Comparing today to yesterday would flash
 * false alarms every Monday morning.
 */

export interface OrderForStats {
  createdAt: string; // ISO timestamp
  status: string;    // 'delivered' | 'cancelled' | 'pending' | …
  total: number;     // cents
  customerPhone: string;
}

export interface OrderStatsPeriod {
  revenue: number;
  orderCount: number;
  uniqueCustomers: number;
}

export interface OrderStats {
  today: OrderStatsPeriod;
  sameDayLastWeek: OrderStatsPeriod;
  last7DaysRevenue: number[];   // length 7, index 0 = oldest, index 6 = today
  last7DaysCustomers: number[]; // length 7, same ordering
}

const DAY_MS = 86_400_000;

/** Start-of-day (00:00:00.000) in the caller's local time for a given date. */
function startOfDay(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

function sameLocalDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

function emptyPeriod(): OrderStatsPeriod {
  return { revenue: 0, orderCount: 0, uniqueCustomers: 0 };
}

function aggregateFor(orders: OrderForStats[], when: Date): OrderStatsPeriod {
  const phones = new Set<string>();
  let revenue = 0;
  let count = 0;
  for (const order of orders) {
    if (order.status === 'cancelled') continue;
    const ts = new Date(order.createdAt);
    if (!sameLocalDay(ts, when)) continue;
    revenue += Number(order.total);
    count += 1;
    phones.add(order.customerPhone);
  }
  return { revenue, orderCount: count, uniqueCustomers: phones.size };
}

export function computeOrderStats(
  orders: OrderForStats[],
  now: Date = new Date()
): OrderStats {
  const todayStart = startOfDay(now);
  const sameDayLastWeekStart = new Date(todayStart.getTime() - 7 * DAY_MS);

  const today = aggregateFor(orders, todayStart);
  const sameDayLastWeek = aggregateFor(orders, sameDayLastWeekStart);

  const last7DaysRevenue = Array<number>(7).fill(0);
  const last7DaysCustomers = Array<number>(7).fill(0);

  // Bucket orders into the 7-day window. Index 0 = six days ago, Index 6 = today.
  for (const order of orders) {
    if (order.status === 'cancelled') continue;
    const ts = new Date(order.createdAt);
    const dayStart = startOfDay(ts);
    const daysBack = Math.round((todayStart.getTime() - dayStart.getTime()) / DAY_MS);
    if (daysBack < 0 || daysBack > 6) continue;
    const slot = 6 - daysBack;
    last7DaysRevenue[slot] += Number(order.total);
  }

  // Separate pass for unique-customer-per-day counting.
  const perDayPhones: Array<Set<string>> = Array.from({ length: 7 }, () => new Set<string>());
  for (const order of orders) {
    if (order.status === 'cancelled') continue;
    const ts = new Date(order.createdAt);
    const dayStart = startOfDay(ts);
    const daysBack = Math.round((todayStart.getTime() - dayStart.getTime()) / DAY_MS);
    if (daysBack < 0 || daysBack > 6) continue;
    perDayPhones[6 - daysBack].add(order.customerPhone);
  }
  for (let i = 0; i < 7; i++) {
    last7DaysCustomers[i] = perDayPhones[i].size;
  }

  return {
    today: orders.length === 0 ? emptyPeriod() : today,
    sameDayLastWeek,
    last7DaysRevenue,
    last7DaysCustomers,
  };
}

export interface StatCardTrend {
  value: number;
  label: string;
  direction: 'up' | 'down' | 'flat';
}

/**
 * Produces a trend object suitable for <StatCard trend={...}>. Flat threshold
 * of <1 % suppresses visual noise from rounding.
 */
export function computeTrend(
  current: number,
  previous: number,
  label = 'vs. letzte Woche'
): StatCardTrend {
  if (previous === 0 && current === 0) return { value: 0, label, direction: 'flat' };
  if (previous === 0) return { value: 100, label, direction: 'up' };
  const delta = ((current - previous) / previous) * 100;
  const absolute = Math.abs(delta);
  if (absolute < 1) return { value: 0, label, direction: 'flat' };
  return {
    value: Math.round(absolute * 10) / 10,
    label,
    direction: delta > 0 ? 'up' : 'down',
  };
}
