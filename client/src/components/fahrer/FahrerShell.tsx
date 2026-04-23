import { Link } from 'wouter';
import { Bike, ListChecks } from 'lucide-react';
import type { ReactNode } from 'react';

/**
 * Mobile-first Layout für Fahrer-Bereich. Bewusst minimal:
 * - Nur "Fahrer"-Branding + Link zur Tour-Übersicht
 * - KEINE Admin-Sidebar, KEIN Wallet, KEIN Analytics
 * - Volle Bildschirmhöhe, dark, safe-area-aware für iOS-Notch
 */
export function FahrerShell({ children }: { children: ReactNode }) {
  return (
    <div
      className="min-h-screen bg-neutral-950 text-white flex flex-col"
      style={{ paddingTop: 'env(safe-area-inset-top, 0px)' }}
    >
      <header className="px-4 py-3 border-b border-white/10 flex items-center justify-between bg-neutral-900/95 backdrop-blur sticky top-0 z-10">
        <Link href="/fahrer" className="flex items-center gap-2 active:opacity-70">
          <Bike className="w-5 h-5 text-emerald-400" />
          <span className="text-base font-semibold">Calwer Fahrer</span>
        </Link>
        <Link
          href="/fahrer"
          className="flex items-center gap-1.5 text-sm text-white/60 active:text-white px-2 py-1"
        >
          <ListChecks className="w-4 h-4" />
          Touren
        </Link>
      </header>
      <main className="flex-1">{children}</main>
    </div>
  );
}
