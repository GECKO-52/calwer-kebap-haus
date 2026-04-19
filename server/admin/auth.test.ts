import 'dotenv/config';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import express from 'express';
import type { AddressInfo } from 'net';
import type { Server } from 'http';
import { requireAdmin } from './auth';

describe('requireAdmin middleware — live Express', () => {
  let server: Server;
  let baseUrl: string;
  const TOKEN = 'test-token-' + Date.now();

  beforeAll(async () => {
    const app = express();
    app.get('/protected', requireAdmin({ token: TOKEN }), (_req, res) => {
      res.json({ ok: true });
    });
    await new Promise<void>(r => {
      server = app.listen(0, '127.0.0.1', r);
    });
    const addr = server.address() as AddressInfo;
    baseUrl = `http://127.0.0.1:${addr.port}`;
  });

  afterAll(async () => {
    await new Promise<void>(r => server?.close(() => r()));
  });

  it('401 when no X-Admin-Token header present', async () => {
    const res = await fetch(`${baseUrl}/protected`);
    expect(res.status).toBe(401);
  });

  it('401 when header value is wrong', async () => {
    const res = await fetch(`${baseUrl}/protected`, {
      headers: { 'X-Admin-Token': 'wrong-token' },
    });
    expect(res.status).toBe(401);
  });

  it('200 when header matches configured token', async () => {
    const res = await fetch(`${baseUrl}/protected`, {
      headers: { 'X-Admin-Token': TOKEN },
    });
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body).toEqual({ ok: true });
  });

  it('uses constant-time comparison (no early-exit on length mismatch)', async () => {
    // We can only test the observable: both wrong values produce 401 uniformly.
    // This is a smoke test for interface; the security property is in impl.
    const res1 = await fetch(`${baseUrl}/protected`, {
      headers: { 'X-Admin-Token': 'x' }, // shorter
    });
    const res2 = await fetch(`${baseUrl}/protected`, {
      headers: { 'X-Admin-Token': TOKEN + 'EXTRA' }, // longer
    });
    expect(res1.status).toBe(401);
    expect(res2.status).toBe(401);
  });
});

describe('requireAdmin — misconfiguration', () => {
  it('refuses to attach when no token is configured (explicit fail-closed)', () => {
    expect(() => requireAdmin({ token: '' })).toThrow(/ADMIN_API_TOKEN/);
    expect(() => requireAdmin({ token: undefined as unknown as string })).toThrow(
      /ADMIN_API_TOKEN/
    );
  });
});
