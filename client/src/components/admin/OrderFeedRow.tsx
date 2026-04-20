import { Link } from 'wouter';
import { OrderStatusBadge } from './OrderStatusBadge';
import { formatRelativeTime } from '@shared/relativeTime';
import { formatEur } from '@shared/formatters';
import type { RecentOrder } from '@/hooks/useRecentOrders';

export interface OrderFeedRowProps {
  order: RecentOrder;
  /** Injectable for deterministic tests. Default: new Date() */
  now?: Date;
}

export function OrderFeedRow({ order, now }: OrderFeedRowProps) {
  const createdAt = new Date(order.createdAt);
  return (
    <Link
      href={`/admin/orders?highlight=${order.id}`}
      className="block"
    >
      <div className="flex items-center justify-between gap-3 px-4 py-3 border border-transparent hover:bg-white/[0.04] hover:border-white/10 transition-colors">
        <div className="flex flex-col min-w-0 flex-1">
          <div className="flex items-baseline gap-2">
            <span className="text-sm font-medium text-white truncate">
              {order.customerName}
            </span>
            <span className="text-xs text-slate-500 font-mono">
              #{order.orderNumber}
            </span>
          </div>
          <span className="text-xs text-slate-400">
            {formatRelativeTime(createdAt, now)}
          </span>
        </div>
        <div className="flex items-center gap-3 flex-shrink-0">
          <span className="text-sm font-semibold tabular-nums text-white">
            {formatEur(order.total)}
          </span>
          <OrderStatusBadge status={order.status} />
        </div>
      </div>
    </Link>
  );
}
