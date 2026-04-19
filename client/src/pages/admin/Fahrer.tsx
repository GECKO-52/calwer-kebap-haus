import { useOrders, useUpdateOrderStatus } from '@/hooks/useOrders';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { motion } from 'framer-motion';
import { Bike, Map, CheckCircle2, Navigation } from 'lucide-react';

export function Fahrer() {
  const { data: orders } = useOrders();
  const updateStatus = useUpdateOrderStatus();

  const active = orders?.filter(o => o.status === 'delivering' || o.status === 'confirmed' || o.status === 'preparing') ?? [];
  const onTheRoad = active.filter(o => o.status === 'delivering');

  function openMaps(street: string, hn: string, city: string) {
    const q = encodeURIComponent(`${street} ${hn}, ${city}`);
    window.open(`https://www.google.com/maps/dir/?api=1&destination=${q}`, '_blank');
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-semibold tracking-tight mb-1">Fahrer & Lieferung</h2>
        <p className="text-sm text-white/50">
          {onTheRoad.length} unterwegs · {active.length} in Bearbeitung
        </p>
      </div>

      <Card className="p-4 bg-blue-500/5 border-blue-500/20">
        <div className="flex items-start gap-3">
          <Bike className="w-5 h-5 text-blue-400 shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-medium text-blue-200">Erstversion</p>
            <p className="text-xs text-blue-200/60 mt-1">
              Aktive Liefer-Bestellungen mit Google-Maps-Navigation. Live-GPS-Tracking + Fahrer-PWA
              kommt in Phase 2 (Backend: fahrer-Tabelle, fahrer_positions + Geolocation-Polling).
            </p>
          </div>
        </div>
      </Card>

      {active.length === 0 ? (
        <Card className="p-16 text-center bg-white/[0.02] border-white/10">
          <Bike className="w-8 h-8 text-white/20 mx-auto mb-3" />
          <p className="text-sm text-white/50">Keine aktiven Lieferungen</p>
        </Card>
      ) : (
        <div className="grid md:grid-cols-2 gap-3">
          {active.map(order => (
            <motion.div key={order.id} layout initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }}>
              <Card className="p-4 bg-white/[0.02] border-white/10">
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <div className="text-sm font-medium">{order.customerName}</div>
                    <div className="text-xs text-white/50 mt-0.5">#{order.orderNumber}</div>
                  </div>
                  <Badge className={
                    order.status === 'delivering'
                      ? 'bg-orange-500/15 text-orange-300 border border-orange-500/30'
                      : 'bg-purple-500/15 text-purple-300 border border-purple-500/30'
                  }>
                    {order.status === 'delivering' ? 'Unterwegs' : 'In Zubereitung'}
                  </Badge>
                </div>
                <div className="text-xs text-white/60 mb-3 font-mono">
                  {order.deliveryStreet} {order.deliveryHouseNumber}
                  <br />
                  {order.deliveryPostalCode} {order.deliveryCity}
                </div>
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    className="flex-1 border-white/10 gap-1"
                    onClick={() => openMaps(order.deliveryStreet, order.deliveryHouseNumber, order.deliveryCity)}
                  >
                    <Navigation className="w-3.5 h-3.5" />
                    Route
                  </Button>
                  {order.status === 'preparing' && (
                    <Button
                      size="sm"
                      className="bg-orange-500 hover:bg-orange-600 flex-1 gap-1"
                      onClick={() => updateStatus.mutate({ orderId: order.id, status: 'delivering' })}
                    >
                      <Bike className="w-3.5 h-3.5" />
                      Abfahrt
                    </Button>
                  )}
                  {order.status === 'delivering' && (
                    <Button
                      size="sm"
                      className="bg-emerald-500 hover:bg-emerald-600 flex-1 gap-1"
                      onClick={() => updateStatus.mutate({ orderId: order.id, status: 'delivered' })}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Geliefert
                    </Button>
                  )}
                </div>
              </Card>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}
