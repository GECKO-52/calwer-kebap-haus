import { useOrders, useOrderItems, useUpdateOrderStatus, useRealtimeOrders } from '@/hooks/useOrders';
import { useNewOrderAlert } from '@/hooks/useNewOrderAlert';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { ShoppingBag, CheckCircle2, Package, Truck, XCircle, Loader2, Printer, Bike, Store } from 'lucide-react';
import { toast } from 'sonner';
import { OrderStatusBadge } from '@/components/admin/OrderStatusBadge';
import {
  ALL_ORDER_STATUSES,
  getOrderStatusMeta,
  isActiveOrder,
  statusesForOrderType,
  type OrderStatus,
  type OrderType,
} from '@shared/orderStatus';

type Status = OrderStatus;

interface QuickAction {
  next: Status;
  label: string;
  icon: typeof CheckCircle2;
  color: string;
}

// P0 Order Type + Pickup Workflow (2026-11-15): EIN Order-System, aber die Aktionen
// nach "In Zubereitung" unterscheiden sich je orderType — eine Pickup-Order bekommt nie
// "Unterwegs"/"Geliefert" angeboten (kein Fahrer), eine Delivery-Order nie "Abgeholt".
// 'pending' wird separat behandelt (siehe AcceptWithTimeRow) — Annehmen braucht jetzt
// eine Zubereitungszeit, siehe Mission Punkt 7.
function quickActions(current: Status, orderType: OrderType): QuickAction[] {
  const cancel: QuickAction = { next: 'cancelled', label: 'Stornieren', icon: XCircle, color: 'bg-red-500/15 hover:bg-red-500/25 text-red-200 border-red-400/40' };
  switch (current) {
    case 'confirmed':
      return [
        { next: 'preparing', label: 'In Zubereitung', icon: Package, color: 'bg-purple-500/20 hover:bg-purple-500/30 text-purple-200 border-purple-400/40' },
        cancel,
      ];
    case 'preparing':
      return [
        orderType === 'pickup'
          ? { next: 'ready', label: 'Abholbereit', icon: ShoppingBag, color: 'bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-200 border-cyan-400/40' }
          : { next: 'ready', label: 'Bereit', icon: Package, color: 'bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-200 border-cyan-400/40' },
        cancel,
      ];
    case 'ready':
      return orderType === 'pickup'
        ? [
            { next: 'picked_up', label: 'Abgeholt', icon: ShoppingBag, color: 'bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-200 border-emerald-400/40' },
            cancel,
          ]
        : [
            { next: 'delivering', label: 'Unterwegs', icon: Truck, color: 'bg-orange-500/20 hover:bg-orange-500/30 text-orange-200 border-orange-400/40' },
            cancel,
          ];
    case 'delivering':
      return [
        { next: 'delivered', label: 'Geliefert', icon: CheckCircle2, color: 'bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-200 border-emerald-400/40' },
      ];
    default:
      return [];
  }
}

/** Wartezeit zwischen "Annehmen" → automatisch "In Zubereitung" (ms) */
const AUTO_TO_PREPARING_MS = 2000;

/** Schnellwahl-Chips fürs Annehmen (Mission Punkt 7) — keine umständliche Datumsmaske. */
const QUICK_PREP_MINUTES = [15, 20, 30, 45, 60] as const;

function addMinutesIso(minutes: number): string {
  return new Date(Date.now() + minutes * 60_000).toISOString();
}

/** Annehmen-Zeile: ersetzt den früheren Ein-Klick-"Annehmen"-Button für 'pending' Orders.
 *  Setzt in EINEM PATCH sowohl status:'confirmed' als auch expectedReadyAt. */
function AcceptWithTimeRow({
  orderId,
  onAccept,
  pending,
}: {
  orderId: number;
  onAccept: (expectedReadyAt: string) => void;
  pending: boolean;
}) {
  const [customOpen, setCustomOpen] = useState(false);
  const [customTime, setCustomTime] = useState('');

  return (
    <div className="flex flex-wrap items-center gap-1.5 justify-end">
      <span className="text-[10px] uppercase tracking-wide text-white/40 mr-1">Annehmen in</span>
      {QUICK_PREP_MINUTES.map(min => (
        <Button
          key={min}
          size="sm"
          variant="outline"
          disabled={pending}
          className="h-8 px-2.5 text-xs border-blue-400/40 bg-blue-500/20 hover:bg-blue-500/30 text-blue-200"
          onClick={() => onAccept(addMinutesIso(min))}
        >
          {min} min
        </Button>
      ))}
      {!customOpen ? (
        <Button
          size="sm"
          variant="outline"
          disabled={pending}
          className="h-8 px-2.5 text-xs border-white/15 bg-white/5 hover:bg-white/10"
          onClick={() => setCustomOpen(true)}
        >
          Andere Zeit
        </Button>
      ) : (
        <div className="flex items-center gap-1">
          <input
            type="time"
            value={customTime}
            onChange={e => setCustomTime(e.target.value)}
            className="h-8 px-2 text-xs bg-black/40 border border-white/15 rounded text-white"
            aria-label={`Abholbereit-/Lieferzeit für Bestellung ${orderId}`}
          />
          <Button
            size="sm"
            disabled={pending || !customTime}
            className="h-8 px-2.5 text-xs"
            onClick={() => {
              const [h, m] = customTime.split(':').map(Number);
              const d = new Date();
              d.setHours(h, m, 0, 0);
              if (d.getTime() < Date.now()) d.setDate(d.getDate() + 1); // über Mitternacht
              onAccept(d.toISOString());
              setCustomOpen(false);
            }}
          >
            OK
          </Button>
        </div>
      )}
    </div>
  );
}

export function Orders() {
  const { data: orders, isLoading } = useOrders();
  const updateStatus = useUpdateOrderStatus();
  useRealtimeOrders();
  useNewOrderAlert(orders);
  const [filter, setFilter] = useState<Status | 'all'>('all');

  // Auto-Transition Timer pro Order. Cleanup bei Unmount.
  const autoTimers = useRef(new Map<number, ReturnType<typeof setTimeout>>());
  useEffect(() => {
    const timers = autoTimers.current;
    return () => {
      timers.forEach(clearTimeout);
      timers.clear();
    };
  }, []);

  const cancelAutoTimer = (orderId: number) => {
    const t = autoTimers.current.get(orderId);
    if (t) {
      clearTimeout(t);
      autoTimers.current.delete(orderId);
    }
  };

  const filtered = !orders ? [] : filter === 'all' ? orders : orders.filter(o => o.status === filter);
  const openCount = orders?.filter(o => isActiveOrder(o.status as OrderStatus)).length ?? 0;
  const revenueToday = orders
    ?.filter(o => new Date(o.createdAt).toDateString() === new Date().toDateString() && o.status !== 'cancelled')
    .reduce((s, o) => s + Number(o.total), 0) ?? 0;
  const { data: itemsByOrder = {} } = useOrderItems(filtered.map(o => o.id));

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
                      {/* P0 Order Type Integrity (2026-11-15): Fulfillment-Art auf den
                          ersten Blick, nicht erst im ausgeklappten Detail (Mission
                          Punkt 4) — eigene, unübersehbare Badge direkt neben dem
                          Status, nicht nur implizit über die (bei Pickup leere)
                          Adresszeile erkennbar. */}
                      <div className="flex items-center gap-3 mb-2 flex-wrap">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide border rounded ${
                            order.orderType === 'pickup'
                              ? 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                              : 'bg-sky-500/15 text-sky-300 border-sky-500/30'
                          }`}
                        >
                          {order.orderType === 'pickup' ? <Store className="w-3 h-3" /> : <Bike className="w-3 h-3" />}
                          {order.orderType === 'pickup' ? 'Abholung' : 'Lieferung'}
                        </span>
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
                      {/* Mission Punkt 4: für Abholung keine (leere) Lieferzeile zeigen —
                          suggeriert sonst fälschlich einen Fahrer-/Lieferkontext. */}
                      {order.orderType === 'delivery' && (
                        <div className="text-xs text-white/50 mt-0.5">
                          {order.deliveryStreet} {order.deliveryHouseNumber}, {order.deliveryPostalCode} {order.deliveryCity}
                        </div>
                      )}
                      {order.deliveryNotes && (
                        <div className="text-xs text-emerald-300/80 mt-1">
                          📝 {order.deliveryNotes}
                        </div>
                      )}
                      {order.expectedReadyAt && !['delivered', 'picked_up', 'cancelled'].includes(order.status) && (
                        <div className="text-xs text-cyan-300/80 mt-1">
                          ⏱ {order.orderType === 'pickup' ? 'Abholbereit' : 'Bereit'} ca.{' '}
                          {new Date(order.expectedReadyAt).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' })} Uhr
                        </div>
                      )}
                    </div>
                    <div className="flex flex-col items-end gap-2">
                      <div className="text-right">
                        <div className="text-lg font-semibold tabular-nums">
                          {(Number(order.total) / 100).toFixed(2)} €
                        </div>
                        <div className="text-[10px] text-white/40">
                          {order.paymentMethod}
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5 justify-end">
                        {order.status === 'pending' ? (
                          // Mission Punkt 7: "Annehmen" braucht eine schnelle Zeitwahl
                          // (expectedReadyAt) statt eines Ein-Klick-Buttons.
                          <AcceptWithTimeRow
                            orderId={order.id}
                            pending={updateStatus.isPending}
                            onAccept={expectedReadyAt => {
                              cancelAutoTimer(order.id);
                              updateStatus.mutate(
                                { orderId: order.id, status: 'confirmed', expectedReadyAt },
                                {
                                  onSuccess: () => {
                                    toast.success(`Bestellung ${order.orderNumber} → Angenommen`);
                                    // Nach 2s automatisch auf "In Zubereitung" (unverändert ggü. vorher).
                                    const t = setTimeout(() => {
                                      updateStatus.mutate(
                                        { orderId: order.id, status: 'preparing' },
                                        {
                                          onSuccess: () => toast.info(`Bestellung ${order.orderNumber} → In Zubereitung`),
                                          onError: err => toast.error(`Auto-Transition fehlgeschlagen: ${(err as Error).message}`),
                                        },
                                      );
                                      autoTimers.current.delete(order.id);
                                    }, AUTO_TO_PREPARING_MS);
                                    autoTimers.current.set(order.id, t);
                                  },
                                  onError: err => toast.error(`Status nicht gespeichert: ${(err as Error).message}`),
                                },
                              );
                            }}
                          />
                        ) : (
                          quickActions(order.status as Status, order.orderType).map(a => {
                            const Icon = a.icon;
                            const isThisPending =
                              updateStatus.isPending &&
                              updateStatus.variables?.orderId === order.id &&
                              updateStatus.variables?.status === a.next;
                            return (
                              <Button
                                key={a.next}
                                size="sm"
                                variant="outline"
                                className={`h-8 px-3 text-xs gap-1.5 border ${a.color}`}
                                onClick={() => {
                                  // Jede manuelle Aktion bricht eine laufende Auto-Transition für diese Order ab.
                                  cancelAutoTimer(order.id);
                                  updateStatus.mutate(
                                    { orderId: order.id, status: a.next },
                                    {
                                      onSuccess: () => {
                                        toast.success(
                                          `Bestellung ${order.orderNumber} → ${getOrderStatusMeta(a.next).label}`,
                                        );
                                      },
                                      onError: err =>
                                        toast.error(`Status nicht gespeichert: ${(err as Error).message}`),
                                    },
                                  );
                                }}
                                disabled={updateStatus.isPending}
                              >
                                {isThisPending ? (
                                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                ) : (
                                  <Icon className="w-3.5 h-3.5" />
                                )}
                                {a.label}
                              </Button>
                            );
                          })
                        )}
                        <Button
                          variant="outline"
                          size="sm"
                          className="h-8 px-3 text-xs gap-1.5 border-white/15 bg-white/5 hover:bg-white/10"
                          onClick={() =>
                            window.open(
                              `/print/order/${order.id}`,
                              '_blank',
                              'width=420,height=720',
                            )
                          }
                          title="Beleg drucken (mit QR-Code für Fahrer)"
                        >
                          <Printer className="w-3.5 h-3.5" />
                          Drucken
                        </Button>
                        <Select
                          value={order.status}
                          onValueChange={v => {
                            cancelAutoTimer(order.id);
                            updateStatus.mutate({ orderId: order.id, status: v as Status });
                          }}
                        >
                          <SelectTrigger className="h-8 w-9 px-1.5 bg-black/40 border-white/10" title="Status manuell wählen">
                            <SelectValue>⋯</SelectValue>
                          </SelectTrigger>
                          <SelectContent className="bg-neutral-950 border-white/10">
                            {/* Mission Punkt 2: kein manuelles Umschalten auf Status, die für
                                diese Fulfillment-Art gar nicht existieren (z.B. 'delivering'
                                auf einer Pickup-Order) — Server lehnt das ohnehin ab
                                (isStatusValidForOrderType), hier zusätzlich in der UI gar
                                nicht erst anbietbar. */}
                            {statusesForOrderType(order.orderType).map(s => (
                              <SelectItem key={s} value={s}>
                                {getOrderStatusMeta(s).label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                  </div>

                  {/* Bestellte Artikel */}
                  {itemsByOrder[order.id]?.length ? (
                    <div className="mt-3 pt-3 border-t border-white/10">
                      <div className="text-[10px] uppercase tracking-wider text-white/40 mb-2">
                        Bestellung
                      </div>
                      <ul className="space-y-2">
                        {itemsByOrder[order.id].map(item => (
                          <li key={item.id} className="flex flex-col gap-1 text-sm">
                            <div className="flex items-baseline justify-between gap-3">
                              <div className="flex-1 min-w-0">
                                <span className="font-mono text-emerald-400 mr-2 tabular-nums">
                                  {item.quantity}×
                                </span>
                                <span className="text-white">{item.productName}</span>
                                {item.variant && (
                                  <span className="text-white/60 ml-2">· {item.variant}</span>
                                )}
                              </div>
                              <span className="font-mono tabular-nums text-white/80 whitespace-nowrap">
                                {(item.totalPrice / 100).toFixed(2)} €
                              </span>
                            </div>
                            {item.extras && item.extras.length > 0 && (
                              <ul className="ml-7 text-xs text-amber-300/90 space-y-0.5">
                                {item.extras.map((extra, idx) => (
                                  <li key={idx}>· {extra}</li>
                                ))}
                              </ul>
                            )}
                          </li>
                        ))}
                      </ul>
                    </div>
                  ) : (
                    <div className="mt-3 pt-3 border-t border-white/10 text-xs text-white/40 italic">
                      Keine Artikel-Daten gefunden
                    </div>
                  )}
                </Card>
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
}
