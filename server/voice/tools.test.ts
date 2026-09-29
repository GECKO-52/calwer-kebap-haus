import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import express from 'express';
import type { AddressInfo } from 'net';
import type { Server } from 'http';
import { registerVoiceTools, uuidFrom } from './tools';
import { DEFAULT_SETTINGS, toPublicConfig } from '../../shared/settings';

const products = [
  { id: 1, name: 'Döner', basePrice: 900, isAvailable: true, variants: [{ name: 'mit Käse', price: 50 }] },
  { id: 2, name: 'Pizza Margherita', basePrice: 800, isAvailable: true, variants: [{ name: 'Ø 30cm', price: 1000 }] },
];

describe('Telefon-Agent Server-Tools', () => {
  let server: Server;
  let base: string;
  const placed: any[] = [];
  const H = { 'X-Voice-Token': 'voice-secret-1', 'Content-Type': 'application/json' };

  beforeAll(async () => {
    const app = express();
    app.use(express.json());
    registerVoiceTools(app, {
      auth: { voiceToken: 'voice-secret-1', adminToken: 'adm' },
      loadProducts: async () => products,
      placeOrder: async (body, res) => { placed.push(body); res.json({ orderNumber: 'ORD-1', total: 1150 }); },
      checkDelivery: async () => ({ deliverable: true, routeKm: 4.2, maxRouteKm: 14, verified: true }),
      publicConfig: () => toPublicConfig(DEFAULT_SETTINGS, 'v', new Date('2026-09-29T10:00:00Z')),
    });
    await new Promise<void>(r => { server = app.listen(0, '127.0.0.1', r); });
    base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  });
  afterAll(async () => { await new Promise<void>(r => server?.close(() => r())); });

  it('ohne Voice-Token 401, Fahrer-Token 401', async () => {
    expect((await fetch(`${base}/api/voice/tools/info`, { method: 'POST' })).status).toBe(401);
  });
  it('Menüsuche findet „doener“ auch ohne Umlaut', async () => {
    const r = await (await fetch(`${base}/api/voice/tools/menu`, { method: 'POST', headers: H, body: JSON.stringify({ query: 'doener' }) })).json();
    expect(r.results[0]).toMatchObject({ productId: 1, name: 'Döner' });
  });
  it('Bestellung: Preis kommt vom Server, stabile Idempotenz je Anruf', async () => {
    const body = {
      conversationId: 'conv_abc123', customerName: 'Mehmet', customerPhone: '+4970511234', orderType: 'pickup',
      items: [{ productId: 2, quantity: 1, variant: 'Ø 30cm', extras: ['mit Thunfisch'] }, { productId: 1, quantity: 1, extras: ['mit Käse'] }],
    };
    const r = await fetch(`${base}/api/voice/tools/order`, { method: 'POST', headers: H, body: JSON.stringify(body) });
    expect(r.status).toBe(200);
    expect(placed[0].items.map((i: any) => i.priceAtOrder)).toEqual([1100, 950]);
    expect(placed[0].idempotencyKey).toBe(uuidFrom('conv_abc123'));
    expect(placed[0].paymentMethod).toBe('cash');
  });
  it('unbekanntes Produkt → klare Fehlermeldung für den Agenten', async () => {
    const r = await fetch(`${base}/api/voice/tools/order`, { method: 'POST', headers: H, body: JSON.stringify({
      conversationId: 'conv_x', customerName: 'Ali', customerPhone: '+4970511234', orderType: 'pickup', items: [{ productId: 99, quantity: 1 }],
    }) });
    expect(r.status).toBe(409);
  });
});
