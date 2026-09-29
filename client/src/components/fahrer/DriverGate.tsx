import { useEffect, useId, useState, type ReactNode } from 'react';
import { Bike } from 'lucide-react';
import { ADMIN_TOKEN_KEY, DRIVER_TOKEN_KEY, probeStaffToken } from '@/lib/staffFetch';

/**
 * Zugangssperre für die Fahrer-App. Fahrer melden sich mit dem Fahrer-PIN
 * (DRIVER_API_TOKEN) an; ein angemeldeter Admin kommt ebenfalls hinein.
 * Der PIN wird serverseitig geprüft und nur tab-gebunden gespeichert.
 */
export function DriverGate({ children }: { children: ReactNode }) {
  const [state, setState] = useState<'checking' | 'locked' | 'open'>('checking');
  const [pin, setPin] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const inputId = useId();
  const errorId = useId();

  useEffect(() => {
    let alive = true;
    (async () => {
      const admin = safeGet(ADMIN_TOKEN_KEY);
      const driver = safeGet(DRIVER_TOKEN_KEY);
      const ok =
        (admin && (await probeStaffToken('admin', admin).catch(() => null))) ||
        (driver && (await probeStaffToken('driver', driver).catch(() => null)));
      if (!alive) return;
      if (ok) setState('open');
      else {
        safeRemove(DRIVER_TOKEN_KEY);
        setState('locked');
      }
    })();
    return () => { alive = false; };
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!pin.trim() || busy) return;
    setBusy(true);
    setError(null);
    const role = await probeStaffToken('driver', pin.trim()).catch(() => null);
    setBusy(false);
    if (role === 'driver') {
      safeSet(DRIVER_TOKEN_KEY, pin.trim());
      setState('open');
    } else {
      setError('PIN falsch oder Server nicht erreichbar.');
      setPin('');
    }
  }

  if (state === 'open') return <>{children}</>;

  return (
    <main className="min-h-screen flex items-center justify-center p-4" style={{ background: '#060606' }}>
      <form
        onSubmit={submit}
        className="w-full max-w-sm p-8"
        style={{ border: '1px solid rgba(200,169,81,0.25)', background: '#0a0a0a' }}
        aria-busy={state === 'checking' || busy}
      >
        <div className="flex items-center justify-center mb-6" aria-hidden="true">
          <Bike className="w-8 h-8" style={{ color: '#C8A951' }} />
        </div>
        <h1 className="text-center text-2xl mb-6" style={{ fontFamily: '"Bebas Neue", "Arial Black", sans-serif', color: '#C8A951', letterSpacing: '0.08em' }}>
          Fahrer-Login
        </h1>
        {state === 'checking' ? (
          <p className="text-center text-white/80" role="status">Prüfe Anmeldung…</p>
        ) : (
          <>
            <label htmlFor={inputId} className="block text-sm text-white/85 mb-2">
              Fahrer-PIN
            </label>
            <input
              id={inputId}
              type="password"
              inputMode="numeric"
              autoComplete="current-password"
              autoFocus
              value={pin}
              onChange={e => setPin(e.target.value)}
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? errorId : undefined}
              className="w-full px-4 py-3 text-lg bg-black text-white outline-none focus-visible:ring-2 focus-visible:ring-[#C8A951]"
              style={{ border: '1px solid rgba(200,169,81,0.4)' }}
            />
            {error && (
              <p id={errorId} role="alert" className="mt-2 text-sm text-red-400">{error}</p>
            )}
            <button
              type="submit"
              disabled={busy || !pin.trim()}
              className="mt-6 w-full py-3 font-semibold text-black disabled:opacity-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C8A951]"
              style={{ background: '#C8A951' }}
            >
              {busy ? 'Prüfe…' : 'Anmelden'}
            </button>
          </>
        )}
      </form>
    </main>
  );
}

function safeGet(k: string) { try { return sessionStorage.getItem(k); } catch { return null; } }
function safeSet(k: string, v: string) { try { sessionStorage.setItem(k, v); } catch { /* privater Modus */ } }
function safeRemove(k: string) { try { sessionStorage.removeItem(k); } catch { /* ignore */ } }
