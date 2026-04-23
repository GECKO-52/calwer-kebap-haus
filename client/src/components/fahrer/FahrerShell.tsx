import { Link, useLocation } from 'wouter';
import { Bike, ArrowLeft, RefreshCw } from 'lucide-react';
import type { ReactNode } from 'react';

/**
 * Mobile-first Layout für Fahrer-Bereich. Bewusst minimal:
 * - Detail-Page (/fahrer/lieferung/...): Back-Pfeil + "Touren" links, kein Refresh
 * - Übersicht (/fahrer): Branding links, Refresh rechts
 * - KEINE Admin-Sidebar, KEIN Wallet, KEIN Analytics
 */
export function FahrerShell({ children }: { children: ReactNode }) {
  const [location] = useLocation();
  const isDetailPage = location.startsWith('/fahrer/lieferung/');

  return (
    <div
      className="min-h-screen bg-neutral-950 text-white flex flex-col"
      style={{ paddingTop: 'env(safe-area-inset-top, 0px)' }}
    >
      <header className="px-4 py-3 border-b border-white/10 flex items-center justify-between bg-neutral-900/95 backdrop-blur sticky top-0 z-10">
        {isDetailPage ? (
          <Link
            href="/fahrer"
            className="flex items-center gap-2 active:opacity-70 -ml-1 p-1"
            aria-label="Zurück zu Touren"
          >
            <ArrowLeft className="w-5 h-5" />
            <span className="text-sm font-medium">Touren</span>
          </Link>
        ) : (
          <div className="flex items-center gap-2">
            <Bike className="w-5 h-5 text-emerald-400" />
            <span className="text-base font-semibold">Calwer Fahrer</span>
          </div>
        )}

        {!isDetailPage && (
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="text-white/60 active:text-white p-1"
            aria-label="Aktualisieren"
          >
            <RefreshCw className="w-5 h-5" />
          </button>
        )}
      </header>
      <main className="flex-1">{children}</main>
    </div>
  );
}
