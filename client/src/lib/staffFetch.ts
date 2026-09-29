/**
 * fetch() für Personal-Endpunkte (Admin & Fahrer).
 * Hängt automatisch das Token der angemeldeten Rolle an. Tokens liegen nur in
 * sessionStorage (Tab-gebunden, verschwindet beim Schließen).
 */
export const ADMIN_TOKEN_KEY = 'admin_token';
export const DRIVER_TOKEN_KEY = 'driver_token';

function read(key: string): string | null {
  try {
    return typeof window === 'undefined' ? null : sessionStorage.getItem(key);
  } catch {
    return null;
  }
}

export function staffHeaders(init?: HeadersInit): Headers {
  const headers = new Headers(init);
  const admin = read(ADMIN_TOKEN_KEY);
  const driver = read(DRIVER_TOKEN_KEY);
  if (admin) headers.set('X-Admin-Token', admin);
  else if (driver) headers.set('X-Driver-Token', driver);
  return headers;
}

export function staffFetch(input: RequestInfo, init: RequestInit = {}): Promise<Response> {
  const headers = staffHeaders(init.headers);
  if (init.body && !headers.has('Content-Type')) headers.set('Content-Type', 'application/json');
  return fetch(input, { ...init, headers });
}

/** Prüft ein Token gegen den Server. Liefert die Rolle oder null (fail-closed). */
export async function probeStaffToken(
  kind: 'admin' | 'driver',
  token: string,
): Promise<'admin' | 'driver' | null> {
  const res = await fetch('/api/staff/session', {
    headers: { [kind === 'admin' ? 'X-Admin-Token' : 'X-Driver-Token']: token },
  });
  if (res.status !== 200) return null;
  const body = (await res.json().catch(() => null)) as { role?: string } | null;
  return body?.role === 'admin' || body?.role === 'driver' ? body.role : null;
}
