import { useMemo } from 'react';
import { useAdminQrList } from '@/hooks/admin/useAdminQr';
import { useAdminToken } from '@/hooks/admin/useAdminToken';
import { useOrders, useRealtimeOrders } from '@/hooks/useOrders';
import { QrCode, ShoppingBag, Bike, Wallet, TrendingUp, Users } from 'lucide-react';
import { StatCard } from '@/components/admin/StatCard';
import { computeOrderStats, computeTrend } from '@shared/orderStats';
import { formatEur } from '@shared/formatters';

export function Overview() {
  const { token } = useAdminToken();
  const { data: qrs } = useAdminQrList(token);
  const { data: orders, isError, refetch } = useOrders();
  useRealtimeOrders();

  // Pure-function transform — tested separately in shared/orderStats. Keeps
  // the component thin: no date math, no aggregation, no side effects here.
  const stats = useMemo(() => {
    if (!orders) return null;
    return computeOrderStats(orders);
  }, [orders]);

  const totalScans = qrs?.reduce((s, q) => s + q.scansTotal, 0) ?? 0;
  const activeQrsCount = qrs?.filter(q => q.active).length ?? 0;

  const openOrdersCount =
    orders?.filter(o => o.status !== 'delivered' && o.status !== 'cancelled').length ?? 0;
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
    </div>
  );
}
