import { useEffect, useRef, useState } from 'react';
import { DriverGate } from '@/components/fahrer/DriverGate';
import { useLocation, useRoute } from 'wouter';
import { type Order } from '@/lib/supabase';
import { staffFetch } from '@/lib/staffFetch';
import { useUpdateOrderStatus, type OrderItemRow } from '@/hooks/useOrders';
import { Button } from '@/components/ui/button';
import { FahrerShell } from '@/components/fahrer/FahrerShell';
import { CheckCircle2, Phone, Loader2, AlertTriangle, Navigation, MapPin, Bike } from 'lucide-react';

const SHOP_ADDRESS = 'Inselgasse 3, 75365 Calw, Germany';

function FahrerLieferungInner() {
  const [match, params] = useRoute('/fahrer/lieferung/:id');
  const [, navigate] = useLocation();
  const orderId = match ? Number(params!.id) : NaN;

  const [order, setOrder] = useState<Order | null>(null);
  const [items, setItems] = useState<OrderItemRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  // P0 Driver Handoff & Navigation Contract (2026-11-15): actionError ist bewusst
  // getrennt von error — ein fehlgeschlagener "Fahrt starten"/"Zugestellt"-Tap darf
  // nicht die ganze Order-Ansicht durch den Lade-Fehler-Screen ersetzen (vorheriger
  // Bug: setError() in markDelivered() löste denselben Full-Page-Error wie ein
  // kompletter Ladefehler aus).
  const [actionError, setActionError] = useState<string | null>(null);
  const [gpsStatus, setGpsStatus] = useState<'idle' | 'tracking' | 'denied'>('idle');
  const watchIdRef = useRef<number | null>(null);
  const updateStatus = useUpdateOrderStatus();

  useEffect(() => {
    if (!Number.isFinite(orderId)) {
      setError('Ungültige Bestellung');
      setLoading(false);
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        const res = await staffFetch(`/api/orders/track/${orderId}`);
        if (cancelled) return;
        if (!res.ok) { setError('Bestellung nicht gefunden'); setLoading(false); return; }
        const { items: it, ...o } = await res.json();
        setOrder(o as Order);
        setItems((it ?? []) as OrderItemRow[]);
      } catch (_e) {
        if (!cancelled) setError('Bestellung nicht gefunden');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [orderId]);

  // GPS live tracking — sendet Position an Admin wenn Status "delivering"
  useEffect(() => {
    if (!order || order.status !== 'delivering') return;
    if (!navigator.geolocation) return;

    const sendPos = (pos: GeolocationPosition) => {
      setGpsStatus('tracking');
      fetch('/api/fahrer/location', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderId,
          orderNumber: order.orderNumber,
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          customerName: order.customerName,
          deliveryAddress: `${order.deliveryStreet} ${order.deliveryHouseNumber}, ${order.deliveryPostalCode} ${order.deliveryCity}`,
        }),
      }).catch(() => {});
    };

    watchIdRef.current = navigator.geolocation.watchPosition(
      sendPos,
      () => setGpsStatus('denied'),
      { enableHighAccuracy: true, maximumAge: 15_000 },
    );

    return () => {
      if (watchIdRef.current !== null) {
        navigator.geolocation.clearWatch(watchIdRef.current);
        watchIdRef.current = null;
      }
    };
  }, [orderId, order?.status, order?.orderNumber, order?.customerName]);

  // P0 Driver Handoff & Navigation Contract (2026-11-15): explizite Bestätigung
  // setzt 'delivering' — nicht mehr der QR-Scan allein (siehe ScanRedirect.tsx).
  // requireSequence:true lässt den Server zusätzlich prüfen, dass der Vorher-Status
  // sinnvoll ist (nicht z.B. schon 'delivered').
  function startDelivering() {
    if (!order) return;
    setActionError(null);
    updateStatus.mutate(
      { orderId: order.id, status: 'delivering', requireSequence: true },
      {
        onSuccess: () => setOrder(o => (o ? { ...o, status: 'delivering' } : o)),
        onError: (err: unknown) => {
          setActionError(err instanceof Error ? err.message : 'Fahrt konnte nicht gestartet werden');
        },
      },
    );
  }

  function markDelivered() {
    if (!order) return;
    setActionError(null);
    updateStatus.mutate(
      { orderId: order.id, status: 'delivered', requireSequence: true },
      {
        onSuccess: () => {
          // Zahlungsstatus wird serverseitig entschieden (Bar → "paid" bei Zustellung,
          // siehe server/orders-local.ts updateOrderStatus) — hier nur optimistisch gespiegelt.
          setOrder(o =>
            o
              ? { ...o, status: 'delivered', paymentStatus: o.paymentMethod === 'cash' ? 'paid' : o.paymentStatus }
              : o,
          );
          setTimeout(() => navigate('/fahrer'), 800);
        },
        onError: (err: unknown) => {
          setActionError(err instanceof Error ? err.message : 'Konnte nicht als geliefert markieren');
        },
      },
    );
  }

  function callCustomer() {
    if (!order) return;
    window.location.href = `tel:${order.customerPhone}`;
  }

  if (loading) {
    return (
      <FahrerShell>
        <div className="min-h-[60vh] flex items-center justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-emerald-400" />
        </div>
      </FahrerShell>
    );
  }

  if (error || !order) {
    return (
      <FahrerShell>
        <div className="min-h-[60vh] flex flex-col items-center justify-center gap-3 p-6 text-center">
          <AlertTriangle className="w-12 h-12 text-red-400" />
          <div className="text-lg font-semibold">{error ?? 'Fehler'}</div>
        </div>
      </FahrerShell>
    );
  }

  // P0 Order Type + Pickup Workflow (2026-11-15): diese Seite ist ausschließlich für
  // Lieferungen gebaut (Route, GPS, "Zugestellt"). Eine Pickup-Order hat keinen
  // Fahrer — defensive Sperre, falls jemand die URL direkt mit einer Pickup-Order-ID
  // aufruft (z.B. über die Tour-Liste hinaus).
  if (order.orderType !== 'delivery') {
    return (
      <FahrerShell>
        <div className="min-h-[60vh] flex flex-col items-center justify-center gap-3 p-6 text-center">
          <AlertTriangle className="w-12 h-12 text-amber-400" />
          <div className="text-lg font-semibold">Keine Lieferung</div>
          <p className="text-sm text-white/50">
            Bestellung {order.orderNumber} ist eine Abholung — dafür ist kein Fahrer vorgesehen.
          </p>
        </div>
      </FahrerShell>
    );
  }

  const isDelivered = order.status === 'delivered';

  // Maps-URLs als Universal-Links (HTTPS) — funktionieren von HTTPS-Seiten zuverlässig
  // und triggern auf iOS/Android die native Maps-App falls installiert.
  const dest = `${order.deliveryStreet} ${order.deliveryHouseNumber}, ${order.deliveryPostalCode} ${order.deliveryCity}`;
  const destEnc = encodeURIComponent(dest);
  const startEnc = encodeURIComponent(SHOP_ADDRESS);
  const appleMapsUrl = `https://maps.apple.com/?saddr=${startEnc}&daddr=${destEnc}&dirflg=d`;
  // P0 Driver Handoff & Navigation Contract (2026-11-15): KEIN hart gesetztes origin
  // mehr — der Fahrer startet nicht zwingend vom Shop aus (z.B. nach der vorigen
  // Lieferung). Ohne origin nutzt Google Maps den aktuellen Gerätestandort.
  // dir_action=navigate startet direkt die Turn-by-Turn-Navigation statt nur die
  // Routenvorschau zu zeigen.
  const googleMapsUrl = `https://www.google.com/maps/dir/?api=1&destination=${destEnc}&travelmode=driving&dir_action=navigate`;
  const canStartDelivering = order.status !== 'delivering' && order.status !== 'delivered';

  return (
    <FahrerShell>
      <div className="px-4 py-4 max-w-md mx-auto pb-36 space-y-5">
        {/* Order # + Status */}
        <div>
          <div className="text-xs uppercase tracking-wider text-white/50">Bestellung</div>
          <div className="text-2xl font-bold tabular-nums">{order.orderNumber}</div>
          <div className="mt-1 inline-flex items-center gap-1.5 text-xs text-emerald-300">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            Status: {isDelivered ? 'Geliefert ✓' : order.status === 'delivering' ? 'Unterwegs' : order.status}
          </div>
          {gpsStatus === 'tracking' && (
            <div className="mt-1 inline-flex items-center gap-1.5 text-xs text-blue-300">
              <MapPin className="w-3 h-3 animate-pulse" />
              GPS wird übertragen
            </div>
          )}
          {gpsStatus === 'denied' && (
            <div className="mt-1 inline-flex items-center gap-1.5 text-xs text-amber-400">
              <MapPin className="w-3 h-3" />
              GPS nicht verfügbar
            </div>
          )}
        </div>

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
            <span className="ml-auto text-xs text-white/40">Anrufen</span>
          </button>

          <div className="pt-2 border-t border-white/10">
            <div className="text-[10px] uppercase tracking-wider text-white/40 mb-1">Lieferadresse</div>
            <div className="text-base">{order.deliveryStreet} {order.deliveryHouseNumber}</div>
            <div className="text-base">{order.deliveryPostalCode} {order.deliveryCity}</div>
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
            <span className="text-sm text-white/70">
              Zu kassieren ({order.paymentMethod === 'cash' ? 'BAR' : order.paymentMethod.toUpperCase()})
            </span>
            <span className="text-2xl font-bold text-emerald-300 tabular-nums">
              {(order.total / 100).toFixed(2).replace('.', ',')} €
            </span>
          </div>
        </section>
      </div>

      {/* Sticky Action Bar unten */}
      <div
        className="fixed bottom-0 left-0 right-0 bg-neutral-900/95 backdrop-blur border-t border-white/10 p-3 space-y-2"
        style={{ paddingBottom: 'calc(env(safe-area-inset-bottom, 0px) + 12px)' }}
      >
        {actionError && (
          <div className="rounded-md bg-red-500/15 border border-red-400/40 px-3 py-2 text-sm text-red-300">
            {actionError}
          </div>
        )}

        {/* P0 Driver Handoff & Navigation Contract (2026-11-15): expliziter Button —
            nur dieser setzt 'delivering', nie der QR-Scan allein (siehe ScanRedirect.tsx). */}
        {canStartDelivering && (
          <Button
            onClick={startDelivering}
            disabled={updateStatus.isPending}
            className="w-full h-14 text-base bg-orange-500 hover:bg-orange-600 active:bg-orange-700 text-white shadow-lg gap-2 disabled:bg-orange-700/50"
          >
            {updateStatus.isPending ? <Loader2 className="w-5 h-5 animate-spin" /> : <Bike className="w-5 h-5" />}
            Fahrt starten
          </Button>
        )}

        {/* Maps-Buttons IMMER aktiv — Navigation ist Info-Aktion, nicht Status-Change.
            Fahrer könnte z.B. nach Lieferung zurück zur Adresse müssen (Vergessenes). */}
        <div className="grid grid-cols-2 gap-2">
          <a
            href={appleMapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Apple Maps öffnen"
            className="h-14 rounded-md flex items-center justify-center gap-2 text-base font-medium shadow-lg transition active:scale-[0.98] bg-blue-500 hover:bg-blue-600 active:bg-blue-700 text-white"
          >
            <Navigation className="w-5 h-5" />
            Apple Maps
          </a>
          <a
            href={googleMapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Google Maps öffnen"
            className="h-14 rounded-md flex items-center justify-center gap-2 text-base font-medium shadow-lg transition active:scale-[0.98] bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white"
          >
            <Navigation className="w-5 h-5" />
            Google Maps
          </a>
        </div>
        <Button
          onClick={markDelivered}
          disabled={isDelivered || updateStatus.isPending || order.status !== 'delivering'}
          className="w-full h-14 text-base bg-amber-500 hover:bg-amber-600 active:bg-amber-700 text-white shadow-lg gap-2 disabled:bg-amber-700/50"
        >
          {updateStatus.isPending ? <Loader2 className="w-5 h-5 animate-spin" /> : <CheckCircle2 className="w-5 h-5" />}
          {isDelivered ? 'Geliefert ✓' : 'Geliefert + Bezahlt'}
        </Button>
        {!isDelivered && order.status !== 'delivering' && (
          <div className="text-center text-xs text-white/40">Erst nach „Fahrt starten" möglich.</div>
        )}
      </div>
    </FahrerShell>
  );
}

export default function FahrerLieferung() {
  return (
    <DriverGate>
      <FahrerLieferungInner />
    </DriverGate>
  );
}
