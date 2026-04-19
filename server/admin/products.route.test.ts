import 'dotenv/config';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import express from 'express';
import type { AddressInfo } from 'net';
import type { Server } from 'http';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { registerAdminProductRoutes } from './products.route';

const URL = process.env.VITE_SUPABASE_URL;
const KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const haveCreds = Boolean(URL && KEY);
const describeLive = haveCreds ? describe : describe.skip;

describeLive('Admin products routes — live DB', () => {
  let admin: SupabaseClient;
  let server: Server;
  let baseUrl: string;
  const TOKEN = 'prod-' + Date.now();
  const slugPrefix = `ptest${Date.now().toString(36)}`;
  let categoryId: number;
  const createdProductIds: number[] = [];
  let createdCategoryId: number;

  beforeAll(async () => {
    admin = createClient(URL!, KEY!, { auth: { persistSession: false } });
    // Prep: create a sandbox category
    const { data: cat, error: catErr } = await admin
      .from('categories')
      .insert({ name: 'Products-Test', slug: `${slugPrefix}-cat` })
      .select('id')
      .single();
    if (catErr) throw catErr;
    categoryId = cat!.id;
    createdCategoryId = categoryId;

    const app = express();
    app.use(express.json());
    registerAdminProductRoutes(app, { client: admin, adminToken: TOKEN });

    await new Promise<void>(r => {
      server = app.listen(0, '127.0.0.1', r);
    });
    const addr = server.address() as AddressInfo;
    baseUrl = `http://127.0.0.1:${addr.port}`;
  });

  afterAll(async () => {
    await new Promise<void>(r => server?.close(() => r()));
    if (admin) {
      if (createdProductIds.length)
        await admin.from('products').delete().in('id', createdProductIds);
      if (createdCategoryId)
        await admin.from('categories').delete().eq('id', createdCategoryId);
    }
  });

  const hdr = () => ({ 'Content-Type': 'application/json', 'X-Admin-Token': TOKEN });

  it('401 without admin token', async () => {
    const res = await fetch(`${baseUrl}/api/admin/products`);
    expect(res.status).toBe(401);
  });

  it('POST 201 creates product', async () => {
    const res = await fetch(`${baseUrl}/api/admin/products`, {
      method: 'POST',
      headers: hdr(),
      body: JSON.stringify({
        categoryId,
        name: 'Test Döner',
        slug: `${slugPrefix}-doener`,
        basePrice: 850,
        description: 'Klassischer Kalbsfleisch-Döner',
      }),
    });
    expect(res.status).toBe(201);
    const body = await res.json();
    expect(body.name).toBe('Test Döner');
    expect(body.basePrice).toBe(850);
    expect(body.isAvailable).toBe(true);
    createdProductIds.push(body.id);
  });

  it('POST 400 when basePrice is negative', async () => {
    const res = await fetch(`${baseUrl}/api/admin/products`, {
      method: 'POST',
      headers: hdr(),
      body: JSON.stringify({
        categoryId,
        name: 'Bad',
        slug: `${slugPrefix}-bad`,
        basePrice: -100,
      }),
    });
    expect(res.status).toBe(400);
  });

  it('GET lists products filtered by categoryId', async () => {
    const res = await fetch(`${baseUrl}/api/admin/products?categoryId=${categoryId}`, {
      headers: hdr(),
    });
    expect(res.status).toBe(200);
    const list = await res.json();
    expect(list.length).toBeGreaterThanOrEqual(1);
    for (const p of list) expect(p.categoryId).toBe(categoryId);
  });

  it('PATCH updates price + description', async () => {
    const id = createdProductIds[0];
    const res = await fetch(`${baseUrl}/api/admin/products/${id}`, {
      method: 'PATCH',
      headers: hdr(),
      body: JSON.stringify({ basePrice: 900, description: 'Jetzt mit mehr Fleisch' }),
    });
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.basePrice).toBe(900);
    expect(body.description).toBe('Jetzt mit mehr Fleisch');
  });

  it('PATCH unknown id returns 404', async () => {
    const res = await fetch(`${baseUrl}/api/admin/products/99999999`, {
      method: 'PATCH',
      headers: hdr(),
      body: JSON.stringify({ basePrice: 123 }),
    });
    expect(res.status).toBe(404);
  });

  it('DELETE removes product', async () => {
    const id = createdProductIds[0];
    const res = await fetch(`${baseUrl}/api/admin/products/${id}`, {
      method: 'DELETE',
      headers: hdr(),
    });
    expect(res.status).toBe(204);
    createdProductIds.shift();

    const { data } = await admin.from('products').select('id').eq('id', id).maybeSingle();
    expect(data).toBeNull();
  });
});

if (!haveCreds) {
  // eslint-disable-next-line no-console
  console.warn('[admin products] SKIPPED: missing live credentials');
}
