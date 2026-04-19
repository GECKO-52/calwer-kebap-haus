import { Card } from '@/components/ui/card';
import { Wallet, TrendingUp, Users, AlertCircle } from 'lucide-react';

const ROADMAP = [
  'Tabelle wallets + wallet_transactions auf Supabase',
  'Kundenkonto-Flow (Supabase Auth, Magic Link)',
  'Stripe-Aufladung mit Bonus-Staffel (10 % ab 50 €, 15 % ab 100 €)',
  'Teilzahlung Wallet + Karte im Checkout',
  'Admin-Ansicht: alle Guthaben, manuelles Aufladen, Transaktions-Log',
  'ZAG-konform als Einzweck-Gutschein (keine Auszahlung)',
];

export function WalletAdmin() {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-semibold tracking-tight mb-1">Wallet & Guthaben</h2>
        <p className="text-sm text-white/50">Prepaid-Stammkundenbindung mit Bonus-System</p>
      </div>

      <div className="grid md:grid-cols-3 gap-4 opacity-50 pointer-events-none">
        <Card className="p-5 bg-white/[0.02] border-white/10">
          <Wallet className="w-4 h-4 text-purple-400 mb-3" />
          <div className="text-2xl font-semibold tabular-nums">0 €</div>
          <div className="text-xs text-white/40 mt-1">Gesamt-Verbindlichkeit</div>
        </Card>
        <Card className="p-5 bg-white/[0.02] border-white/10">
          <Users className="w-4 h-4 text-purple-400 mb-3" />
          <div className="text-2xl font-semibold tabular-nums">0</div>
          <div className="text-xs text-white/40 mt-1">Aktive Wallets</div>
        </Card>
        <Card className="p-5 bg-white/[0.02] border-white/10">
          <TrendingUp className="w-4 h-4 text-purple-400 mb-3" />
          <div className="text-2xl font-semibold tabular-nums">0 €</div>
          <div className="text-xs text-white/40 mt-1">Aufladungen diese Woche</div>
        </Card>
      </div>

      <Card className="p-5 bg-purple-500/5 border-purple-500/20">
        <div className="flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-purple-300 shrink-0 mt-0.5" />
          <div className="flex-1">
            <p className="text-sm font-medium text-purple-100 mb-2">
              Wallet-Modul: Phase 2
            </p>
            <ol className="text-xs text-purple-100/70 space-y-1.5">
              {ROADMAP.map((step, i) => (
                <li key={i} className="flex gap-2">
                  <span className="text-purple-300/60 tabular-nums">{i + 1}.</span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </Card>
    </div>
  );
}
