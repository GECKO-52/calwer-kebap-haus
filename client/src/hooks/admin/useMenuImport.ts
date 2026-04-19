import { useMutation } from '@tanstack/react-query';
import { adminFetch } from './useAdminToken';

export interface MenuItemDraft {
  name: string;
  description?: string;
  priceCents: number;
  variants?: { label: string; priceCents: number }[];
}
export interface MenuCategoryDraft {
  name: string;
  items: MenuItemDraft[];
}
export interface MenuDraft {
  categories: MenuCategoryDraft[];
}

async function fileToBase64(file: File): Promise<{ base64: string; mimeType: string }> {
  const buf = await file.arrayBuffer();
  const bytes = new Uint8Array(buf);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
  return { base64: btoa(binary), mimeType: file.type };
}

export function useMenuExtract(token: string | null) {
  return useMutation({
    mutationFn: async (file: File) => {
      const { base64, mimeType } = await fileToBase64(file);
      const res = await adminFetch(token, '/api/admin/menu/import', {
        method: 'POST',
        body: JSON.stringify({ image: base64, mimeType }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: 'unknown' }));
        throw new Error(err.error ?? `extract failed: ${res.status}`);
      }
      return (await res.json()) as MenuDraft;
    },
  });
}

export function useMenuCommit(token: string | null) {
  return useMutation({
    mutationFn: async (args: { draft: MenuDraft; namespace: string }) => {
      const res = await adminFetch(token, '/api/admin/menu/import/commit', {
        method: 'POST',
        body: JSON.stringify(args),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: 'unknown' }));
        throw new Error(err.error ?? `commit failed: ${res.status}`);
      }
      return (await res.json()) as {
        categoriesInserted: number;
        productsInserted: number;
        namespace: string;
      };
    },
  });
}
