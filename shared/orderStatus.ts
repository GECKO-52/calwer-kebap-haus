/**
 * Shared status metadata for orders. No React, no DOM — safely importable
 * from server-side code (notification templates, API responses) and from
 * client components alike. UI layer maps iconName → LucideIcon.
 */

// P0 Order Type + Pickup Workflow (2026-11-15): 'ready' ist der gemeinsame Punkt, an
// dem die Küche fertig ist — danach trennen sich die Wege (Pickup: 'picked_up', nie
// 'delivering'/'delivered'; Delivery: 'delivering' → 'delivered', nie 'picked_up').
// Ein Order-System, zwei zulässige Teilmengen von Status — siehe statusesForOrderType().
export type OrderStatus =
  | 'pending'
  | 'confirmed'
  | 'preparing'
  | 'ready'
  | 'delivering'
  | 'delivered'
  | 'picked_up'
  | 'cancelled';

export type OrderStatusIconName =
  | 'Clock'
  | 'CheckCircle2'
  | 'Package'
  | 'Truck'
  | 'ShoppingBag'
  | 'XCircle';

export interface OrderStatusMeta {
  /** German operator-facing label, active voice. */
  label: string;
  /** Tailwind class fragments — semantic, not hex. */
  colorClasses: string;
  /** Icon name as string so this module stays React-free. */
  iconName: OrderStatusIconName;
}

const STATUS_META: Record<OrderStatus, OrderStatusMeta> = {
  pending: {
    label: 'Neu',
    colorClasses: 'bg-yellow-500/15 text-yellow-300 border-yellow-500/30',
    iconName: 'Clock',
  },
  confirmed: {
    label: 'Angenommen',
    colorClasses: 'bg-blue-500/15 text-blue-300 border-blue-500/30',
    iconName: 'CheckCircle2',
  },
  preparing: {
    label: 'In Zubereitung',
    colorClasses: 'bg-purple-500/15 text-purple-300 border-purple-500/30',
    iconName: 'Package',
  },
  ready: {
    label: 'Bereit',
    colorClasses: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30',
    iconName: 'Package',
  },
  delivering: {
    label: 'Unterwegs',
    colorClasses: 'bg-orange-500/15 text-orange-300 border-orange-500/30',
    iconName: 'Truck',
  },
  delivered: {
    label: 'Geliefert',
    colorClasses: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
    iconName: 'CheckCircle2',
  },
  picked_up: {
    label: 'Abgeholt',
    colorClasses: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
    iconName: 'ShoppingBag',
  },
  cancelled: {
    label: 'Storniert',
    colorClasses: 'bg-red-500/15 text-red-300 border-red-500/30',
    iconName: 'XCircle',
  },
};

export function getOrderStatusMeta(status: OrderStatus): OrderStatusMeta {
  return STATUS_META[status];
}

export function isActiveOrder(status: OrderStatus): boolean {
  return status !== 'delivered' && status !== 'picked_up' && status !== 'cancelled';
}

export const ALL_ORDER_STATUSES: readonly OrderStatus[] = [
  'pending',
  'confirmed',
  'preparing',
  'ready',
  'delivering',
  'delivered',
  'picked_up',
  'cancelled',
] as const;

export type OrderType = 'delivery' | 'pickup';

// P0 Order Type Integrity: die EINE Order-Type-Wahrheit als Status-Teilmenge, nicht als
// Parallelsystem. Beide teilen sich pending/confirmed/preparing/ready/cancelled; nur der
// letzte Schritt vor "abgeschlossen" unterscheidet sich (kein Fahrer-Konzept bei Pickup).
const PICKUP_STATUSES: readonly OrderStatus[] = [
  'pending', 'confirmed', 'preparing', 'ready', 'picked_up', 'cancelled',
] as const;
const DELIVERY_STATUSES: readonly OrderStatus[] = [
  'pending', 'confirmed', 'preparing', 'ready', 'delivering', 'delivered', 'cancelled',
] as const;

export function statusesForOrderType(orderType: OrderType): readonly OrderStatus[] {
  return orderType === 'pickup' ? PICKUP_STATUSES : DELIVERY_STATUSES;
}

/** Verhindert z.B. "delivering" auf einer Pickup-Order oder "picked_up" auf einer Delivery-Order. */
export function isStatusValidForOrderType(status: string, orderType: OrderType): status is OrderStatus {
  return (statusesForOrderType(orderType) as readonly string[]).includes(status);
}

/** Terminalzustand unabhängig vom orderType ("abgeschlossen" im Sinne der Mission). */
export function isTerminalStatus(status: OrderStatus): boolean {
  return status === 'delivered' || status === 'picked_up' || status === 'cancelled';
}
