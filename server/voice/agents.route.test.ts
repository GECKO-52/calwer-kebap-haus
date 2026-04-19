import 'dotenv/config';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import express from 'express';
import type { AddressInfo } from 'net';
import type { Server } from 'http';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { registerVoiceAgentRoutes } from './agents.route';

const URL = process.env.VITE_SUPABASE_URL;
const KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const haveCreds = Boolean(URL && KEY);
const describeLive = haveCreds ? describe : describe.skip;

describeLive('Voice-Agent routes — live DB', () => {
  let admin: SupabaseClient;
  let server: Server;
  let baseUrl: string;
  const TOKEN = 'va-' + Date.now();
  const createdIds: number[] = [];

  beforeAll(async () => {
    admin = createClient(URL!, KEY!, { auth: { persistSession: false } });
    const app = express();
    app.use(express.json());
    registerVoiceAgentRoutes(app, { client: admin, adminToken: TOKEN });

    await new Promise<void>(r => {
      server = app.listen(0, '127.0.0.1', r);
    });
    const addr = server.address() as AddressInfo;
    baseUrl = `http://127.0.0.1:${addr.port}`;
  });

  afterAll(async () => {
    await new Promise<void>(r => server?.close(() => r()));
    if (admin && createdIds.length) {
      await admin.from('voice_agents').delete().in('id', createdIds);
    }
  });

  const hdr = () => ({
    'Content-Type': 'application/json',
    'X-Admin-Token': TOKEN,
  });

  it('401 without admin token', async () => {
    const res = await fetch(`${baseUrl}/api/admin/voice/agents`);
    expect(res.status).toBe(401);
  });

  it('GET returns list including the seeded Usta agent', async () => {
    const res = await fetch(`${baseUrl}/api/admin/voice/agents`, { headers: hdr() });
    expect(res.status).toBe(200);
    const list = await res.json();
    expect(Array.isArray(list)).toBe(true);
    const usta = list.find((a: { name: string }) => a.name.includes('Usta'));
    expect(usta).toBeDefined();
  });

  it('POST creates a new agent with valid purpose', async () => {
    const res = await fetch(`${baseUrl}/api/admin/voice/agents`, {
      method: 'POST',
      headers: hdr(),
      body: JSON.stringify({
        name: 'Test Reklamations-Agent',
        purpose: 'reklamation',
        systemPrompt: 'Höre geduldig zu, Entschuldige dich aufrichtig.',
      }),
    });
    expect(res.status).toBe(201);
    const body = await res.json();
    expect(body.name).toBe('Test Reklamations-Agent');
    expect(body.purpose).toBe('reklamation');
    expect(body.active).toBe(true);
    createdIds.push(body.id);
  });

  it('POST rejects invalid purpose', async () => {
    const res = await fetch(`${baseUrl}/api/admin/voice/agents`, {
      method: 'POST',
      headers: hdr(),
      body: JSON.stringify({ name: 'X', purpose: 'hacking' }),
    });
    expect(res.status).toBe(400);
  });

  it('PATCH updates name, prompt, active', async () => {
    const id = createdIds[0];
    const res = await fetch(`${baseUrl}/api/admin/voice/agents/${id}`, {
      method: 'PATCH',
      headers: hdr(),
      body: JSON.stringify({
        name: 'Reklamations-Agent v2',
        systemPrompt: 'Aktualisierter Prompt',
        active: false,
      }),
    });
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.name).toBe('Reklamations-Agent v2');
    expect(body.active).toBe(false);
  });

  it('PATCH unknown id returns 404', async () => {
    const res = await fetch(`${baseUrl}/api/admin/voice/agents/99999999`, {
      method: 'PATCH',
      headers: hdr(),
      body: JSON.stringify({ name: 'x' }),
    });
    expect(res.status).toBe(404);
  });

  it('DELETE removes an agent', async () => {
    const id = createdIds[0];
    const res = await fetch(`${baseUrl}/api/admin/voice/agents/${id}`, {
      method: 'DELETE',
      headers: hdr(),
    });
    expect(res.status).toBe(204);
    createdIds.shift();

    // confirm gone in DB
    const { data } = await admin
      .from('voice_agents')
      .select('id')
      .eq('id', id)
      .maybeSingle();
    expect(data).toBeNull();
  });
});

if (!haveCreds) {
  // eslint-disable-next-line no-console
  console.warn('[voice agents] SKIPPED: missing live credentials');
}
