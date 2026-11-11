import { useEffect, useState } from 'react';
import { useLocation, useRoute } from 'wouter';
import { Loader2, AlertTriangle } from 'lucide-react';

/**
 * QR-Scan-Landing. Sehr leichtgewichtig:
 *  1. Setzt status='delivering' (sofern aktuell pending|confirmed|preparing)
 *  2. Redirect zu /fahrer/lieferung/:id
 *
 * Kein Layout, keine Daten-UI — das macht FahrerLieferung.
 *
 * Fahrer haben beim Scan noch kein Token im Browser, daher bewusst ohne
 * Login — aber Besitznachweis ist der kryptographisch zufällige scanToken aus
 * dem QR-Code, nicht die (erratbare/durchzählbare) Order-ID, und die Antwort
 * ist PII-frei (P0-1/P0-2b, 2026-11-10).
 */
export default function ScanRedirect() {
  const [match, params] = useRoute('/scan/:token');
  const [, navigate] = useLocation();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!match || !params?.token) return;
    const token = params.token;
    let cancelled = false;
    (async () => {
      const res = await fetch(`/api/orders/scan/${token}`);
      if (cancelled) return;
      if (!res.ok) { setError('Bestellung nicht gefunden'); return; }

      // Auto-Transition zu 'delivering' nur wenn sinnvoll — Server prüft erneut.
      const transition = await fetch(`/api/orders/scan/${token}/delivering`, { method: 'POST' });
      if (cancelled) return;
      const result = await transition.json().catch(() => null);
      if (!transition.ok || !result?.id) { setError('Bestellung nicht gefunden'); return; }
      // Die numerische ID allein ist nach dem Scan unkritisch (Wissen != Zugriff):
      // /fahrer/lieferung/:id liest die Daten weiterhin nur über staffFetch + Fahrer-Token.
      navigate(`/fahrer/lieferung/${result.id}`);
    })();
    return () => { cancelled = true; };
  }, [match, params?.token, navigate]);

  if (error) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-3 bg-neutral-950 text-white p-6 text-center">
        <AlertTriangle className="w-12 h-12 text-red-400" />
        <div className="text-lg font-semibold">{error}</div>
      </div>
    );
  }
  return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-3 bg-neutral-950 text-white">
      <Loader2 className="w-8 h-8 animate-spin text-emerald-400" />
      <div className="text-sm text-white/60">Übernehme Bestellung…</div>
    </div>
  );
}
