import { useMemo } from 'react';
import { Link } from 'wouter';
import { AnimatePresence, motion } from 'framer-motion';
import { useAdminQrList } from '@/hooks/admin/useAdminQr';
import { useAdminToken } from '@/hooks/admin/useAdminToken';
import { useOrders, useRealtimeOrders } from '@/hooks/useOrders';
import { useRecentOrders } from '@/hooks/useRecentOrders';
import {
  Clock,
  QrCode,
  ShoppingBag,
  Bike,
  Wallet,
  TrendingUp,
  Users,
} from 'lucide-react';
import { StatCard } from '@/components/admin/StatCard';
import { OrderFeedRow } from '@/components/admin/OrderFeedRow';
import { computeOrderStats, computeTrend } from '@shared/orderStats';
import { formatEur } from '@shared/formatters';

export function Overview() {
  const { token } = useAdminToken();
  const { data: qrs } = useAdminQrList(token);
  const { data: orders, isError, refetch } = useOrders();
  const {
    data: recentOrders,
    isLoading: recentLoading,
    isError: recentError,
  } = useRecentOrders(5);
  useRealtimeOrders();

  // Pure-function transform — tested separately in shared/orderStats. Keeps
  // the component thin: no date math, no aggregation, no side effects here.
  const stats = useMemo(() => {
    if (!orders) return null;
    return computeOrderStats(orders);
  }, [orders]);

  const totalScans = qrs?.reduce((s, q) => s + q.scansTotal, 0) ?? 0;
  const activeQrsCount = qrs?.filter(q => q.active).length ?? 0;

  // P0 Order Type + Pickup Workflow (2026-11-15): 'picked_up' ist für Pickup-Orders
  // genauso ein Abschluss wie 'delivered' für Delivery-Orders — sonst zählten
  // abgeholte Bestellungen hier für immer als "offen".
  const openOrdersCount =
    orders?.filter(o => o.status !== 'delivered' && o.status !== 'picked_up' && o.status !== 'cancelled').length ?? 0;
  const driversOutCount =
    orders?.filter(o => o.status === 'delivering').length ?? 0;

  const revenueTrend = stats
    ? computeTrend(stats.today.revenue, stats.sameDayLastWeek.revenue)
    : undefined;
  const customersTrend = stats
    ? computeTrend(stats.today.uniqueCustomers, stats.sameDayLastWeek.uniqueCustomers)
    : undefined;

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm text-white/40 mb-1">Willkommen zurück</p>
        <h2 className="text-2xl font-semibold tracking-tight">
          Calwer Pizza & Kebap · Dashboard
        </h2>
      </div>

      {isError && (
        <div
          role="alert"
          className="rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 flex items-center justify-between"
        >
          <div className="text-sm text-red-200">
            <strong className="font-semibold">
              Bestellungen konnten nicht geladen werden.
            </strong>{' '}
            Reload oder Supabase-Status prüfen.
          </div>
          <button
            onClick={() => refetch()}
            className="text-sm font-medium text-red-100 hover:text-white px-3 py-1 rounded bg-red-500/20 hover:bg-red-500/30"
          >
            Erneut versuchen
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        <StatCard
          label="Offene Bestellungen"
          value={openOrdersCount}
          hint={openOrdersCount === 0 ? 'Alles erledigt' : `${openOrdersCount} in Arbeit`}
          icon={ShoppingBag}
          accent="amber"
          href="/admin/orders"
        />

        <StatCard
          label="Umsatz heute"
          value={formatEur(stats?.today.revenue ?? 0)}
          hint={`${stats?.today.orderCount ?? 0} Bestellungen`}
          trend={revenueTrend}
          sparklineData={stats?.last7DaysRevenue}
          icon={TrendingUp}
          accent="emerald"
          href="/admin/analytics"
        />

        <StatCard
          label="Kunden heute"
          value={stats?.today.uniqueCustomers ?? 0}
          hint="unique nach Telefonnummer"
          trend={customersTrend}
          sparklineData={stats?.last7DaysCustomers}
          icon={Users}
          accent="violet"
        />

        <StatCard
          label="Fahrer unterwegs"
          value={driversOutCount}
          hint={driversOutCount === 0 ? 'Niemand unterwegs' : `${driversOutCount} auf Tour`}
          icon={Bike}
          accent="blue"
          href="/admin/fahrer"
        />

        <StatCard
          label="Aktive QR-Codes"
          value={activeQrsCount}
          hint={`${totalScans} Scans insgesamt`}
          icon={QrCode}
          accent="rose"
          href="/admin/qr"
        />

        <StatCard
          label="Wallet-Verbindlichkeit"
          value="—"
          hint="Phase 2"
          icon={Wallet}
          accent="slate"
          placeholder
        />
      </div>

      <section className="mt-6">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-base font-semibold text-white flex items-center gap-2">
            <Clock className="w-4 h-4 text-slate-400" />
            Letzte Bestellungen
          </h3>
          <Link
            href="/admin/orders"
            className="text-xs text-slate-400 hover:text-white transition-colors"
          >
            Alle anzeigen →
          </Link>
        </div>

        <div className="rounded-xl border border-white/5 bg-white/[0.01] overflow-hidden">
          {recentError && (
            <div className="p-4 text-sm text-red-300">
              Bestellungen konnten nicht geladen werden.
            </div>
          )}

          {!recentError && recentLoading && (
            <div className="p-8 text-center text-sm text-slate-500">
              Lade Bestellungen …
            </div>
          )}

          {!recentError &&
            !recentLoading &&
            (!recentOrders || recentOrders.length === 0) && (
              <div className="p-8 text-center">
                <div className="text-sm text-slate-400 mb-1">
                  Heute noch keine Bestellungen
                </div>
                <div className="text-xs text-slate-600">
                  Dein Laden wartet auf den ersten Kunden.
                </div>
              </div>
            )}

          {!recentError && !recentLoading && recentOrders && recentOrders.length > 0 && (
            <div className="divide-y divide-white/5">
              <AnimatePresence initial={false}>
                {recentOrders.map(order => (
                  <motion.div
                    key={order.id}
                    layout
                    initial={{ opacity: 0, y: -8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.25, ease: 'easeOut' }}
                  >
                    <OrderFeedRow order={order} />
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
