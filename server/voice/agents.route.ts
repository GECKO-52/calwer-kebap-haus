import type { Express } from 'express';
import type { SupabaseClient } from '@supabase/supabase-js';
import { z } from 'zod';
import { requireAdmin } from '../admin/auth';

const PURPOSES = ['bestellung', 'reklamation', 'beratung', 'allgemein', 'custom'] as const;
type Purpose = (typeof PURPOSES)[number];

const CreateSchema = z.object({
  name: z.string().trim().min(1).max(120),
  purpose: z.enum(PURPOSES),
  elevenlabsAgentId: z.string().trim().max(64).optional(),
  systemPrompt: z.string().max(8000).optional(),
  voiceId: z.string().max(64).optional(),
  phoneNumber: z.string().max(32).optional(),
});

const PatchSchema = z.object({
  name: z.string().trim().min(1).max(120).optional(),
  purpose: z.enum(PURPOSES).optional(),
  elevenlabsAgentId: z.string().trim().max(64).optional(),
  systemPrompt: z.string().max(8000).optional(),
  voiceId: z.string().max(64).optional(),
  phoneNumber: z.string().max(32).optional(),
  active: z.boolean().optional(),
});

export interface VoiceAgentDeps {
  client: SupabaseClient;
  adminToken: string;
}

export function registerVoiceAgentRoutes(app: Express, deps: VoiceAgentDeps): void {
  const gate = requireAdmin({ token: deps.adminToken });

  app.get('/api/admin/voice/agents', gate, async (_req, res) => {
    const { data, error } = await deps.client
      .from('voice_agents')
      .select('*')
      .order('createdAt', { ascending: false });
    if (error) {
      res.status(500).json({ error: error.message });
      return;
    }
    res.json(data ?? []);
  });

  app.post('/api/admin/voice/agents', gate, async (req, res) => {
    const parsed = CreateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: parsed.error.issues.map(i => `${i.path.join('.')}: ${i.message}`).join('; '),
      });
      return;
    }
    const { data, error } = await deps.client
      .from('voice_agents')
      .insert(parsed.data)
      .select('*')
      .single();
    if (error) {
      res.status(500).json({ error: error.message });
      return;
    }
    res.status(201).json(data);
  });

  app.patch('/api/admin/voice/agents/:id', gate, async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'invalid id' });
      return;
    }
    const parsed = PatchSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: parsed.error.issues.map(i => `${i.path.join('.')}: ${i.message}`).join('; '),
      });
      return;
    }
    if (Object.keys(parsed.data).length === 0) {
      res.status(400).json({ error: 'no updatable fields provided' });
      return;
    }
    const { data, error } = await deps.client
      .from('voice_agents')
      .update(parsed.data)
      .eq('id', id)
      .select('*')
      .maybeSingle();
    if (error) {
      res.status(500).json({ error: error.message });
      return;
    }
    if (!data) {
      res.status(404).json({ error: 'not found' });
      return;
    }
    res.json(data);
  });

  app.delete('/api/admin/voice/agents/:id', gate, async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'invalid id' });
      return;
    }
    const { error } = await deps.client.from('voice_agents').delete().eq('id', id);
    if (error) {
      res.status(500).json({ error: error.message });
      return;
    }
    res.status(204).end();
  });
}
