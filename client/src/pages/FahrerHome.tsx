import { Link } from 'wouter';
import { DriverGate } from '@/components/fahrer/DriverGate';
import { useOrders, useRealtimeOrders } from '@/hooks/useOrders';
import { FahrerShell } from '@/components/fahrer/FahrerShell';
import { Bike, ChevronRight, MapPin, Loader2, Sparkles, QrCode } from 'lucide-react';

const ACTIVE = new Set(['preparing', 'ready', 'delivering']);

function FahrerHomeInner() {
  const { data: orders, isLoading } = useOrders();
  useRealtimeOrders();

  // P0 Order Type + Pickup Workflow (2026-11-15): Pickup-Orders haben keinen Fahrer —
  // vorher tauchte JEDE Order mit passendem status hier auf, unabhängig vom orderType.
  const active = (orders ?? []).filter(o => o.orderType === 'delivery' && ACTIVE.has(o.status));
  const deliveredToday = (orders ?? []).filter(o => {
    if (o.status !== 'delivered') return false;
    return new Date(o.updatedAt).toDateString() === new Date().toDateString();
  });
  const collectedTodayCents = deliveredToday
    .filter(o => o.paymentMethod === 'cash')
    .reduce((s, o) => s + Number(o.total), 0);

  return (
    <FahrerShell>
      <div className="px-4 py-4 max-w-md mx-auto space-y-5">
        {/* Großer Scan-Button — Hauptaktion */}
        <Link
          href="/fahrer/scan"
          className="flex items-center justify-center gap-3 w-full h-16 rounded-2xl bg-emerald-500 hover:bg-emerald-600 active:bg-emerald-700 text-white text-lg font-semibold shadow-lg shadow-emerald-500/30 transition active:scale-[0.99]"
        >
          <QrCode className="w-6 h-6" />
          QR-Code scannen
        </Link>

        {/* Heute-Statistik */}
        <section className="rounded-2xl bg-emerald-500/10 border border-emerald-400/30 p-4 flex items-center justify-between">
          <div>
            <div className="text-[10px] uppercase tracking-wider text-white/60">Heute kassiert</div>
            <div className="text-2xl font-bold text-emerald-300 tabular-nums">
              {(collectedTodayCents / 100).toFixed(2).replace('.', ',')} €
            </div>
          </div>
          <div className="text-right">
            <div className="text-[10px] uppercase tracking-wider text-white/60">Geliefert</div>
            <div className="text-2xl font-bold tabular-nums">{deliveredToday.length}</div>
          </div>
        </section>

        {/* Aktive Touren */}
        <section>
          <div className="flex items-center justify-between mb-2">
            <h2 className="text-sm font-semibold text-white/80 uppercase tracking-wider">Meine Touren</h2>
            <span className="text-xs text-white/50">{active.length} offen</span>
          </div>

          {isLoading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="w-6 h-6 animate-spin text-emerald-400" />
            </div>
          ) : active.length === 0 ? (
            <div className="rounded-2xl bg-white/5 border border-white/10 p-8 text-center">
              <Sparkles className="w-8 h-8 text-white/30 mx-auto mb-2" />
              <div className="text-sm text-white/60">Keine offenen Touren</div>
              <div className="text-xs text-white/40 mt-1">QR-Code auf einem Beleg scannen, um zu starten.</div>
            </div>
          ) : (
            <ul className="space-y-2">
              {active.map(o => (
                <li key={o.id}>
                  <Link
                    href={`/fahrer/lieferung/${o.id}`}
                    className="block rounded-2xl bg-white/5 border border-white/10 p-4 active:bg-white/10"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="text-xs font-mono text-white/60">{o.orderNumber}</span>
                          <span
                            className={`text-[10px] px-1.5 py-0.5 rounded-full border ${
                              o.status === 'delivering'
                                ? 'bg-orange-500/15 text-orange-300 border-orange-400/40'
                                : o.status === 'ready'
                                ? 'bg-cyan-500/15 text-cyan-300 border-cyan-400/40'
                                : 'bg-purple-500/15 text-purple-300 border-purple-400/40'
                            }`}
                          >
                            {o.status === 'delivering' ? 'Unterwegs' : o.status === 'ready' ? 'Bereit' : 'Vorbereitung'}
                          </span>
                        </div>
                        <div className="font-semibold truncate">{o.customerName}</div>
                        <div className="flex items-center gap-1 text-xs text-white/60 mt-0.5">
                          <MapPin className="w-3 h-3 shrink-0" />
                          <span className="truncate">
                            {o.deliveryStreet} {o.deliveryHouseNumber}, {o.deliveryPostalCode}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-base font-semibold tabular-nums text-emerald-300">
                          {(o.total / 100).toFixed(2).replace('.', ',')} €
                        </span>
                        <ChevronRight className="w-5 h-5 text-white/30" />
                      </div>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <div className="text-center text-xs text-white/30 pt-4">
          <Bike className="w-4 h-4 inline mr-1" />
          Calwer Pizza & Kebaphaus
        </div>
      </div>
    </FahrerShell>
  );
}

export default function FahrerHome() {
  return (
    <DriverGate>
      <FahrerHomeInner />
    </DriverGate>
  );
}
