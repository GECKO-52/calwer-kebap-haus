import { useEffect, useState } from 'react';
import { useRoute } from 'wouter';
import { supabase, type Order } from '@/lib/supabase';
import type { OrderItemRow } from '@/hooks/useOrders';
import { Button } from '@/components/ui/button';
import { CheckCircle2, MapPin, Phone, Loader2, AlertTriangle } from 'lucide-react';

const SHOP_ADDRESS = 'Inselgasse 3, 75365 Calw, Germany';

/**
 * Driver-PWA Scan-Landing.
 * Aufruf: /scan/:id (vom QR-Code auf dem Beleg)
 * Workflow:
 *   1. Lädt Order + Items
 *   2. Setzt automatisch status = 'delivering' (wenn nicht schon delivered/cancelled)
 *   3. Großer "Navigation starten"-Button → Google Maps Deeplink
 *   4. Großer "Geliefert + Bezahlt"-Button → status='delivered', paymentStatus='paid'
 *
 * Kein PIN-Gate (öffentliche Route, ähnlich /print). Wer den QR scannt,
 * kennt bereits die Order-ID und sollte handeln dürfen.
 */
export default function DriverScan() {
  const [match, params] = useRoute('/scan/:id');
  const orderId = match ? Number(params!.id) : NaN;

  const [order, setOrder] = useState<Order | null>(null);
  const [items, setItems] = useState<OrderItemRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [delivering, setDelivering] = useState(false);

  // Initial load + Auto-Transition zu "Unterwegs"
  useEffect(() => {
    if (!Number.isFinite(orderId) || !supabase) {
      setError('Ungültige Bestellung');
      setLoading(false);
      return;
    }
    let cancelled = false;
    (async () => {
      const [{ data: o, error: oErr }, { data: it }] = await Promise.all([
        supabase!.from('orders').select('*').eq('id', orderId).single(),
        supabase!.from('orderItems').select('*').eq('orderId', orderId),
      ]);
      if (cancelled) return;
      if (oErr || !o) { setError('Bestellung nicht gefunden'); setLoading(false); return; }

      setOrder(o as Order);
      setItems((it ?? []) as OrderItemRow[]);
      setLoading(false);

      // Auto: pending/confirmed/preparing → delivering. NICHT überschreiben wenn schon delivered/cancelled.
      const transitionable = ['pending', 'confirmed', 'preparing'];
      if (transitionable.includes((o as Order).status)) {
        const { data: updated } = await supabase!
          .from('orders')
          .update({ status: 'delivering' })
          .eq('id', orderId)
          .select()
          .single();
        if (!cancelled && updated) setOrder(updated as Order);
      }
    })();
    return () => { cancelled = true; };
  }, [orderId]);

  async function markDelivered() {
    if (!supabase || !order) return;
    setDelivering(true);
    const { data, error: e } = await supabase
      .from('orders')
      .update({ status: 'delivered', paymentStatus: 'paid' })
      .eq('id', order.id)
      .select()
      .single();
    if (e) {
      setError(`Konnte nicht als geliefert markieren: ${e.message}`);
      setDelivering(false);
      return;
    }
    if (data) setOrder(data as Order);
    setDelivering(false);
  }

  function openMaps() {
    if (!order) return;
    const dest = encodeURIComponent(
      `${order.deliveryStreet} ${order.deliveryHouseNumber}, ${order.deliveryPostalCode} ${order.deliveryCity}`
    );
    const origin = encodeURIComponent(SHOP_ADDRESS);
    // Universal Maps URL — öffnet Google Maps App auf iOS/Android wenn installiert, sonst Browser
    const url = `https://www.google.com/maps/dir/?api=1&origin=${origin}&destination=${dest}&travelmode=driving`;
    window.open(url, '_blank');
  }

  function callCustomer() {
    if (!order) return;
    window.location.href = `tel:${order.customerPhone}`;
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-neutral-950 text-white">
        <Loader2 className="w-8 h-8 animate-spin" />
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-3 bg-neutral-950 text-white p-6 text-center">
        <AlertTriangle className="w-12 h-12 text-red-400" />
        <div className="text-lg font-semibold">{error ?? 'Fehler'}</div>
      </div>
    );
  }

  const isDelivered = order.status === 'delivered';

  return (
    <div className="min-h-screen bg-neutral-950 text-white">
      {/* Sticky-Header */}
      <header className="sticky top-0 z-10 bg-neutral-900/95 backdrop-blur border-b border-white/10 p-4">
        <div className="text-xs uppercase tracking-wider text-white/50">Bestellung</div>
        <div className="text-2xl font-bold tabular-nums">{order.orderNumber}</div>
        <div className="mt-1 inline-flex items-center gap-1.5 text-xs text-emerald-300">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          Status: {isDelivered ? 'Geliefert ✓' : order.status === 'delivering' ? 'Unterwegs' : order.status}
        </div>
      </header>

      <main className="p-4 space-y-5 pb-32">
        {/* Kunde + Adresse */}
        <section className="rounded-2xl bg-white/5 border border-white/10 p-4 space-y-3">
          <div>
            <div className="text-[10px] uppercase tracking-wider text-white/40">Kunde</div>
            <div className="text-lg font-semibold">{order.customerName}</div>
          </div>

          <button
            type="button"
            onClick={callCustomer}
            className="flex items-center gap-2 w-full p-3 rounded-xl bg-white/5 border border-white/10 active:bg-white/10"
          >
            <Phone className="w-5 h-5 text-emerald-400" />
            <span className="font-mono">{order.customerPhone}</span>
            <span className="ml-auto text-xs text-white/40">Tippen zum Anrufen</span>
          </button>

          <div className="pt-2 border-t border-white/10">
            <div className="text-[10px] uppercase tracking-wider text-white/40 mb-1">Lieferadresse</div>
            <div className="text-base">
              {order.deliveryStreet} {order.deliveryHouseNumber}
            </div>
            <div className="text-base">
              {order.deliveryPostalCode} {order.deliveryCity}
            </div>
            {order.deliveryFloor && (
              <div className="text-sm text-white/70">Etage: {order.deliveryFloor}</div>
            )}
            {order.deliveryNotes && (
              <div className="mt-2 text-sm text-amber-300">📝 {order.deliveryNotes}</div>
            )}
          </div>
        </section>

        {/* Items */}
        {items.length > 0 && (
          <section className="rounded-2xl bg-white/5 border border-white/10 p-4">
            <div className="text-[10px] uppercase tracking-wider text-white/40 mb-2">Artikel</div>
            <ul className="space-y-2">
              {items.map(it => (
                <li key={it.id} className="text-sm">
                  <div className="flex justify-between">
                    <span>
                      <span className="font-mono text-emerald-400 mr-1">{it.quantity}×</span>
                      {it.productName}
                      {it.variant && <span className="text-white/60"> · {it.variant}</span>}
                    </span>
                    <span className="font-mono tabular-nums text-white/80">
                      {(it.totalPrice / 100).toFixed(2).replace('.', ',')} €
                    </span>
                  </div>
                  {it.extras && it.extras.length > 0 && (
                    <ul className="ml-5 text-xs text-amber-300/90 mt-0.5">
                      {it.extras.map((e, i) => <li key={i}>· {e}</li>)}
                    </ul>
                  )}
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* Total */}
        <section className="rounded-2xl bg-emerald-500/10 border border-emerald-400/40 p-4">
          <div className="flex items-baseline justify-between">
            <span className="text-sm text-white/70">Zu kassieren ({order.paymentMethod === 'cash' ? 'BAR' : order.paymentMethod.toUpperCase()})</span>
            <span className="text-2xl font-bold text-emerald-300 tabular-nums">
              {(order.total / 100).toFixed(2).replace('.', ',')} €
            </span>
          </div>
        </section>
      </main>

      {/* Sticky Action Bar unten */}
      <div className="fixed bottom-0 left-0 right-0 bg-neutral-900/95 backdrop-blur border-t border-white/10 p-3 space-y-2"
           style={{ paddingBottom: 'calc(env(safe-area-inset-bottom, 0px) + 12px)' }}>
        <Button
          onClick={openMaps}
          className="w-full h-14 text-base bg-blue-500 hover:bg-blue-600 active:bg-blue-700 text-white shadow-lg gap-2"
          disabled={isDelivered}
        >
          <MapPin className="w-5 h-5" />
          Navigation starten
        </Button>
        <Button
          onClick={markDelivered}
          disabled={isDelivered || delivering}
          className="w-full h-14 text-base bg-emerald-500 hover:bg-emerald-600 active:bg-emerald-700 text-white shadow-lg gap-2 disabled:bg-emerald-700/50"
        >
          {delivering ? (
            <Loader2 className="w-5 h-5 animate-spin" />
          ) : (
            <CheckCircle2 className="w-5 h-5" />
          )}
          {isDelivered ? 'Geliefert ✓' : 'Geliefert + Bezahlt'}
        </Button>
      </div>
    </div>
  );
}
