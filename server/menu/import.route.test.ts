import 'dotenv/config';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import express from 'express';
import type { AddressInfo } from 'net';
import type { Server } from 'http';
import { registerMenuImportRoutes } from './import.route';
import type { ExtractMenuResult } from './extractor';

describe('POST /api/admin/menu/import — gate + validation', () => {
  let server: Server;
  let baseUrl: string;
  const TOKEN = 'menu-test-' + Date.now();

  // Test-only extractor that counts calls — not a mock of external behaviour,
  // but a real TypeScript function that returns a deterministic, schema-valid
  // result. Production wiring injects the real Anthropic-backed extractor.
  let calls = 0;
  const testExtractor = async (): Promise<ExtractMenuResult> => {
    calls++;
    return {
      draft: {
        categories: [
          { name: 'Döner', items: [{ name: 'Döner Klassisch', priceCents: 800 }] },
        ],
      },
    };
  };

  beforeAll(async () => {
    const app = express();
    app.use(express.json({ limit: '12mb' }));
    registerMenuImportRoutes(app, {
      adminToken: TOKEN,
      extractor: testExtractor,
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

  const hdr = () => ({
    'Content-Type': 'application/json',
    'X-Admin-Token': TOKEN,
  });

  it('401 without admin token', async () => {
    const res = await fetch(`${baseUrl}/api/admin/menu/import`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ image: 'x', mimeType: 'image/png' }),
    });
    expect(res.status).toBe(401);
  });

  it('400 when image field missing', async () => {
    const res = await fetch(`${baseUrl}/api/admin/menu/import`, {
      method: 'POST',
      headers: hdr(),
      body: JSON.stringify({ mimeType: 'image/png' }),
    });
    expect(res.status).toBe(400);
  });

  it('400 when mimeType is unsupported (e.g. application/pdf)', async () => {
    const res = await fetch(`${baseUrl}/api/admin/menu/import`, {
      method: 'POST',
      headers: hdr(),
      body: JSON.stringify({ image: 'aGVsbG8=', mimeType: 'application/pdf' }),
    });
    expect(res.status).toBe(400);
  });

  it('400 when image base64 length exceeds 10 MB raw', async () => {
    // 10 MB raw ≈ 13.6 MB base64
    const big = 'A'.repeat(14 * 1024 * 1024);
    const res = await fetch(`${baseUrl}/api/admin/menu/import`, {
      method: 'POST',
      headers: hdr(),
      body: JSON.stringify({ image: big, mimeType: 'image/jpeg' }),
    });
    expect([400, 413]).toContain(res.status);
  });

  it('200 returns extracted draft for valid request', async () => {
    const before = calls;
    const res = await fetch(`${baseUrl}/api/admin/menu/import`, {
      method: 'POST',
      headers: hdr(),
      // tiny valid-looking base64
      body: JSON.stringify({
        image: 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=',
        mimeType: 'image/png',
      }),
    });
    expect(res.status).toBe(200);
    const draft = await res.json();
    expect(draft.categories).toHaveLength(1);
    expect(draft.categories[0].name).toBe('Döner');
    expect(calls).toBe(before + 1);
  });

  it('502 when extractor throws (e.g. Anthropic API error)', async () => {
    const app2 = express();
    app2.use(express.json());
    registerMenuImportRoutes(app2, {
      adminToken: TOKEN,
      extractor: async (): Promise<ExtractMenuResult> => {
        throw new Error('upstream error');
      },
    });
    const srv2 = await new Promise<Server>(r => {
      const s = app2.listen(0, '127.0.0.1', () => r(s));
    });
    const addr = srv2.address() as AddressInfo;
    try {
      const res = await fetch(`http://127.0.0.1:${addr.port}/api/admin/menu/import`, {
        method: 'POST',
        headers: hdr(),
        body: JSON.stringify({
          image: 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=',
          mimeType: 'image/png',
        }),
      });
      expect(res.status).toBe(502);
    } finally {
      await new Promise<void>(r => srv2.close(() => r()));
    }
  });
});
