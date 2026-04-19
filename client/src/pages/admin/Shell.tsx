import { useEffect, useState, type ReactElement } from 'react';
import { Link, Route, Switch, useLocation } from 'wouter';
import { motion, AnimatePresence } from 'framer-motion';
import {
  LayoutDashboard,
  ShoppingBag,
  QrCode,
  Bike,
  Wallet,
  BarChart3,
  LogOut,
  Lock,
  Store,
  UtensilsCrossed,
  Mic,
} from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useAdminToken } from '@/hooks/admin/useAdminToken';
import { Overview } from './Overview';
import { Orders } from './Orders';
import { Qr } from './Qr';
import { MenuImport } from './MenuImport';
import { Voice } from './Voice';
import { Fahrer } from './Fahrer';
import { WalletAdmin } from './WalletAdmin';
import { Analytics } from './Analytics';

type NavItem = {
  path: string;
  label: string;
  icon: typeof LayoutDashboard;
  component: () => ReactElement;
  accent?: string;
};

const NAV: NavItem[] = [
  { path: '/admin', label: 'Übersicht', icon: LayoutDashboard, component: Overview },
  { path: '/admin/orders', label: 'Bestellungen', icon: ShoppingBag, component: Orders, accent: 'text-orange-400' },
  { path: '/admin/menu', label: 'Menü-Import', icon: UtensilsCrossed, component: MenuImport, accent: 'text-yellow-400' },
  { path: '/admin/qr', label: 'QR-Codes', icon: QrCode, component: Qr, accent: 'text-emerald-400' },
  { path: '/admin/voice', label: 'Voice-Agents', icon: Mic, component: Voice, accent: 'text-purple-400' },
  { path: '/admin/fahrer', label: 'Fahrer', icon: Bike, component: Fahrer, accent: 'text-blue-400' },
  { path: '/admin/wallet', label: 'Wallet', icon: Wallet, component: WalletAdmin, accent: 'text-purple-400' },
  { path: '/admin/analytics', label: 'Analytics', icon: BarChart3, component: Analytics, accent: 'text-cyan-400' },
];

function PinGate({ onUnlock }: { onUnlock: (pin: string) => void }) {
  const [pin, setPin] = useState('');
  const [error, setError] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    // probe the admin API with this pin
    const res = await fetch('/api/admin/qr', {
      headers: { 'X-Admin-Token': pin },
    });
    if (res.ok) {
      onUnlock(pin);
      setError(false);
    } else {
      setError(true);
      setPin('');
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-b from-neutral-950 to-black">
      <Card className="w-full max-w-sm p-8 bg-white/5 backdrop-blur border-white/10">
        <div className="flex items-center justify-center mb-6">
          <div className="w-12 h-12 rounded-full bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center">
            <Lock className="w-5 h-5 text-emerald-400" />
          </div>
        </div>
        <h2 className="text-xl font-semibold text-center mb-1">Admin-Bereich</h2>
        <p className="text-xs text-center text-white/50 mb-6">
          Calwer Platform · Backoffice
        </p>
        <form onSubmit={submit} className="space-y-4">
          <input
            type="password"
            inputMode="numeric"
            autoFocus
            value={pin}
            onChange={e => setPin(e.target.value)}
            placeholder="PIN"
            className="w-full px-4 py-3 bg-black/40 border border-white/10 rounded-lg text-center tracking-widest focus:outline-none focus:border-emerald-500/50 focus:ring-2 focus:ring-emerald-500/20"
          />
          {error && (
            <p className="text-xs text-red-400 text-center">Falscher PIN</p>
          )}
          <Button type="submit" className="w-full bg-emerald-500 hover:bg-emerald-600">
            Entsperren
          </Button>
        </form>
      </Card>
    </div>
  );
}

function SidebarNav({
  currentPath,
  onLogout,
}: {
  currentPath: string;
  onLogout: () => void;
}) {
  return (
    <aside className="w-60 shrink-0 border-r border-white/10 bg-black/40 backdrop-blur-xl flex flex-col">
      <div className="p-5 border-b border-white/10 flex items-center gap-3">
        <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-emerald-500 to-emerald-700 flex items-center justify-center shadow-lg shadow-emerald-500/20">
          <Store className="w-4 h-4 text-white" />
        </div>
        <div>
          <div className="text-sm font-semibold leading-none">Calwer Platform</div>
          <div className="text-[10px] text-white/50 mt-1 tracking-wide uppercase">
            Backoffice
          </div>
        </div>
      </div>

      <nav className="flex-1 p-3 space-y-1">
        {NAV.map(item => {
          const active = currentPath === item.path || (item.path !== '/admin' && currentPath.startsWith(item.path));
          const Icon = item.icon;
          return (
            <Link
              key={item.path}
              href={item.path}
              className={`
                group relative flex items-center gap-3 px-3 py-2.5 rounded-lg
                text-sm font-medium transition-all
                ${active
                  ? 'bg-white/5 text-white border border-white/10'
                  : 'text-white/60 hover:text-white hover:bg-white/5'}
              `}
            >
              {active && (
                <motion.div
                  layoutId="nav-highlight"
                  className="absolute left-0 top-2 bottom-2 w-0.5 rounded-full bg-emerald-500"
                  transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                />
              )}
              <Icon className={`w-4 h-4 ${active ? item.accent ?? 'text-emerald-400' : ''}`} />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="p-3 border-t border-white/10">
        <button
          onClick={onLogout}
          className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm text-white/50 hover:text-red-400 hover:bg-red-500/5 transition"
        >
          <LogOut className="w-4 h-4" />
          Abmelden
        </button>
      </div>
    </aside>
  );
}

function TopBar({ title }: { title: string }) {
  return (
    <header className="h-14 shrink-0 border-b border-white/10 bg-black/30 backdrop-blur flex items-center px-6 justify-between">
      <h1 className="text-base font-semibold tracking-tight">{title}</h1>
      <div className="flex items-center gap-2 text-xs text-white/40">
        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
        Live
      </div>
    </header>
  );
}

export default function AdminShell() {
  const [location] = useLocation();
  const { token, setToken, clear } = useAdminToken();

  useEffect(() => {
    document.body.classList.add('bg-black');
    return () => document.body.classList.remove('bg-black');
  }, []);

  if (!token) {
    return <PinGate onUnlock={setToken} />;
  }

  const active = NAV.find(n =>
    n.path === '/admin' ? location === '/admin' : location.startsWith(n.path)
  ) ?? NAV[0];

  return (
    <div className="min-h-screen flex bg-gradient-to-br from-neutral-950 via-black to-neutral-950 text-white">
      <SidebarNav currentPath={location} onLogout={clear} />
      <main className="flex-1 flex flex-col min-w-0">
        <TopBar title={active.label} />
        <div className="flex-1 overflow-y-auto">
          <AnimatePresence mode="wait">
            <motion.div
              key={location}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
              className="p-6 max-w-[1400px] mx-auto"
            >
              <Switch>
                {NAV.map(item => (
                  <Route key={item.path} path={item.path} component={item.component} />
                ))}
                <Route component={Overview} />
              </Switch>
            </motion.div>
          </AnimatePresence>
        </div>
      </main>
    </div>
  );
}
