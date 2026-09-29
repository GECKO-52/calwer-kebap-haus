import { useEffect, useState, type ReactElement } from 'react';
import { probeStaffToken } from '@/lib/staffFetch';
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
  Tag,
  SlidersHorizontal,
  Menu,
} from 'lucide-react';
import { Sheet, SheetContent, SheetTitle } from '@/components/ui/sheet';
import { Settings } from './Settings';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useAdminToken } from '@/hooks/admin/useAdminToken';
import { Overview } from './Overview';
import { Orders } from './Orders';
import { Qr } from './Qr';
import { MenuEditor } from './MenuEditor';
import { Voice } from './Voice';
import { Fahrer } from './Fahrer';
import { WalletAdmin } from './WalletAdmin';
import { Analytics } from './Analytics';
import { Deals } from './Deals';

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
  { path: '/admin/menu', label: 'Menü-Editor', icon: UtensilsCrossed, component: MenuEditor, accent: 'text-yellow-400' },
  { path: '/admin/einstellungen', label: 'Preise & Lieferung', icon: SlidersHorizontal, component: Settings, accent: 'text-amber-300' },
  { path: '/admin/qr', label: 'QR-Codes', icon: QrCode, component: Qr, accent: 'text-emerald-400' },
  { path: '/admin/deals', label: 'Sparmenü', icon: Tag, component: Deals, accent: 'text-amber-400' },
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
    // probe the admin API with this pin — 401 = falsch, alles andere = korrekt
    // Nur ein ausdrückliches OK mit Rolle "admin" entsperrt (fail-closed).
    const role = await probeStaffToken('admin', pin).catch(() => null);
    if (role === 'admin') {
      onUnlock(pin);
      setError(false);
    } else {
      setError(true);
      setPin('');
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4" style={{ background: "#060606" }}>
      <div className="w-full max-w-sm" style={{ border: "1px solid rgba(200,169,81,0.2)", background: "#0a0a0a", padding: "40px" }}>
        {/* Brand */}
        <div className="text-center mb-8">
          <div className="flex items-center justify-center gap-2 mb-4">
            <div style={{ width: "32px", height: "1px", background: "rgba(200,169,81,0.4)" }} />
            <p className="text-[9px] tracking-[0.5em] uppercase" style={{ color: "rgba(200,169,81,0.5)" }}>Calwer Kebap Haus</p>
            <div style={{ width: "32px", height: "1px", background: "rgba(200,169,81,0.4)" }} />
          </div>
          <div className="flex items-center justify-center mb-4">
            <div style={{
              width: 52, height: 52,
              border: "1px solid rgba(200,169,81,0.3)",
              display: "flex", alignItems: "center", justifyContent: "center",
            }}>
              <Lock className="w-5 h-5" style={{ color: "#C8A951" }} />
            </div>
          </div>
          <h2 style={{ fontFamily: '"Bebas Neue", "Arial Black", sans-serif', fontSize: "2rem", color: "#C8A951", letterSpacing: "0.1em", fontWeight: 400 }}>
            Admin Access
          </h2>
          <p className="text-[10px] tracking-[0.3em] uppercase mt-1" style={{ color: "rgba(255,255,255,0.25)" }}>Backoffice · Calwer Platform</p>
        </div>

        <form onSubmit={submit} className="space-y-5">
          <div>
            <label className="block text-[9px] tracking-[0.4em] uppercase mb-2" style={{ color: "rgba(200,169,81,0.5)" }}>PIN</label>
            <input
              type="password"
              inputMode="numeric"
              autoFocus
              value={pin}
              onChange={e => setPin(e.target.value)}
              placeholder="••••"
              className="w-full bg-transparent text-center tracking-[1em] text-xl outline-none py-3"
              style={{
                borderBottom: "1px solid rgba(200,169,81,0.25)",
                color: "#C8A951",
                fontFamily: '"Bebas Neue", monospace',
                transition: "border-color 0.2s",
              }}
              onFocus={e => (e.target as HTMLInputElement).style.borderBottomColor = "#C8A951"}
              onBlur={e => (e.target as HTMLInputElement).style.borderBottomColor = "rgba(200,169,81,0.25)"}
            />
          </div>
          {error && (
            <p className="text-[10px] tracking-[0.3em] uppercase text-center" style={{ color: "rgba(255,80,80,0.8)" }}>Falscher PIN</p>
          )}
          <button
            type="submit"
            className="w-full py-3 text-xs tracking-[0.4em] uppercase font-black mt-2"
            style={{ background: "#C8A951", color: "#000", transition: "opacity 0.2s" }}
            onMouseEnter={e => (e.currentTarget as HTMLButtonElement).style.opacity = "0.85"}
            onMouseLeave={e => (e.currentTarget as HTMLButtonElement).style.opacity = "1"}
          >
            Entsperren
          </button>
        </form>
      </div>
    </div>
  );
}

function SidebarNav({
  currentPath,
  onLogout,
  onNavigate,
  className = 'w-60 shrink-0 hidden lg:flex flex-col',
}: {
  currentPath: string;
  onLogout: () => void;
  onNavigate?: () => void;
  className?: string;
}) {
  return (
    <aside aria-label="Admin-Navigation" className={className} style={{ background: "#080808", borderRight: "1px solid rgba(200,169,81,0.1)" }}>
      {/* Brand */}
      <div className="p-5 flex items-center gap-3" style={{ borderBottom: "1px solid rgba(200,169,81,0.08)" }}>
        <div style={{ width: 36, height: 36, border: "1px solid rgba(200,169,81,0.3)", display: "flex", alignItems: "center", justifyContent: "center" }}>
          <Store className="w-4 h-4" style={{ color: "#C8A951" }} />
        </div>
        <div>
          <div className="text-sm font-semibold leading-none" style={{ color: "#fff", fontFamily: '"Bebas Neue", sans-serif', letterSpacing: "0.06em", fontSize: "1rem" }}>Calwer Platform</div>
          <div className="text-[9px] tracking-[0.3em] uppercase mt-1" style={{ color: "rgba(200,169,81,0.4)" }}>Backoffice</div>
        </div>
      </div>

      <nav className="flex-1 p-3 space-y-0.5">
        {NAV.map(item => {
          const active = currentPath === item.path || (item.path !== '/admin' && currentPath.startsWith(item.path));
          const Icon = item.icon;
          return (
            <Link
              key={item.path}
              href={item.path}
              aria-current={active ? 'page' : undefined}
              onClick={onNavigate}
              className="relative flex items-center gap-3 px-3 py-2.5 text-sm font-medium transition-all hover:!text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#C8A951]"
              style={{
                background: active ? "rgba(200,169,81,0.08)" : "transparent",
                color: active ? "#C8A951" : "rgba(255,255,255,0.72)",
                borderLeft: active ? "2px solid #C8A951" : "2px solid transparent",
                transition: "all 0.2s",
              }}
            >
              <Icon className="w-4 h-4" aria-hidden="true" />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="p-3" style={{ borderTop: "1px solid rgba(200,169,81,0.08)" }}>
        <button
          onClick={onLogout}
          type="button"
          className="w-full flex items-center gap-3 px-3 py-2 text-sm transition-colors text-white/70 hover:text-red-400 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#C8A951]"
        >
          <LogOut className="w-4 h-4" aria-hidden="true" />
          Abmelden
        </button>
      </div>
    </aside>
  );
}

function TopBar({ title, onMenu }: { title: string; onMenu: () => void }) {
  return (
    <header
      className="h-14 shrink-0 flex items-center px-4 sm:px-6 justify-between gap-3"
      style={{ borderBottom: "1px solid rgba(200,169,81,0.1)", background: "rgba(5,5,5,0.8)", backdropFilter: "blur(16px)" }}
    >
      <button
        type="button"
        onClick={onMenu}
        aria-label="Menü öffnen"
        className="lg:hidden -ml-1 p-2 text-white/85 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#C8A951]"
      >
        <Menu className="w-5 h-5" aria-hidden="true" />
      </button>
      <h1 className="mr-auto" style={{ fontFamily: '"Bebas Neue", "Arial Black", sans-serif', fontSize: "1.3rem", color: "#fff", letterSpacing: "0.06em", fontWeight: 400 }}>{title}</h1>
      <div className="flex items-center gap-2 text-xs" style={{ color: "rgba(200,169,81,0.5)" }}>
        <span className="w-1.5 h-1.5 animate-pulse" style={{ borderRadius: "50%", background: "#C8A951", display: "inline-block" }} />
        Live
      </div>
    </header>
  );
}

export default function AdminShell() {
  const [location] = useLocation();
  const { token, setToken, clear } = useAdminToken();
  const [menuOpen, setMenuOpen] = useState(false);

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
    <div className="min-h-screen flex text-white" style={{ background: "#060606" }}>
      <SidebarNav currentPath={location} onLogout={clear} />
      <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
        <SheetContent side="left" className="p-0 w-72 bg-[#080808] border-r-[rgba(200,169,81,0.2)]">
          <SheetTitle className="sr-only">Admin-Navigation</SheetTitle>
          <SidebarNav
            currentPath={location}
            onLogout={clear}
            onNavigate={() => setMenuOpen(false)}
            className="flex flex-col h-full w-full"
          />
        </SheetContent>
      </Sheet>
      <main className="flex-1 flex flex-col min-w-0">
        <TopBar title={active.label} onMenu={() => setMenuOpen(true)} />
        <div className="flex-1 overflow-y-auto">
          <AnimatePresence mode="wait">
            <motion.div
              key={location}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
              className="p-4 sm:p-6 max-w-[1400px] mx-auto"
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
