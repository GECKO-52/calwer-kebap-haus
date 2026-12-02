import { Clock, CheckCircle2, Package, Truck, ShoppingBag, XCircle, type LucideIcon } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import {
  getOrderStatusMeta,
  type OrderStatus,
  type OrderStatusIconName,
} from '@shared/orderStatus';
import { cn } from '@/lib/utils';

const ICON_MAP: Record<OrderStatusIconName, LucideIcon> = {
  Clock,
  CheckCircle2,
  Package,
  Truck,
  ShoppingBag,
  XCircle,
};

export interface OrderStatusBadgeProps {
  status: OrderStatus;
  className?: string;
}

export function OrderStatusBadge({ status, className }: OrderStatusBadgeProps) {
  const meta = getOrderStatusMeta(status);
  const Icon = ICON_MAP[meta.iconName];
  return (
    <Badge className={cn(meta.colorClasses, 'border gap-1', className)}>
      <Icon className="w-3 h-3" aria-hidden="true" />
      <span>{meta.label}</span>
    </Badge>
  );
}
