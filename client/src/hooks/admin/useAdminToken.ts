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

export function adminFetch(token: string | null, input: RequestInfo, init: RequestInit = {}) {
  const headers = new Headers(init.headers);
  if (token) headers.set('X-Admin-Token', token);
  if (init.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  return fetch(input, { ...init, headers });
}
