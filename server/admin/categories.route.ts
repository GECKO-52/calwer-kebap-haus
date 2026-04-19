import type { Express } from 'express';
import type { SupabaseClient } from '@supabase/supabase-js';
import { z } from 'zod';
import { requireAdmin } from './auth';

const CreateSchema = z.object({
  name: z.string().trim().min(1).max(100),
  slug: z
    .string()
    .trim()
    .min(1)
    .max(100)
    .regex(/^[a-z0-9][a-z0-9-]*$/, 'slug must be lower-kebab-case'),
  description: z.string().max(2000).optional(),
  imageUrl: z.string().url().max(500).optional(),
  sortOrder: z.number().int().nonnegative().optional(),
  isActive: z.boolean().optional(),
});

const PatchSchema = z.object({
  name: z.string().trim().min(1).max(100).optional(),
  description: z.string().max(2000).nullable().optional(),
  imageUrl: z.string().url().max(500).nullable().optional(),
  sortOrder: z.number().int().nonnegative().optional(),
  isActive: z.boolean().optional(),
});

export interface AdminCategoriesDeps {
  client: SupabaseClient;
  adminToken: string;
}

export function registerAdminCategoryRoutes(app: Express, deps: AdminCategoriesDeps): void {
  const gate = requireAdmin({ token: deps.adminToken });

  app.get('/api/admin/categories', gate, async (_req, res) => {
    const { data, error } = await deps.client
      .from('categories')
      .select('*')
      .order('sortOrder', { ascending: true });
    if (error) {
      res.status(500).json({ error: error.message });
      return;
    }
    res.json(data ?? []);
  });

  app.post('/api/admin/categories', gate, async (req, res) => {
    const parsed = CreateSchema.safeParse(req.body);
    if (!parsed.success) {
      res
        .status(400)
        .json({ error: parsed.error.issues.map(i => `${i.path.join('.')}: ${i.message}`).join('; ') });
      return;
    }
    const { data, error } = await deps.client
      .from('categories')
      .insert(parsed.data)
      .select('*')
      .single();
    if (error) {
      const status = String(error.code).startsWith('23') ? 409 : 500;
      res.status(status).json({ error: error.message });
      return;
    }
    res.status(201).json(data);
  });

  app.patch('/api/admin/categories/:id', gate, async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'invalid id' });
      return;
    }
    const parsed = PatchSchema.safeParse(req.body);
    if (!parsed.success) {
      res
        .status(400)
        .json({ error: parsed.error.issues.map(i => `${i.path.join('.')}: ${i.message}`).join('; ') });
      return;
    }
    if (Object.keys(parsed.data).length === 0) {
      res.status(400).json({ error: 'no updatable fields provided' });
      return;
    }
    const { data, error } = await deps.client
      .from('categories')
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

  app.delete('/api/admin/categories/:id', gate, async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'invalid id' });
      return;
    }
    // Protect against orphaning products: refuse delete if any product references
    // this category. Caller must reassign or delete products first.
    const { count, error: refErr } = await deps.client
      .from('products')
      .select('id', { count: 'exact', head: true })
      .eq('categoryId', id);
    if (refErr) {
      res.status(500).json({ error: refErr.message });
      return;
    }
    if ((count ?? 0) > 0) {
      res.status(409).json({
        error: `category has ${count} products — reassign or delete them first`,
      });
      return;
    }

    const { error } = await deps.client.from('categories').delete().eq('id', id);
    if (error) {
      res.status(500).json({ error: error.message });
      return;
    }
    res.status(204).end();
  });
}
