import { useEffect, useState } from 'react';

const STORAGE_KEY = 'admin_token';
const LEGACY_KEY = 'admin_auth';

/**
 * The admin token the browser sends in X-Admin-Token. For the dev build this
 * is the PIN (as configured on the server via ADMIN_API_TOKEN). We mirror the
 * legacy `admin_auth=true` flag so the existing PIN gate keeps working.
 */
export function useAdminToken(): { token: string | null; setToken: (t: string) => void; clear: () => void } {
  const [token, setTokenState] = useState<string | null>(() => {
    if (typeof window === 'undefined') return null;
    return sessionStorage.getItem(STORAGE_KEY);
  });

  useEffect(() => {
    // Backfill legacy session flag so the old pages continue to unlock.
    if (token && typeof window !== 'undefined') {
      sessionStorage.setItem(LEGACY_KEY, 'true');
    }
  }, [token]);

  function setToken(next: string) {
    sessionStorage.setItem(STORAGE_KEY, next);
    sessionStorage.setItem(LEGACY_KEY, 'true');
    setTokenState(next);
  }

  function clear() {
    sessionStorage.removeItem(STORAGE_KEY);
    sessionStorage.removeItem(LEGACY_KEY);
    setTokenState(null);
  }

  return { token, setToken, clear };
}

// PA-0 Admin Control Center (2026-11-15): manche Admin-Routen (categories, products,
// voice/agents, …) sprechen direkt mit Supabase. Ist dieses Projekt nicht erreichbar,
// hängt der DNS-/TCP-Connect-Versuch dort serverseitig ~7s, bevor ein 500 zurückkommt
// — mit react-querys Default-Retry also ~15s, bevor der Owner überhaupt einen Fehler
// sieht (gemessen: "Lade Menü …"/"Lade Agents …" stand 15s lang unverändert da, kein
// Bug, nur ein unbegrenztes Warten). ADMIN_FETCH_TIMEOUT_MS deckelt das clientseitig,
// damit ein Fehlerzustand spürbar schneller sichtbar wird (CLARITY → SPEED, Mission-
// Priorität). Für bewusst länger laufende Aktionen (z.B. Bild-Export) kann die/der
// Aufrufer*in ein eigenes `signal` übergeben, das hat dann Vorrang.
const ADMIN_FETCH_TIMEOUT_MS = 6000;

export function adminFetch(token: string | null, input: RequestInfo, init: RequestInit = {}) {
  const headers = new Headers(init.headers);
  if (token) headers.set('X-Admin-Token', token);
  if (init.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  const signal = init.signal ?? AbortSignal.timeout(ADMIN_FETCH_TIMEOUT_MS);
  return fetch(input, { ...init, headers, signal });
}
