import { Card } from '@/components/ui/card';
import { BarChart3, TrendingUp, Users, Clock, AlertCircle } from 'lucide-react';
import { useAdminQrList } from '@/hooks/admin/useAdminQr';
import { useAdminToken } from '@/hooks/admin/useAdminToken';
import { motion } from 'framer-motion';

export function Analytics() {
  const { token } = useAdminToken();
  const { data: qrs } = useAdminQrList(token);

  const byType = (qrs ?? []).reduce<Record<string, { scans: number; count: number }>>((acc, q) => {
    if (!acc[q.type]) acc[q.type] = { scans: 0, count: 0 };
    acc[q.type].scans += q.scansTotal;
    acc[q.type].count += 1;
    return acc;
  }, {});

  const total = Object.values(byType).reduce((s, x) => s + x.scans, 0);
  const topByScans = [...(qrs ?? [])].sort((a, b) => b.scansTotal - a.scansTotal).slice(0, 5);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-semibold tracking-tight mb-1">Analytics</h2>
        <p className="text-sm text-white/50">Marketing-Attribution über QR-Kanäle · ROI-Tracking</p>
      </div>

      <div className="grid md:grid-cols-4 gap-4">
        <Card className="p-5 bg-white/[0.02] border-white/10">
          <BarChart3 className="w-4 h-4 text-cyan-400 mb-3" />
          <div className="text-2xl font-semibold tabular-nums">{total}</div>
          <div className="text-xs text-white/40 mt-1">QR-Scans insgesamt</div>
        </Card>
        <Card className="p-5 bg-white/[0.02] border-white/10 opacity-50">
          <TrendingUp className="w-4 h-4 text-cyan-400 mb-3" />
          <div className="text-2xl font-semibold tabular-nums">—</div>
          <div className="text-xs text-white/40 mt-1">Conversion-Rate</div>
        </Card>
        <Card className="p-5 bg-white/[0.02] border-white/10 opacity-50">
          <Users className="w-4 h-4 text-cyan-400 mb-3" />
          <div className="text-2xl font-semibold tabular-nums">—</div>
          <div className="text-xs text-white/40 mt-1">Unique Scanner</div>
        </Card>
        <Card className="p-5 bg-white/[0.02] border-white/10 opacity-50">
          <Clock className="w-4 h-4 text-cyan-400 mb-3" />
          <div className="text-2xl font-semibold tabular-nums">—</div>
          <div className="text-xs text-white/40 mt-1">Peak-Stunde</div>
        </Card>
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        <Card className="p-5 bg-white/[0.02] border-white/10">
          <h3 className="text-sm font-semibold mb-4">Scans pro Kanal</h3>
          {Object.keys(byType).length === 0 ? (
            <p className="text-xs text-white/30">Noch keine Scans</p>
          ) : (
            <div className="space-y-3">
              {Object.entries(byType)
                .sort((a, b) => b[1].scans - a[1].scans)
                .map(([type, stats]) => {
                  const pct = total > 0 ? (stats.scans / total) * 100 : 0;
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
                          className="h-full bg-gradient-to-r from-cyan-500 to-cyan-400"
                        />
                      </div>
                    </div>
                  );
                })}
            </div>
          )}
        </Card>

        <Card className="p-5 bg-white/[0.02] border-white/10">
          <h3 className="text-sm font-semibold mb-4">Top 5 Codes</h3>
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

      <Card className="p-5 bg-cyan-500/5 border-cyan-500/20">
        <div className="flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-cyan-300 shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-medium text-cyan-100 mb-1">Phase 2 — Deep Analytics</p>
            <p className="text-xs text-cyan-100/70">
              Session-Tracking (scan→order conversion), Kohorten, zeitbasierte Heatmaps,
              GA4/Meta-Pixel-Integration pro Tenant.
            </p>
          </div>
        </div>
      </Card>
    </div>
  );
}
