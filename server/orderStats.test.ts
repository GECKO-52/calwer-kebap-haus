import { describe, it, expect } from 'vitest';
import {
  computeOrderStats,
  type OrderForStats,
} from '../shared/orderStats';

// Deterministic "now" so tests are stable across midnight boundaries.
const NOW = new Date('2026-04-20T15:00:00.000Z');
const DAY_MS = 86_400_000;

function o(overrides: Partial<OrderForStats> & { createdAt: string }): OrderForStats {
  return {
    createdAt: overrides.createdAt,
    status: overrides.status ?? 'delivered',
    total: overrides.total ?? 1000,
    customerPhone: overrides.customerPhone ?? '+49000',
  };
}

describe('computeOrderStats — pure function', () => {
  it('leeres Orders-Array → alle Werte 0, Sparkline-Arrays sind 7 Nullen', () => {
    const stats = computeOrderStats([], NOW);
    expect(stats.today).toEqual({ revenue: 0, orderCount: 0, uniqueCustomers: 0 });
    expect(stats.sameDayLastWeek).toEqual({ revenue: 0, orderCount: 0, uniqueCustomers: 0 });
    expect(stats.last7DaysRevenue).toEqual([0, 0, 0, 0, 0, 0, 0]);
    expect(stats.last7DaysCustomers).toEqual([0, 0, 0, 0, 0, 0, 0]);
  });

  it('nur heutige Orders → today berechnet, sameDayLastWeek bleibt 0', () => {
    const todayIso = NOW.toISOString();
    const orders = [
      o({ createdAt: todayIso, total: 850, customerPhone: '+49111' }),
      o({ createdAt: todayIso, total: 1200, customerPhone: '+49222' }),
      o({ createdAt: todayIso, total: 900, customerPhone: '+49111' }), // same phone → not unique
    ];

    const stats = computeOrderStats(orders, NOW);

    expect(stats.today.revenue).toBe(2950);
    expect(stats.today.orderCount).toBe(3);
    expect(stats.today.uniqueCustomers).toBe(2);
    expect(stats.sameDayLastWeek).toEqual({ revenue: 0, orderCount: 0, uniqueCustomers: 0 });
  });

  it('Orders von heute und vor genau 7 Tagen → beide Zeiträume korrekt', () => {
    const today = NOW.toISOString();
    const sevenDaysAgo = new Date(NOW.getTime() - 7 * DAY_MS).toISOString();
    const orders = [
      o({ createdAt: today, total: 2000, customerPhone: '+49A' }),
      o({ createdAt: sevenDaysAgo, total: 1500, customerPhone: '+49B' }),
      o({ createdAt: sevenDaysAgo, total: 500, customerPhone: '+49C' }),
    ];

    const stats = computeOrderStats(orders, NOW);

    expect(stats.today.revenue).toBe(2000);
    expect(stats.today.orderCount).toBe(1);
    expect(stats.sameDayLastWeek.revenue).toBe(2000);
    expect(stats.sameDayLastWeek.orderCount).toBe(2);
    expect(stats.sameDayLastWeek.uniqueCustomers).toBe(2);
  });

  it('Stornierte Orders werden aus Umsatz UND Zähler UND Sparkline ausgeschlossen', () => {
    const today = NOW.toISOString();
    const orders = [
      o({ createdAt: today, total: 1000, status: 'delivered', customerPhone: '+49A' }),
      o({ createdAt: today, total: 9999, status: 'cancelled', customerPhone: '+49B' }),
    ];

    const stats = computeOrderStats(orders, NOW);

    expect(stats.today.revenue).toBe(1000);
    expect(stats.today.orderCount).toBe(1);
    expect(stats.today.uniqueCustomers).toBe(1);
    // Sparkline für heute (letzter Index) darf stornierten Umsatz nicht enthalten
    expect(stats.last7DaysRevenue[6]).toBe(1000);
  });

  it('Sparkline-Array hat exakt 7 Einträge, älteste links (Index 0), heute rechts (Index 6)', () => {
    // one order per day, decreasing revenue over 7 days
    const orders = Array.from({ length: 7 }, (_, i) =>
      o({
        createdAt: new Date(NOW.getTime() - (6 - i) * DAY_MS).toISOString(),
        total: 1000 + i * 100, // Day -6: 1000, Day -5: 1100, ..., Today: 1600
        customerPhone: `+49p${i}`,
      })
    );

    const stats = computeOrderStats(orders, NOW);

    expect(stats.last7DaysRevenue).toHaveLength(7);
    expect(stats.last7DaysCustomers).toHaveLength(7);
    expect(stats.last7DaysRevenue[0]).toBe(1000); // oldest, 6 days ago
    expect(stats.last7DaysRevenue[6]).toBe(1600); // today
    expect(stats.last7DaysCustomers[0]).toBe(1);
    expect(stats.last7DaysCustomers[6]).toBe(1);
  });
});
