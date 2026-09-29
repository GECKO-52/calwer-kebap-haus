import { describe, expect, it } from 'vitest';
import { createDeliveryChecker } from './delivery';

const addr = { street: 'Bahnhofstraße', houseNumber: '5', postalCode: '75365', city: 'Calw' };
const geo = (lon: number, lat: number) => ({ features: [{ geometry: { coordinates: [lon, lat] } }] });
const route = (meters: number) => ({ features: [{ properties: { summary: { distance: meters } } }] });

function fakeFetch(meters: number | 'fail', calls: string[] = []) {
  return async (url: string) => {
    calls.push(url);
    if (meters === 'fail') return { ok: false, status: 503, json: async () => ({}) };
    return { ok: true, status: 200, json: async () => (url.includes('/geocode/') ? geo(8.74, 48.71) : route(meters)) };
  };
}

describe('Liefergebiet nach Fahrstrecke', () => {
  it('ohne Schlüssel: nicht blockieren, ungeprüft', async () => {
    const r = await createDeliveryChecker({ apiKey: '' })(addr, 14);
    expect(r).toMatchObject({ deliverable: true, verified: false, reason: 'NOT_CONFIGURED' });
  });
  it('13,9 km → lieferbar, 14,1 km → außerhalb', async () => {
    expect(await createDeliveryChecker({ apiKey: 'k', fetchImpl: fakeFetch(13_900) })(addr, 14)).toMatchObject({ deliverable: true, routeKm: 13.9, verified: true });
    expect(await createDeliveryChecker({ apiKey: 'k', fetchImpl: fakeFetch(14_100) })(addr, 14)).toMatchObject({ deliverable: false, reason: 'OUTSIDE_DELIVERY_AREA' });
  });
  it('Dienstausfall blockiert keine Bestellung', async () => {
    expect(await createDeliveryChecker({ apiKey: 'k', fetchImpl: fakeFetch('fail') })(addr, 14)).toMatchObject({ deliverable: true, verified: false, reason: 'TEMPORARILY_UNAVAILABLE' });
  });
  it('Cache: gleiche Adresse nur einmal abfragen', async () => {
    const calls: string[] = [];
    const check = createDeliveryChecker({ apiKey: 'k', fetchImpl: fakeFetch(5000, calls) });
    await check(addr, 14);
    const n = calls.length;
    await check({ ...addr, street: ' bahnhofstraße ' }, 14);
    expect(calls.length).toBe(n);
  });
});
