import { useEffect, useState } from 'react';
import { useRoute, useLocation } from 'wouter';
import { motion } from 'framer-motion';
import { CheckCircle2, Clock, ChefHat, Bike, Star, Phone, MapPin, ArrowLeft, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';

interface TrackingOrder {
  id: number;
  orderNumber: string;
  status: string;
  customerName: string;
  customerPhone: string;
  deliveryStreet: string;
  deliveryHouseNumber: string;
  deliveryCity: string;
  deliveryPostalCode: string;
  total: number;
  paymentMethod: string;
  paymentStatus: string;
  createdAt: string;
  items: Array<{
    id: number;
    productName: string;
    quantity: number;
    unitPrice: number;
    variant: string | null;
    extras: string[] | null;
  }>;
}

const STATUS_STEPS = [
  { key: 'pending', label: 'Bestellung eingegangen', icon: Clock, color: 'text-yellow-500' },
  { key: 'preparing', label: 'In Zubereitung', icon: ChefHat, color: 'text-orange-500' },
  { key: 'delivering', label: 'Unterwegs', icon: Bike, color: 'text-blue-500' },
  { key: 'delivered', label: 'Geliefert', icon: CheckCircle2, color: 'text-green-500' },
];

const STATUS_INDEX: Record<string, number> = {
  pending: 0,
  preparing: 1,
  delivering: 2,
  delivered: 3,
};

const STATUS_MESSAGES: Record<string, string> = {
  pending: 'Deine Bestellung wurde empfangen und wird gleich bearbeitet.',
  preparing: 'Unser Küchen-Team bereitet deine Bestellung frisch zu.',
  delivering: 'Dein Fahrer ist unterwegs zu dir!',
  delivered: 'Guten Appetit! 🎉',
  cancelled: 'Die Bestellung wurde storniert. Bitte ruf uns an: +49 7051 927587',
};

export default function OrderTracking() {
  const [match, params] = useRoute('/bestellung/:orderNumber');
  const [, setLocation] = useLocation();
  const orderNumber = match ? decodeURIComponent(params!.orderNumber) : '';

  const [order, setOrder] = useState<TrackingOrder | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [lastRefresh, setLastRefresh] = useState(Date.now());

  useEffect(() => {
    if (!orderNumber) { setError('Ungültige Bestellnummer'); setLoading(false); return; }
    let cancelled = false;
    setLoading(true);
    fetch(`/api/orders/track/${encodeURIComponent(orderNumber)}`)
      .then(r => r.ok ? r.json() : Promise.reject(r.status))
      .then(data => { if (!cancelled) { setOrder(data); setError(null); } })
      .catch(() => { if (!cancelled) setError('Bestellung nicht gefunden. Prüfe die Bestellnummer.'); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [orderNumber, lastRefresh]);

  // Auto-Refresh alle 30 Sekunden bis geliefert
  useEffect(() => {
    if (order?.status === 'delivered' || order?.status === 'cancelled') return;
    const interval = setInterval(() => setLastRefresh(Date.now()), 30_000);
    return () => clearInterval(interval);
  }, [order?.status]);

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <RefreshCw className="w-10 h-10 animate-spin text-primary mx-auto mb-4" />
          <p className="text-muted-foreground">Lade Bestellstatus…</p>
        </div>
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <Card className="p-8 text-center max-w-md">
          <p className="text-xl font-bold mb-2">Bestellung nicht gefunden</p>
          <p className="text-muted-foreground mb-6">{error}</p>
          <Button onClick={() => setLocation('/menu')}>
            <ArrowLeft className="mr-2 h-4 w-4" /> Zurück zum Menü
          </Button>
        </Card>
      </div>
    );
  }

  const currentStep = STATUS_INDEX[order.status] ?? 0;
  const isCancelled = order.status === 'cancelled';

  return (
    <div className="min-h-screen bg-background p-4 pb-16">
      <div className="max-w-md mx-auto">
        {/* Header */}
        <div className="flex items-center gap-3 mb-6 pt-4">
          <Button variant="ghost" size="icon" onClick={() => setLocation('/menu')}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <h1 className="text-xl font-bold">Bestellung {order.orderNumber}</h1>
            <p className="text-sm text-muted-foreground">
              {new Date(order.createdAt).toLocaleDateString('de-DE', {
                day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit'
              })} Uhr
            </p>
          </div>
        </div>

        {/* Status message */}
        <motion.div
          key={order.status}
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-6"
        >
          <Card className={`p-4 border-l-4 ${isCancelled ? 'border-red-500 bg-red-500/5' : 'border-primary bg-primary/5'}`}>
            <p className="font-semibold text-sm">
              {STATUS_MESSAGES[order.status] ?? 'Bestellung wird bearbeitet.'}
            </p>
          </Card>
        </motion.div>

        {/* Progress Steps */}
        {!isCancelled && (
          <Card className="p-6 mb-4">
            <div className="space-y-0">
              {STATUS_STEPS.map((step, idx) => {
                const Icon = step.icon;
                const done = idx < currentStep;
                const active = idx === currentStep;
                const isLast = idx === STATUS_STEPS.length - 1;
                return (
                  <div key={step.key} className="flex items-start gap-4">
                    <div className="flex flex-col items-center">
                      <motion.div
                        animate={active ? { scale: [1, 1.15, 1] } : {}}
                        transition={{ repeat: Infinity, duration: 2 }}
                        className={`w-10 h-10 rounded-full flex items-center justify-center border-2 ${
                          done ? 'bg-primary border-primary' :
                          active ? 'border-primary bg-primary/10' :
                          'border-muted bg-muted/20'
                        }`}
                      >
                        <Icon className={`w-5 h-5 ${done ? 'text-white' : active ? step.color : 'text-muted-foreground'}`} />
                      </motion.div>
                      {!isLast && (
                        <div className={`w-0.5 h-10 mt-1 ${done ? 'bg-primary' : 'bg-muted'}`} />
                      )}
                    </div>
                    <div className="pt-2 pb-6">
                      <p className={`font-semibold text-sm ${active ? 'text-foreground' : done ? 'text-foreground' : 'text-muted-foreground'}`}>
                        {step.label}
                      </p>
                      {active && (
                        <p className="text-xs text-muted-foreground mt-0.5">Aktueller Status</p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>
        )}

        {/* Order Items */}
        <Card className="p-4 mb-4">
          <h3 className="font-semibold mb-3 text-sm text-muted-foreground uppercase tracking-wide">Deine Bestellung</h3>
          <div className="space-y-2">
            {order.items.map(item => (
              <div key={item.id} className="flex justify-between text-sm">
                <div>
                  <span className="font-medium">{item.quantity}× {item.productName}</span>
                  {item.variant && <span className="text-muted-foreground"> ({item.variant})</span>}
                  {item.extras?.length ? (
                    <p className="text-xs text-muted-foreground">+ {item.extras.join(', ')}</p>
                  ) : null}
                </div>
                <span className="font-medium">{((item.unitPrice * item.quantity) / 100).toFixed(2)} €</span>
              </div>
            ))}
            <div className="border-t pt-2 mt-2 flex justify-between font-bold">
              <span>Gesamt</span>
              <span>{(order.total / 100).toFixed(2)} €</span>
            </div>
            <p className="text-xs text-muted-foreground">
              Zahlung: {order.paymentMethod === 'cash' ? 'Bar bei Lieferung' : 'PayPal'} ·{' '}
              {order.paymentStatus === 'paid' ? '✅ bezahlt' : '⏳ ausstehend'}
            </p>
          </div>
        </Card>

        {/* Contact & Address */}
        <Card className="p-4 mb-4">
          <div className="space-y-2 text-sm">
            <div className="flex gap-2 items-center">
              <Phone className="w-4 h-4 text-muted-foreground shrink-0" />
              <span>{order.customerPhone}</span>
            </div>
            <div className="flex gap-2 items-start">
              <MapPin className="w-4 h-4 text-muted-foreground shrink-0 mt-0.5" />
              <span>{order.deliveryStreet} {order.deliveryHouseNumber}, {order.deliveryPostalCode} {order.deliveryCity}</span>
            </div>
          </div>
        </Card>

        {/* Refresh & Contact */}
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            className="flex-1"
            onClick={() => setLastRefresh(Date.now())}
          >
            <RefreshCw className="w-4 h-4 mr-2" /> Status aktualisieren
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="flex-1"
            onClick={() => window.open('tel:+4970519275870')}
          >
            <Phone className="w-4 h-4 mr-2" /> Anrufen
          </Button>
        </div>

        {order.status === 'delivered' && (
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="mt-4"
          >
            <Card className="p-4 text-center border-primary/30 bg-primary/5">
              <Star className="w-8 h-8 text-yellow-500 mx-auto mb-2" />
              <p className="font-bold">Danke für deine Bestellung!</p>
              <p className="text-sm text-muted-foreground">Wir freuen uns auf deinen nächsten Besuch. Guten Appetit! 🥙</p>
            </Card>
          </motion.div>
        )}
      </div>
    </div>
  );
}
