import 'dotenv/config';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import express from 'express';
import type { AddressInfo } from 'net';
import type { Server } from 'http';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { registerMenuCommitRoute } from './commit.route';

const URL = process.env.VITE_SUPABASE_URL;
const KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const haveCreds = Boolean(URL && KEY);
const describeLive = haveCreds ? describe : describe.skip;

describeLive('POST /api/admin/menu/import/commit — live DB', () => {
  let admin: SupabaseClient;
  let server: Server;
  let baseUrl: string;
  const TOKEN = 'commit-' + Date.now();
  const namespace = `itest-${Date.now().toString(36)}`;

  // Every category we create carries this unique slug prefix so cleanup is safe
  // and parallel runs don't collide with production data.
  const categorySlug = (n: string) => `${namespace}-${n.toLowerCase().replace(/\s+/g, '-')}`;
  const productSlug = (n: string) =>
    `${namespace}-p-${n.toLowerCase().replace(/\s+/g, '-').slice(0, 80)}`;

  beforeAll(async () => {
    admin = createClient(URL!, KEY!, { auth: { persistSession: false } });
    const app = express();
    app.use(express.json({ limit: '12mb' }));
    registerMenuCommitRoute(app, { client: admin, adminToken: TOKEN });

    await new Promise<void>(r => {
      server = app.listen(0, '127.0.0.1', r);
    });
    const addr = server.address() as AddressInfo;
    baseUrl = `http://127.0.0.1:${addr.port}`;
  });

  afterAll(async () => {
    await new Promise<void>(r => server?.close(() => r()));
    if (admin) {
      await admin.from('products').delete().like('slug', `${namespace}-%`);
      await admin.from('categories').delete().like('slug', `${namespace}-%`);
    }
  });

  const hdr = () => ({
    'Content-Type': 'application/json',
    'X-Admin-Token': TOKEN,
  });

  it('401 without admin token', async () => {
    const res = await fetch(`${baseUrl}/api/admin/menu/import/commit`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ draft: { categories: [] }, namespace }),
    });
    expect(res.status).toBe(401);
  });

  it('400 on invalid draft shape', async () => {
    const res = await fetch(`${baseUrl}/api/admin/menu/import/commit`, {
      method: 'POST',
      headers: hdr(),
      body: JSON.stringify({ draft: { categories: [] }, namespace }),
    });
    expect(res.status).toBe(400);
  });

  it('201 persists categories + products and returns inserted counts', async () => {
    const draft = {
      categories: [
        {
          name: 'E2E-Döner',
          items: [
            { name: 'E2E Döner Klassisch', description: 'Kalbfleisch, Salat', priceCents: 800 },
            { name: 'E2E Dürüm', priceCents: 850 },
          ],
        },
        {
          name: 'E2E-Pizza',
          items: [
            {
              name: 'E2E Margherita',
              priceCents: 700,
              variants: [
                { label: '26cm', priceCents: 700 },
                { label: '30cm', priceCents: 900 },
              ],
            },
          ],
        },
      ],
    };

    const res = await fetch(`${baseUrl}/api/admin/menu/import/commit`, {
      method: 'POST',
      headers: hdr(),
      body: JSON.stringify({ draft, namespace }),
    });
    expect(res.status).toBe(201);
    const body = await res.json();
    expect(body.categoriesInserted).toBe(2);
    expect(body.productsInserted).toBe(3);

    // Verify against DB directly
    const { data: cats } = await admin
      .from('categories')
      .select('name,slug')
      .like('slug', `${namespace}-%`);
    expect(cats).toHaveLength(2);
    expect(cats!.map(c => c.name).sort()).toEqual(['E2E-Döner', 'E2E-Pizza']);

    const { data: prods } = await admin
      .from('products')
      .select('name,basePrice,hasVariants,variants')
      .like('slug', `${namespace}-%`);
    expect(prods).toHaveLength(3);
    const margherita = prods!.find(p => p.name === 'E2E Margherita');
    expect(margherita?.hasVariants).toBe(true);
    expect(margherita?.variants).toBeTruthy();
  });

  it('409 when slug namespace already committed (idempotency guard)', async () => {
    const draft = {
      categories: [{ name: 'E2E-Döner', items: [{ name: 'E2E Döner Klassisch', priceCents: 800 }] }],
    };
    const res = await fetch(`${baseUrl}/api/admin/menu/import/commit`, {
      method: 'POST',
      headers: hdr(),
      body: JSON.stringify({ draft, namespace }),
    });
    expect(res.status).toBe(409);
  });
});

if (!haveCreds) {
  // eslint-disable-next-line no-console
  console.warn('[menu commit] SKIPPED: missing live credentials');
}
