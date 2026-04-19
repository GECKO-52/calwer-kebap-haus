import { useOrders, useUpdateOrderStatus, useRealtimeOrders } from '@/hooks/useOrders';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useState } from 'react';
import { motion } from 'framer-motion';
import { Package, Clock, CheckCircle2, XCircle, TrendingUp, ShoppingBag } from 'lucide-react';

type Status = 'pending' | 'confirmed' | 'preparing' | 'delivering' | 'delivered' | 'cancelled';

const STATUS: Record<Status, { label: string; color: string; icon: typeof Clock }> = {
  pending: { label: 'Ausstehend', color: 'bg-yellow-500/15 text-yellow-300 border-yellow-500/30', icon: Clock },
  confirmed: { label: 'Bestätigt', color: 'bg-blue-500/15 text-blue-300 border-blue-500/30', icon: CheckCircle2 },
  preparing: { label: 'Zubereitung', color: 'bg-purple-500/15 text-purple-300 border-purple-500/30', icon: Package },
  delivering: { label: 'Unterwegs', color: 'bg-orange-500/15 text-orange-300 border-orange-500/30', icon: TrendingUp },
  delivered: { label: 'Geliefert', color: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30', icon: CheckCircle2 },
  cancelled: { label: 'Storniert', color: 'bg-red-500/15 text-red-300 border-red-500/30', icon: XCircle },
};

export function Orders() {
  const { data: orders, isLoading } = useOrders();
  const updateStatus = useUpdateOrderStatus();
  useRealtimeOrders();
  const [filter, setFilter] = useState<Status | 'all'>('all');

  const filtered = !orders ? [] : filter === 'all' ? orders : orders.filter(o => o.status === filter);
  const openCount = orders?.filter(o => o.status !== 'delivered' && o.status !== 'cancelled').length ?? 0;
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
            {Object.entries(STATUS).map(([k, m]) => (
              <SelectItem key={k} value={k}>{m.label}</SelectItem>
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
            const meta = STATUS[order.status as Status];
            const Icon = meta.icon;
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
                        <Badge className={`${meta.color} border gap-1`}>
                          <Icon className="w-3 h-3" />
                          {meta.label}
                        </Badge>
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
                          {Object.entries(STATUS).map(([k, m]) => (
                            <SelectItem key={k} value={k}>{m.label}</SelectItem>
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
