import { useAdminQrList } from '@/hooks/admin/useAdminQr';
import { useAdminToken } from '@/hooks/admin/useAdminToken';
import { Card } from '@/components/ui/card';
import { motion } from 'framer-motion';
import { QrCode, ShoppingBag, Bike, Wallet, TrendingUp, Users } from 'lucide-react';
import { Link } from 'wouter';

function Stat({
  label,
  value,
  icon: Icon,
  accent,
  href,
  hint,
}: {
  label: string;
  value: string | number;
  icon: typeof QrCode;
  accent: string;
  href: string;
  hint?: string;
}) {
  return (
    <Link href={href} className="block">
      <motion.div
        whileHover={{ y: -2 }}
        transition={{ type: 'spring', stiffness: 400, damping: 25 }}
      >
        <Card className="relative p-5 bg-white/[0.03] border-white/10 hover:border-white/20 transition overflow-hidden group cursor-pointer">
          <div className={`absolute -top-4 -right-4 w-24 h-24 rounded-full blur-2xl opacity-10 ${accent}`} />
          <div className="relative">
            <div className="flex items-start justify-between mb-4">
              <div className={`w-9 h-9 rounded-lg ${accent}/10 border ${accent}/20 flex items-center justify-center`}>
                <Icon className={`w-4 h-4 ${accent.replace('bg-', 'text-')}`} />
              </div>
            </div>
            <div className="text-3xl font-semibold tabular-nums tracking-tight">{value}</div>
            <div className="text-xs text-white/50 mt-1">{label}</div>
            {hint && <div className="text-[10px] text-white/30 mt-2">{hint}</div>}
          </div>
        </Card>
      </motion.div>
    </Link>
  );
}

export function Overview() {
  const { token } = useAdminToken();
  const { data: qrs } = useAdminQrList(token);

  const totalScans = qrs?.reduce((s, q) => s + q.scansTotal, 0) ?? 0;
  const activeQrs = qrs?.filter(q => q.active).length ?? 0;

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm text-white/40 mb-1">Willkommen zurück</p>
        <h2 className="text-2xl font-semibold tracking-tight">Calwer Pizza & Kebap · Dashboard</h2>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        <Stat label="Aktive QR-Codes" value={activeQrs} icon={QrCode} accent="bg-emerald-500" href="/admin/qr" hint={`${totalScans} Scans insgesamt`} />
        <Stat label="Offene Bestellungen" value="—" icon={ShoppingBag} accent="bg-orange-500" href="/admin/orders" hint="Wird live geladen" />
        <Stat label="Fahrer unterwegs" value="—" icon={Bike} accent="bg-blue-500" href="/admin/fahrer" hint="In Entwicklung" />
        <Stat label="Wallet-Verbindlichkeit" value="—" icon={Wallet} accent="bg-purple-500" href="/admin/wallet" hint="In Entwicklung" />
        <Stat label="Umsatz heute" value="—" icon={TrendingUp} accent="bg-cyan-500" href="/admin/analytics" hint="In Entwicklung" />
        <Stat label="Kunden heute" value="—" icon={Users} accent="bg-pink-500" href="/admin/analytics" hint="In Entwicklung" />
      </div>
    </div>
  );
}
