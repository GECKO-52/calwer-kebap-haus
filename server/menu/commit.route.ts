import type { Express } from 'express';
import type { SupabaseClient } from '@supabase/supabase-js';
import { z } from 'zod';
import { requireAdmin } from '../admin/auth';

const VariantSchema = z.object({
  label: z.string().trim().min(1).max(80),
  priceCents: z.number().int().nonnegative(),
});

const ItemSchema = z.object({
  name: z.string().trim().min(1).max(200),
  description: z.string().optional(),
  priceCents: z.number().int().nonnegative(),
  variants: z.array(VariantSchema).optional(),
});

const CategorySchema = z.object({
  name: z.string().trim().min(1).max(120),
  items: z.array(ItemSchema).min(1),
});

const CommitBodySchema = z.object({
  draft: z.object({
    categories: z.array(CategorySchema).min(1),
  }),
  namespace: z
    .string()
    .regex(/^[a-z0-9][a-z0-9-]{2,60}$/i, 'namespace must be 3-61 chars, slug-safe'),
});

export interface MenuCommitDeps {
  client: SupabaseClient;
  adminToken: string;
}

function slugify(ns: string, s: string): string {
  const core = s
    .toLowerCase()
    .replace(/[^a-z0-9]+/gi, '-')
    .replace(/^-+|-+$/g, '');
  return `${ns}-${core}`.slice(0, 200);
}

export function registerMenuCommitRoute(app: Express, deps: MenuCommitDeps): void {
  const gate = requireAdmin({ token: deps.adminToken });

  app.post('/api/admin/menu/import/commit', gate, async (req, res) => {
    const parsed = CommitBodySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: parsed.error.issues.map(i => i.message).join('; '),
      });
      return;
    }

    const { draft, namespace } = parsed.data;

    // Idempotency: refuse if any category or product with this namespace slug
    // prefix already exists. Caller must pick a fresh namespace (e.g. include
    // a timestamp) to commit again — this prevents silent double-inserts.
    const { data: existing, error: chkErr } = await deps.client
      .from('categories')
      .select('id')
      .like('slug', `${namespace}-%`)
      .limit(1);
    if (chkErr) {
      res.status(500).json({ error: chkErr.message });
      return;
    }
    if (existing && existing.length > 0) {
      res.status(409).json({ error: `namespace '${namespace}' already committed` });
      return;
    }

    // We insert categories first, remember their ids, then products. If product
    // insert fails midway we delete the categories we just created — manual
    // compensating transaction since PostgREST has no multi-table txn.
    const insertedCategoryIds: number[] = [];
    let categoriesInserted = 0;
    let productsInserted = 0;

    try {
      for (let i = 0; i < draft.categories.length; i++) {
        const c = draft.categories[i];
        const catSlug = slugify(namespace, c.name);
        const { data: cat, error: catErr } = await deps.client
          .from('categories')
          .insert({
            name: c.name,
            slug: catSlug,
            sortOrder: i,
            isActive: true,
          })
          .select('id')
          .single();
        if (catErr || !cat) throw new Error(catErr?.message ?? 'category insert failed');
        insertedCategoryIds.push(cat.id as number);
        categoriesInserted++;

        const rows = c.items.map((it, idx) => ({
          categoryId: cat.id as number,
          name: it.name,
          slug: slugify(namespace, `${c.name}-${it.name}-${idx}`),
          description: it.description ?? null,
          basePrice: it.priceCents,
          hasVariants: Array.isArray(it.variants) && it.variants.length > 0,
          variants: it.variants ?? null,
          isAvailable: true,
          sortOrder: idx,
        }));
        const { error: prodErr, count } = await deps.client
          .from('products')
          .insert(rows, { count: 'exact' });
        if (prodErr) throw new Error(prodErr.message);
        productsInserted += count ?? rows.length;
      }

      res.status(201).json({ categoriesInserted, productsInserted, namespace });
    } catch (e) {
      // Compensating cleanup: roll back what we managed to insert.
      if (insertedCategoryIds.length) {
        await deps.client
          .from('products')
          .delete()
          .in('categoryId', insertedCategoryIds);
        await deps.client.from('categories').delete().in('id', insertedCategoryIds);
      }
      res.status(500).json({ error: (e as Error).message });
    }
  });
}
