/**
 * Shared status metadata for orders. No React, no DOM — safely importable
 * from server-side code (notification templates, API responses) and from
 * client components alike. UI layer maps iconName → LucideIcon.
 */

export type OrderStatus =
  | 'pending'
  | 'confirmed'
  | 'preparing'
  | 'delivering'
  | 'delivered'
  | 'cancelled';

export type OrderStatusIconName =
  | 'Clock'
  | 'CheckCircle2'
  | 'Package'
  | 'Truck'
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
  return status !== 'delivered' && status !== 'cancelled';
}

export const ALL_ORDER_STATUSES: readonly OrderStatus[] = [
  'pending',
  'confirmed',
  'preparing',
  'delivering',
  'delivered',
  'cancelled',
] as const;
