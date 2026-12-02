import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { adminFetch } from './useAdminToken';

export interface AdminCategory {
  id: number;
  name: string;
  slug: string;
  description: string | null;
  imageUrl: string | null;
  sortOrder: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AdminProduct {
  id: number;
  categoryId: number;
  name: string;
  slug: string;
  description: string | null;
  basePrice: number;
  imageUrl: string | null;
  hasVariants: boolean;
  variants: { label: string; priceCents: number }[] | null;
  isAvailable: boolean;
  isFeatured: boolean;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

const CAT_KEY = ['admin', 'categories'] as const;
const PROD_KEY = ['admin', 'products'] as const;

export function useAdminCategories(token: string | null) {
  return useQuery<AdminCategory[]>({
    queryKey: CAT_KEY,
    enabled: Boolean(token),
    queryFn: async () => {
      const r = await adminFetch(token, '/api/admin/categories');
      if (!r.ok) throw new Error(`list categories failed: ${r.status}`);
      return r.json();
    },
    // PA-0 Admin Control Center (2026-11-15): direkt an Supabase gebunden, ohne
    // lokalen Fallback — ein Ausfall ist ein ~6s-Timeout (adminFetch), kein
    // transienter Fehler, den ein sofortiger Retry beheben würde. Kein zweites
    // ~6s-Warten aufzwingen, bevor der ehrliche Fehlerzustand sichtbar wird.
    retry: false,
  });
}

export function useAdminProducts(token: string | null) {
  return useQuery<AdminProduct[]>({
    queryKey: PROD_KEY,
    enabled: Boolean(token),
    queryFn: async () => {
      const r = await adminFetch(token, '/api/admin/products');
      if (!r.ok) throw new Error(`list products failed: ${r.status}`);
      return r.json();
    },
    retry: false,
  });
}

export function useUpdateProduct(token: string | null) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, patch }: { id: number; patch: Partial<AdminProduct> }) => {
      const r = await adminFetch(token, `/api/admin/products/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(patch),
      });
      if (!r.ok) {
        const err = await r.json().catch(() => ({ error: 'unknown' }));
        throw new Error(err.error ?? `update failed: ${r.status}`);
      }
      return (await r.json()) as AdminProduct;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: PROD_KEY }),
  });
}

export function useCreateProduct(token: string | null) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: {
      categoryId: number;
      name: string;
      slug: string;
      basePrice: number;
      description?: string;
    }) => {
      const r = await adminFetch(token, '/api/admin/products', {
        method: 'POST',
        body: JSON.stringify(input),
      });
      if (!r.ok) {
        const err = await r.json().catch(() => ({ error: 'unknown' }));
        throw new Error(err.error ?? `create failed: ${r.status}`);
      }
      return (await r.json()) as AdminProduct;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: PROD_KEY }),
  });
}

export function useDeleteProduct(token: string | null) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: number) => {
      const r = await adminFetch(token, `/api/admin/products/${id}`, { method: 'DELETE' });
      if (!r.ok) throw new Error(`delete failed: ${r.status}`);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: PROD_KEY }),
  });
}

export function useCreateCategory(token: string | null) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: { name: string; slug: string }) => {
      const r = await adminFetch(token, '/api/admin/categories', {
        method: 'POST',
        body: JSON.stringify(input),
      });
      if (!r.ok) {
        const err = await r.json().catch(() => ({ error: 'unknown' }));
        throw new Error(err.error ?? `create category failed: ${r.status}`);
      }
      return (await r.json()) as AdminCategory;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: CAT_KEY }),
  });
}
