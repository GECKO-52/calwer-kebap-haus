import { describe, it, expect } from 'vitest';
import {
  getOrderStatusMeta,
  isActiveOrder,
  ALL_ORDER_STATUSES,
} from '../shared/orderStatus';

describe('orderStatus — shared status metadata', () => {
  it('getOrderStatusMeta("pending") → label "Neu", icon "Clock", yellow palette', () => {
    const meta = getOrderStatusMeta('pending');
    expect(meta.label).toBe('Neu');
    expect(meta.iconName).toBe('Clock');
    expect(meta.colorClasses).toContain('yellow');
  });

  it('isActiveOrder: false für delivered + cancelled, true für alle anderen', () => {
    expect(isActiveOrder('delivered')).toBe(false);
    expect(isActiveOrder('cancelled')).toBe(false);

    expect(isActiveOrder('pending')).toBe(true);
    expect(isActiveOrder('confirmed')).toBe(true);
    expect(isActiveOrder('preparing')).toBe(true);
    expect(isActiveOrder('delivering')).toBe(true);
  });

  it('ALL_ORDER_STATUSES enthält genau 6 Werte, keine Duplikate', () => {
    expect(ALL_ORDER_STATUSES).toHaveLength(6);
    expect(new Set(ALL_ORDER_STATUSES).size).toBe(6);
    // Spot-check: die 6 Werte stimmen mit Supabase-Enum überein
    expect(ALL_ORDER_STATUSES).toEqual([
      'pending',
      'confirmed',
      'preparing',
      'delivering',
      'delivered',
      'cancelled',
    ]);
  });
});
