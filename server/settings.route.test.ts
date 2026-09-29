import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import express from 'express';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { AddressInfo } from 'net';
import type { Server } from 'http';
import { registerSettingsRoutes } from './settings.route';
import { createFileSettingsStore } from './settings-store';
import { DEFAULT_SETTINGS } from '../shared/settings';

describe('Einstellungen-API', () => {
  let server: Server;
  let base: string;
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ck-settings-'));
  const ADMIN = { 'X-Admin-Token': 'admin-token-xyz', 'Content-Type': 'application/json' };

  beforeAll(async () => {
    const app = express();
    app.use(express.json());
    registerSettingsRoutes(app, createFileSettingsStore(dir), { adminToken: 'admin-token-xyz', driverToken: 'drv-token-1' });
    await new Promise<void>(r => { server = app.listen(0, '127.0.0.1', r); });
    base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  });
  afterAll(async () => {
    await new Promise<void>(r => server?.close(() => r()));
    fs.rmSync(dir, { recursive: true, force: true });
  });

  it('öffentliche Config ohne Login, mit Defaults', async () => {
    const r = await fetch(`${base}/api/config/public`);
    expect(r.status).toBe(200);
    const c = await r.json();
    expect(c.minOrderCents).toBe(DEFAULT_SETTINGS.minOrderCents);
    expect(c.eta.isEstimate).toBe(true);
  });

  it('Admin-Settings ohne Token → 401, Fahrer → 401', async () => {
    expect((await fetch(`${base}/api/admin/settings`)).status).toBe(401);
    expect((await fetch(`${base}/api/admin/settings`, { headers: { 'X-Driver-Token': 'drv-token-1' } })).status).toBe(401);
  });

  it('Admin ändert MBW → öffentlich sichtbar + Audit-Log', async () => {
    const cur = await (await fetch(`${base}/api/admin/settings`, { headers: ADMIN })).json();
    const r = await fetch(`${base}/api/admin/settings`, {
      method: 'PUT',
      headers: { ...ADMIN, 'If-Match': cur.version },
      body: JSON.stringify({ ...cur.settings, minOrderCents: 1500 }),
    });
    expect(r.status).toBe(200);
    const pub = await (await fetch(`${base}/api/config/public`)).json();
    expect(pub.minOrderCents).toBe(1500);
    const audit = fs.readFileSync(path.join(dir, 'settings-audit.jsonl'), 'utf8').trim().split('\n');
    expect(JSON.parse(audit.at(-1)!).changes.minOrderCents).toEqual({ from: 1400, to: 1500 });
  });

  it('veraltete Version → 409 (kein stilles Überschreiben)', async () => {
    const r = await fetch(`${base}/api/admin/settings`, {
      method: 'PUT',
      headers: { ...ADMIN, 'If-Match': 'veraltet' },
      body: JSON.stringify(DEFAULT_SETTINGS),
    });
    expect(r.status).toBe(409);
  });

  it('ungültige Werte → 400 mit Feldangabe, nichts gespeichert', async () => {
    const r = await fetch(`${base}/api/admin/settings`, {
      method: 'PUT',
      headers: ADMIN,
      body: JSON.stringify({ ...DEFAULT_SETTINGS, maxRouteKm: 500 }),
    });
    expect(r.status).toBe(400);
    expect((await r.json()).issues[0].path).toBe('maxRouteKm');
    const pub = await (await fetch(`${base}/api/config/public`)).json();
    expect(pub.deliveryArea.maxRouteKm).toBe(14);
  });
});
