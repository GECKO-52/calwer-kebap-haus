import { useEffect, useState } from 'react';
import { useLocation, useRoute } from 'wouter';
import { supabase } from '@/lib/supabase';
import { Loader2, AlertTriangle } from 'lucide-react';

/**
 * QR-Scan-Landing. Sehr leichtgewichtig:
 *  1. Setzt status='delivering' (sofern aktuell pending|confirmed|preparing)
 *  2. Redirect zu /fahrer/lieferung/:id
 *
 * Kein Layout, keine Daten-UI — das macht FahrerLieferung.
 */
export default function ScanRedirect() {
  const [match, params] = useRoute('/scan/:id');
  const [, navigate] = useLocation();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!match || !params?.id) return;
    const id = Number(params.id);
    if (!Number.isFinite(id) || !supabase) {
      setError('Ungültige Bestellung');
      return;
    }
    let cancelled = false;
    (async () => {
      // Aktuellen Status lesen
      const { data: o, error: oErr } = await supabase!
        .from('orders')
        .select('id, status')
        .eq('id', id)
        .single();
      if (cancelled) return;
      if (oErr || !o) { setError('Bestellung nicht gefunden'); return; }

      // Auto-Transition zu 'delivering' nur wenn sinnvoll
      const transitionable = ['pending', 'confirmed', 'preparing'];
      if (transitionable.includes(o.status)) {
        await supabase!
          .from('orders')
          .update({ status: 'delivering' })
          .eq('id', id);
      }
      if (!cancelled) navigate(`/fahrer/lieferung/${id}`);
    })();
    return () => { cancelled = true; };
  }, [match, params?.id, navigate]);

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
