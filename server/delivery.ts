import { BUSINESS } from '../shared/business';

/**
 * Liefergebiet nach echter Fahrstrecke (OpenRouteService, Server in der EU).
 *
 * - Ohne ORS_API_KEY oder bei Dienstausfall: `verified: false` → Bestellung wird
 *   NICHT blockiert (lieber eine Bestellung prüfen als 40 verlieren); Küche sieht
 *   „Entfernung ungeprüft“.
 * - Adressen werden weder geloggt noch dauerhaft gespeichert; nur ein
 *   In-Memory-Cache (24 h) des Ergebnisses je normalisierter Adresse.
 */
export interface DeliveryCheckResult {
  deliverable: boolean;
  routeKm: number | null;
  maxRouteKm: number;
  verified: boolean;
  reason?: 'OUTSIDE_DELIVERY_AREA' | 'ADDRESS_NOT_FOUND' | 'TEMPORARILY_UNAVAILABLE' | 'NOT_CONFIGURED';
}

export interface Address { street: string; houseNumber: string; postalCode: string; city: string }

type FetchLike = (url: string, init?: { headers?: Record<string, string>; signal?: AbortSignal }) =>
  Promise<{ ok: boolean; status: number; json(): Promise<any> }>;

const ORS = 'https://api.openrouteservice.org';
const TTL = 24 * 60 * 60 * 1000;

export function createDeliveryChecker(opts: { apiKey?: string; fetchImpl?: FetchLike; timeoutMs?: number } = {}) {
  const apiKey = opts.apiKey ?? process.env.ORS_API_KEY ?? '';
  const f: FetchLike = opts.fetchImpl ?? (globalThis.fetch as unknown as FetchLike);
  const timeoutMs = opts.timeoutMs ?? 4000;
  const cache = new Map<string, { at: number; km: number | null; found: boolean }>();
  let origin: [number, number] | null = null;

  async function get(url: string) {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), timeoutMs);
    try {
      const r = await f(url, { headers: { Authorization: apiKey, Accept: 'application/json' }, signal: ctrl.signal });
      if (!r.ok) throw new Error(`ORS ${r.status}`);
      return await r.json();
    } finally {
      clearTimeout(t);
    }
  }

  async function geocode(text: string): Promise<[number, number] | null> {
    const q = new URLSearchParams({ text, 'boundary.country': 'DE', size: '1', layers: 'address,street' });
    const j = await get(`${ORS}/geocode/search?${q}`);
    const c = j?.features?.[0]?.geometry?.coordinates;
    return Array.isArray(c) && c.length === 2 ? [Number(c[0]), Number(c[1])] : null;
  }

  async function routeKm(from: [number, number], to: [number, number]): Promise<number | null> {
    const q = new URLSearchParams({ start: `${from[0]},${from[1]}`, end: `${to[0]},${to[1]}` });
    const j = await get(`${ORS}/v2/directions/driving-car?${q}`);
    const m = j?.features?.[0]?.properties?.summary?.distance;
    return typeof m === 'number' ? Math.round(m / 100) / 10 : null; // 0,1 km genau
  }

  return async function check(addr: Address, maxRouteKm: number): Promise<DeliveryCheckResult> {
    if (!apiKey) return { deliverable: true, routeKm: null, maxRouteKm, verified: false, reason: 'NOT_CONFIGURED' };
    const key = [addr.street, addr.houseNumber, addr.postalCode, addr.city].map(s => s.trim().toLowerCase()).join('|');
    try {
      let hit = cache.get(key);
      if (!hit || Date.now() - hit.at > TTL) {
        origin ??= await geocode(`${BUSINESS.ADDRESS}, ${BUSINESS.POSTAL_CODE} ${BUSINESS.CITY}`);
        const dest = await geocode(`${addr.street} ${addr.houseNumber}, ${addr.postalCode} ${addr.city}`);
        hit = dest && origin
          ? { at: Date.now(), km: await routeKm(origin, dest), found: true }
          : { at: Date.now(), km: null, found: false };
        cache.set(key, hit);
      }
      // Nicht gefunden ≠ nicht lieferbar (neue Straßen, Tippfehler): Kunde bekommt Hinweis,
      // Bestellung wird nicht blockiert, Küche sieht „ungeprüft“.
      if (!hit.found) return { deliverable: true, routeKm: null, maxRouteKm, verified: false, reason: 'ADDRESS_NOT_FOUND' };
      if (hit.km === null) return { deliverable: true, routeKm: null, maxRouteKm, verified: false, reason: 'TEMPORARILY_UNAVAILABLE' };
      const ok = hit.km <= maxRouteKm;
      return { deliverable: ok, routeKm: hit.km, maxRouteKm, verified: true, reason: ok ? undefined : 'OUTSIDE_DELIVERY_AREA' };
    } catch {
      return { deliverable: true, routeKm: null, maxRouteKm, verified: false, reason: 'TEMPORARILY_UNAVAILABLE' };
    }
  };
}
