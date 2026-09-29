import { Card } from '@/components/ui/card';
import { BarChart3, TrendingUp, Users, Clock, AlertCircle, Flame } from 'lucide-react';
import { useAdminQrList } from '@/hooks/admin/useAdminQr';
import { useAdminToken } from '@/hooks/admin/useAdminToken';
import { useOrders, useRealtimeOrders } from '@/hooks/useOrders';
import { useMemo } from 'react';
import { motion } from 'framer-motion';

const WEEKDAYS = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];

function formatEuro(cents: number): string {
  return (cents / 100).toFixed(2) + ' €';
}

/**
 * Bucket orders into a 7×24 grid (last 7 days × hours of day).
 * [dayOffset][hour] = { count, revenueCents }
 */
function buildHeatmap(
  orders: Array<{ createdAt: string; total: number; status: string }>
): Array<Array<{ count: number; revenueCents: number }>> {
  const grid: Array<Array<{ count: number; revenueCents: number }>> = Array.from(
    { length: 7 },
    () => Array.from({ length: 24 }, () => ({ count: 0, revenueCents: 0 }))
  );
  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  for (const o of orders) {
    if (o.status === 'cancelled') continue;
    const d = new Date(o.createdAt);
    const daysDiff = Math.floor((todayStart.getTime() - new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()) / 86400000);
    if (daysDiff < 0 || daysDiff > 6) continue;
    const slot = 6 - daysDiff; // row 0 = oldest, row 6 = today
    grid[slot][d.getHours()].count += 1;
    grid[slot][d.getHours()].revenueCents += Number(o.total);
  }
  return grid;
}

export function Analytics() {
  const { token } = useAdminToken();
  const { data: qrs } = useAdminQrList(token);
  const { data: orders } = useOrders();
  useRealtimeOrders();

  const byType = (qrs ?? []).reduce<Record<string, { scans: number; count: number }>>(
    (acc, q) => {
      if (!acc[q.type]) acc[q.type] = { scans: 0, count: 0 };
      acc[q.type].scans += q.scansTotal;
      acc[q.type].count += 1;
      return acc;
    },
    {}
  );

  const totalScans = Object.values(byType).reduce((s, x) => s + x.scans, 0);
  const topByScans = [...(qrs ?? [])].sort((a, b) => b.scansTotal - a.scansTotal).slice(0, 5);

  const valid = (orders ?? []).filter(o => o.status !== 'cancelled');
  const revenue7d = valid
    .filter(o => Date.now() - new Date(o.createdAt).getTime() < 7 * 86400000)
    .reduce((s, o) => s + Number(o.total), 0);
  const orders7d = valid.filter(
    o => Date.now() - new Date(o.createdAt).getTime() < 7 * 86400000
  ).length;
  const avgOrderCents = orders7d > 0 ? Math.round(revenue7d / orders7d) : 0;
  const uniquePhones = new Set(valid.map(o => o.customerPhone)).size;

  const heatmap = useMemo(() => buildHeatmap(valid), [valid]);
  const maxSlot = Math.max(1, ...heatmap.flat().map(c => c.count));
  const peakCell = heatmap
    .flatMap((row, d) => row.map((c, h) => ({ d, h, ...c })))
    .sort((a, b) => b.count - a.count)[0];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-semibold tracking-tight mb-1">Analytics</h2>
        <p className="text-sm text-white/50">
          Marketing-Attribution über QR-Kanäle · Live-Umsatz · 7-Tage-Heatmap
        </p>
      </div>

      <div className="grid md:grid-cols-4 gap-4">
        <Card className="p-5 bg-white/[0.02] border-white/10">
          <BarChart3 className="w-4 h-4 text-[#C8A951] mb-3" />
          <div className="text-2xl font-semibold tabular-nums">{formatEuro(revenue7d)}</div>
          <div className="text-xs text-white/40 mt-1">Umsatz 7 Tage</div>
        </Card>
        <Card className="p-5 bg-white/[0.02] border-white/10">
          <TrendingUp className="w-4 h-4 text-[#C8A951] mb-3" />
          <div className="text-2xl font-semibold tabular-nums">{formatEuro(avgOrderCents)}</div>
          <div className="text-xs text-white/40 mt-1">Ø Bestellwert</div>
        </Card>
        <Card className="p-5 bg-white/[0.02] border-white/10">
          <Users className="w-4 h-4 text-[#C8A951] mb-3" />
          <div className="text-2xl font-semibold tabular-nums">{uniquePhones}</div>
          <div className="text-xs text-white/40 mt-1">Einzigartige Kunden (gesamt)</div>
        </Card>
        <Card className="p-5 bg-white/[0.02] border-white/10">
          <Clock className="w-4 h-4 text-[#C8A951] mb-3" />
          <div className="text-2xl font-semibold tabular-nums">
            {peakCell && peakCell.count > 0
              ? `${WEEKDAYS[(new Date().getDay() - (6 - peakCell.d) + 7) % 7]} ${peakCell.h}:00`
              : '—'}
          </div>
          <div className="text-xs text-white/40 mt-1">
            {peakCell && peakCell.count > 0
              ? `Spitze · ${peakCell.count} Bestellungen`
              : 'Noch keine Daten'}
          </div>
        </Card>
      </div>

      <Card className="p-5 bg-white/[0.02] border-white/10 overflow-hidden">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-sm font-semibold flex items-center gap-2">
              <Flame className="w-3.5 h-3.5 text-[#C8A951]" />
              Umsatz-Heatmap · letzte 7 Tage
            </h3>
            <p className="text-[10px] text-white/40 mt-0.5">
              Dunkel = wenig · Hell = viel · Farbe = relativ zum Peak dieser Woche
            </p>
          </div>
          <div className="text-[10px] text-white/40">
            {orders7d} Bestellungen · {formatEuro(revenue7d)}
          </div>
        </div>

        <div className="flex gap-1 text-[9px] text-white/30 mb-1 pl-6">
          {Array.from({ length: 24 }, (_, h) =>
            h % 3 === 0 ? (
              <div key={h} className="flex-1 text-center">{h}</div>
            ) : (
              <div key={h} className="flex-1" />
            )
          )}
        </div>

        <div className="space-y-0.5">
          {heatmap.map((row, d) => {
            const dateLabel = new Date(Date.now() - (6 - d) * 86400000);
            return (
              <div key={d} className="flex gap-1 items-center">
                <div className="w-5 text-[10px] text-white/40 text-right">
                  {WEEKDAYS[dateLabel.getDay()]}
                </div>
                {row.map((cell, h) => {
                  const intensity = cell.count / maxSlot;
                  return (
                    <motion.div
                      key={h}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ delay: (d * 24 + h) * 0.002 }}
                      title={
                        cell.count > 0
                          ? `${dateLabel.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit' })} ${h}:00 — ${cell.count} Bestellungen · ${formatEuro(cell.revenueCents)}`
                          : `${dateLabel.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit' })} ${h}:00 — keine Bestellung`
                      }
                      className={`flex-1 aspect-square rounded-sm border transition ${
                        cell.count === 0
                          ? 'bg-white/[0.02] border-white/5'
                          : 'border-white/10'
                      }`}
                      style={
                        cell.count === 0
                          ? undefined
                          : {
                              backgroundColor: `rgba(200, 169, 81, ${0.12 + intensity * 0.7})`,
                            }
                      }
                    />
                  );
                })}
              </div>
            );
          })}
        </div>
      </Card>

      <div className="grid md:grid-cols-2 gap-4">
        <Card className="p-5 bg-white/[0.02] border-white/10">
          <h3 className="text-sm font-semibold mb-4">QR-Scans pro Kanal</h3>
          {Object.keys(byType).length === 0 ? (
            <p className="text-xs text-white/30">Noch keine Scans</p>
          ) : (
            <div className="space-y-3">
              {Object.entries(byType)
                .sort((a, b) => b[1].scans - a[1].scans)
                .map(([type, stats]) => {
                  const pct = totalScans > 0 ? (stats.scans / totalScans) * 100 : 0;
                  return (
                    <div key={type}>
                      <div className="flex items-baseline justify-between text-xs mb-1">
                        <span className="text-white/70 capitalize">{type}</span>
                        <span className="text-white/40 tabular-nums">
                          {stats.scans} · {stats.count} QR
                        </span>
                      </div>
                      <div className="h-1.5 rounded-full bg-white/5 overflow-hidden">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${pct}%` }}
                          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
                          style={{ background: 'linear-gradient(to right, rgba(200,169,81,0.6), #C8A951)' }}
                        />
                      </div>
                    </div>
                  );
                })}
            </div>
          )}
        </Card>

        <Card className="p-5 bg-white/[0.02] border-white/10">
          <h3 className="text-sm font-semibold mb-4">Top 5 QR-Codes</h3>
          {topByScans.length === 0 ? (
            <p className="text-xs text-white/30">Noch keine Daten</p>
          ) : (
            <div className="space-y-2">
              {topByScans.map((q, i) => (
                <div
                  key={q.slug}
                  className="flex items-center justify-between py-2 border-b border-white/5 last:border-0"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="text-xs text-white/30 tabular-nums w-4">{i + 1}</span>
                    <div className="min-w-0">
                      <div className="font-mono text-sm truncate">{q.slug}</div>
                      {q.label && (
                        <div className="text-[10px] text-white/40 truncate">{q.label}</div>
                      )}
                    </div>
                  </div>
                  <div className="text-sm font-semibold tabular-nums">{q.scansTotal}</div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      <Card className="p-5 border-[rgba(200,169,81,0.2)]" style={{ background: 'rgba(200,169,81,0.04)' }}>
        <div className="flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-[#C8A951] shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-medium text-[#C8A951] mb-1">Phase 2 — Conversion-Tracking</p>
            <p className="text-xs text-white/50">
              Zuordnung „QR-Scan → Bestellung" via Session-Cookie, Kohorten, GA4/Meta-Pixel-
              Integration pro Tenant.
            </p>
          </div>
        </div>
      </Card>
    </div>
  );
}
