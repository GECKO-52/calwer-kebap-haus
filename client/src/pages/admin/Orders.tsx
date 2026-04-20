import { useOrders, useUpdateOrderStatus, useRealtimeOrders } from '@/hooks/useOrders';
import { Card } from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useState } from 'react';
import { motion } from 'framer-motion';
import { ShoppingBag } from 'lucide-react';
import { OrderStatusBadge } from '@/components/admin/OrderStatusBadge';
import {
  ALL_ORDER_STATUSES,
  getOrderStatusMeta,
  isActiveOrder,
  type OrderStatus,
} from '@shared/orderStatus';

type Status = OrderStatus;

export function Orders() {
  const { data: orders, isLoading } = useOrders();
  const updateStatus = useUpdateOrderStatus();
  useRealtimeOrders();
  const [filter, setFilter] = useState<Status | 'all'>('all');

  const filtered = !orders ? [] : filter === 'all' ? orders : orders.filter(o => o.status === filter);
  const openCount = orders?.filter(o => isActiveOrder(o.status as OrderStatus)).length ?? 0;
  const revenueToday = orders
    ?.filter(o => new Date(o.createdAt).toDateString() === new Date().toDateString() && o.status !== 'cancelled')
    .reduce((s, o) => s + Number(o.total), 0) ?? 0;

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between flex-wrap gap-4">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight mb-1">Bestellungen</h2>
          <p className="text-sm text-white/50">
            Live-Feed · {openCount} offen · {(revenueToday / 100).toFixed(2)} € heute
          </p>
        </div>
        <Select value={filter} onValueChange={v => setFilter(v as Status | 'all')}>
          <SelectTrigger className="w-40 bg-white/[0.03] border-white/10">
            <SelectValue />
          </SelectTrigger>
          <SelectContent className="bg-neutral-950 border-white/10">
            <SelectItem value="all">Alle</SelectItem>
            {ALL_ORDER_STATUSES.map(s => (
              <SelectItem key={s} value={s}>
                {getOrderStatusMeta(s).label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {isLoading ? (
        <Card className="p-12 text-center bg-white/[0.02] border-white/10 text-white/40 text-sm">
          Lade Bestellungen…
        </Card>
      ) : filtered.length === 0 ? (
        <Card className="p-16 text-center bg-white/[0.02] border-white/10">
          <ShoppingBag className="w-8 h-8 text-white/20 mx-auto mb-3" />
          <p className="text-sm text-white/50">Keine Bestellungen</p>
        </Card>
      ) : (
        <div className="space-y-3">
          {filtered.map(order => {
            return (
              <motion.div
                key={order.id}
                layout
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
              >
                <Card className="bg-white/[0.02] border-white/10 p-4">
                  <div className="flex items-start justify-between gap-4 flex-wrap">
                    <div className="flex-1 min-w-[240px]">
                      <div className="flex items-center gap-3 mb-2">
                        <OrderStatusBadge status={order.status as OrderStatus} />
                        <span className="text-xs text-white/40 font-mono">#{order.orderNumber}</span>
                        <span className="text-xs text-white/40">
                          {new Date(order.createdAt).toLocaleString('de-DE', {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      </div>
                      <div className="text-sm font-medium">
                        {order.customerName} · {order.customerPhone}
                      </div>
                      <div className="text-xs text-white/50 mt-0.5">
                        {order.deliveryStreet} {order.deliveryHouseNumber}, {order.deliveryPostalCode} {order.deliveryCity}
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="text-right">
                        <div className="text-lg font-semibold tabular-nums">
                          {(Number(order.total) / 100).toFixed(2)} €
                        </div>
                        <div className="text-[10px] text-white/40">
                          {order.paymentMethod}
                        </div>
                      </div>
                      <Select
                        value={order.status}
                        onValueChange={v =>
                          updateStatus.mutate({ orderId: order.id, status: v as Status })
                        }
                      >
                        <SelectTrigger className="w-36 bg-black/40 border-white/10">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent className="bg-neutral-950 border-white/10">
                          {ALL_ORDER_STATUSES.map(s => (
                            <SelectItem key={s} value={s}>
                              {getOrderStatusMeta(s).label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </Card>
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
}
