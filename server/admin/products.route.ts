import type { Express } from 'express';
import type { SupabaseClient } from '@supabase/supabase-js';
import { z } from 'zod';
import { requireAdmin } from './auth';

const VariantSchema = z.object({
  label: z.string().trim().min(1).max(80),
  priceCents: z.number().int().nonnegative(),
});

const CreateSchema = z.object({
  categoryId: z.number().int().positive(),
  name: z.string().trim().min(1).max(200),
  slug: z
    .string()
    .trim()
    .min(1)
    .max(200)
    .regex(/^[a-z0-9][a-z0-9-]*$/, 'slug must be lower-kebab-case'),
  description: z.string().max(4000).optional(),
  basePrice: z.number().int().nonnegative(),
  imageUrl: z.string().url().max(500).optional(),
  hasVariants: z.boolean().optional(),
  variants: z.array(VariantSchema).min(1).max(12).optional(),
  isAvailable: z.boolean().optional(),
  isFeatured: z.boolean().optional(),
  sortOrder: z.number().int().nonnegative().optional(),
});

const PatchSchema = z.object({
  categoryId: z.number().int().positive().optional(),
  name: z.string().trim().min(1).max(200).optional(),
  description: z.string().max(4000).nullable().optional(),
  basePrice: z.number().int().nonnegative().optional(),
  imageUrl: z.string().url().max(500).nullable().optional(),
  hasVariants: z.boolean().optional(),
  variants: z.array(VariantSchema).nullable().optional(),
  isAvailable: z.boolean().optional(),
  isFeatured: z.boolean().optional(),
  sortOrder: z.number().int().nonnegative().optional(),
});

export interface AdminProductsDeps {
  client: SupabaseClient;
  adminToken: string;
}

export function registerAdminProductRoutes(app: Express, deps: AdminProductsDeps): void {
  const gate = requireAdmin({ token: deps.adminToken });

  app.get('/api/admin/products', gate, async (req, res) => {
    let q = deps.client
      .from('products')
      .select('*')
      .order('categoryId', { ascending: true })
      .order('sortOrder', { ascending: true });

    const categoryId = req.query.categoryId ? Number(req.query.categoryId) : null;
    if (categoryId && Number.isInteger(categoryId) && categoryId > 0) {
      q = q.eq('categoryId', categoryId);
    }

    const { data, error } = await q;
    if (error) {
      res.status(500).json({ error: error.message });
      return;
    }
    res.json(data ?? []);
  });

  app.post('/api/admin/products', gate, async (req, res) => {
    const parsed = CreateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: parsed.error.issues.map(i => `${i.path.join('.')}: ${i.message}`).join('; '),
      });
      return;
    }
    const { data, error } = await deps.client
      .from('products')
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

  app.patch('/api/admin/products/:id', gate, async (req, res) => {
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
      .from('products')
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

  app.delete('/api/admin/products/:id', gate, async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'invalid id' });
      return;
    }
    const { error } = await deps.client.from('products').delete().eq('id', id);
    if (error) {
      res.status(500).json({ error: error.message });
      return;
    }
    res.status(204).end();
  });
}
