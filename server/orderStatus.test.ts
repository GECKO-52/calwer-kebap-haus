import { describe, it, expect } from 'vitest';
import {
  getOrderStatusMeta,
  isActiveOrder,
  ALL_ORDER_STATUSES,
  statusesForOrderType,
  isStatusValidForOrderType,
} from '../shared/orderStatus';

describe('orderStatus — shared status metadata', () => {
  it('getOrderStatusMeta("pending") → label "Neu", icon "Clock", yellow palette', () => {
    const meta = getOrderStatusMeta('pending');
    expect(meta.label).toBe('Neu');
    expect(meta.iconName).toBe('Clock');
    expect(meta.colorClasses).toContain('yellow');
  });

  it('isActiveOrder: false für delivered + picked_up + cancelled, true für alle anderen', () => {
    expect(isActiveOrder('delivered')).toBe(false);
    expect(isActiveOrder('picked_up')).toBe(false);
    expect(isActiveOrder('cancelled')).toBe(false);

    expect(isActiveOrder('pending')).toBe(true);
    expect(isActiveOrder('confirmed')).toBe(true);
    expect(isActiveOrder('preparing')).toBe(true);
    expect(isActiveOrder('ready')).toBe(true);
    expect(isActiveOrder('delivering')).toBe(true);
  });

  // P0 Order Type + Pickup Workflow (2026-11-15): 'ready' (gemeinsamer Schritt) und
  // 'picked_up' (Pickup-Abschluss) kamen dazu — 6 → 8 Werte.
  it('ALL_ORDER_STATUSES enthält genau 8 Werte, keine Duplikate', () => {
    expect(ALL_ORDER_STATUSES).toHaveLength(8);
    expect(new Set(ALL_ORDER_STATUSES).size).toBe(8);
    expect(ALL_ORDER_STATUSES).toEqual([
      'pending',
      'confirmed',
      'preparing',
      'ready',
      'delivering',
      'delivered',
      'picked_up',
      'cancelled',
    ]);
  });

  describe('statusesForOrderType / isStatusValidForOrderType — ORDER TYPE INTEGRITY', () => {
    it('Pickup erlaubt nie delivering/delivered', () => {
      expect(isStatusValidForOrderType('delivering', 'pickup')).toBe(false);
      expect(isStatusValidForOrderType('delivered', 'pickup')).toBe(false);
      expect(isStatusValidForOrderType('picked_up', 'pickup')).toBe(true);
    });
    it('Delivery erlaubt nie picked_up', () => {
      expect(isStatusValidForOrderType('picked_up', 'delivery')).toBe(false);
      expect(isStatusValidForOrderType('delivering', 'delivery')).toBe(true);
      expect(isStatusValidForOrderType('delivered', 'delivery')).toBe(true);
    });
    it('beide teilen sich pending/confirmed/preparing/ready/cancelled', () => {
      for (const s of ['pending', 'confirmed', 'preparing', 'ready', 'cancelled'] as const) {
        expect(isStatusValidForOrderType(s, 'pickup')).toBe(true);
        expect(isStatusValidForOrderType(s, 'delivery')).toBe(true);
      }
    });
    it('ein unbekannter/ungültiger Status ist für keinen orderType gültig', () => {
      expect(isStatusValidForOrderType('unterwegs', 'delivery')).toBe(false);
      expect(isStatusValidForOrderType('', 'pickup')).toBe(false);
    });
    it('statusesForOrderType liefert disjunkte Teilmengen von ALL_ORDER_STATUSES', () => {
      const pickup = statusesForOrderType('pickup');
      const delivery = statusesForOrderType('delivery');
      for (const s of [...pickup, ...delivery]) expect(ALL_ORDER_STATUSES).toContain(s);
      expect(pickup).not.toContain('delivering');
      expect(delivery).not.toContain('picked_up');
    });
  });
});
