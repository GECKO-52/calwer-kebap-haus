import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import express from 'express';
import type { AddressInfo } from 'net';
import type { Server } from 'http';
import { requireRole } from './staff';

describe('requireRole — Admin/Fahrer', () => {
  let server: Server;
  let base: string;
  const opts = { adminToken: 'admin-secret-123', driverToken: 'driver-secret-456' };

  beforeAll(async () => {
    const app = express();
    app.get('/staff', requireRole(['admin', 'driver'], opts), (_q, r) => r.json({ role: r.locals.staffRole }));
    app.get('/admin', requireRole(['admin'], opts), (_q, r) => r.json({ role: r.locals.staffRole }));
    app.get('/none', requireRole(['admin'], {}), (_q, r) => r.json({ ok: true }));
    await new Promise<void>(res => { server = app.listen(0, '127.0.0.1', res); });
    base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  });
  afterAll(async () => { await new Promise<void>(r => server?.close(() => r())); });

  it('401 ohne Header', async () => {
    expect((await fetch(`${base}/staff`)).status).toBe(401);
  });
  it('Fahrer darf Staff-Route', async () => {
    const r = await fetch(`${base}/staff`, { headers: { 'X-Driver-Token': opts.driverToken } });
    expect(r.status).toBe(200);
    expect((await r.json()).role).toBe('driver');
  });
  it('Fahrer darf keine Admin-Route', async () => {
    const r = await fetch(`${base}/admin`, { headers: { 'X-Driver-Token': opts.driverToken } });
    expect(r.status).toBe(401);
  });
  it('Admin darf Admin-Route', async () => {
    const r = await fetch(`${base}/admin`, { headers: { 'X-Admin-Token': opts.adminToken } });
    expect(r.status).toBe(200);
  });
  it('Fahrer-Token im Admin-Header wird abgelehnt', async () => {
    const r = await fetch(`${base}/admin`, { headers: { 'X-Admin-Token': opts.driverToken } });
    expect(r.status).toBe(401);
  });
  it('fail-closed ohne konfigurierte Tokens (503)', async () => {
    expect((await fetch(`${base}/none`, { headers: { 'X-Admin-Token': '' } })).status).toBe(503);
  });
});

// PA-0 Admin Control Center (2026-11-15): /api/camera/alert + /heartbeat waren zuvor
// komplett unauthentifiziert (Security-Finding) — gleiche Rollen-Infrastruktur wie
// printer/voice, keine neue Auth-Architektur.
describe('requireRole — Kamera (camera)', () => {
  let server: Server;
  let base: string;
  const opts = { adminToken: 'admin-secret-123', cameraToken: 'camera-secret-789' };

  beforeAll(async () => {
    const app = express();
    app.get('/camera', requireRole(['admin', 'camera'], opts), (_q, r) => r.json({ role: r.locals.staffRole }));
    await new Promise<void>(res => { server = app.listen(0, '127.0.0.1', res); });
    base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  });
  afterAll(async () => { await new Promise<void>(r => server?.close(() => r())); });

  it('401 ohne Header (vorher: komplett offen)', async () => {
    expect((await fetch(`${base}/camera`)).status).toBe(401);
  });
  it('Kamera-Token wird akzeptiert', async () => {
    const r = await fetch(`${base}/camera`, { headers: { 'X-Camera-Token': opts.cameraToken } });
    expect(r.status).toBe(200);
    expect((await r.json()).role).toBe('camera');
  });
  it('Admin darf weiterhin Kamera-Route (Pi noch nicht konfiguriert)', async () => {
    const r = await fetch(`${base}/camera`, { headers: { 'X-Admin-Token': opts.adminToken } });
    expect(r.status).toBe(200);
  });
  it('falscher Kamera-Token wird abgelehnt', async () => {
    const r = await fetch(`${base}/camera`, { headers: { 'X-Camera-Token': 'raten' } });
    expect(r.status).toBe(401);
  });
});
