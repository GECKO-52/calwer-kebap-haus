import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { adminFetch } from './useAdminToken';

export interface QrCode {
  slug: string;
  type: 'table' | 'flyer' | 'poster' | 'karton' | 'social' | 'custom';
  targetPath: string;
  scansTotal: number;
  lastScanAt: string | null;
  active: boolean;
  label: string | null;
  tableId: number | null;
  tenantId: number | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateQrInput {
  type: QrCode['type'];
  targetPath?: string;
  label?: string;
  tableId?: number;
}

const KEY = ['admin', 'qr'] as const;

export function useAdminQrList(token: string | null, filterType?: QrCode['type']) {
  return useQuery<QrCode[]>({
    queryKey: [...KEY, 'list', filterType ?? 'all'],
    enabled: Boolean(token),
    queryFn: async () => {
      const url = filterType ? `/api/admin/qr?type=${filterType}` : '/api/admin/qr';
      const res = await adminFetch(token, url);
      if (!res.ok) throw new Error(`list failed: ${res.status}`);
      return res.json();
    },
    refetchInterval: 15_000, // live scan counts
  });
}

export function useCreateQr(token: string | null) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: CreateQrInput) => {
      const res = await adminFetch(token, '/api/admin/qr', {
        method: 'POST',
        body: JSON.stringify(input),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: 'unknown' }));
        throw new Error(err.error ?? `create failed: ${res.status}`);
      }
      return (await res.json()) as QrCode;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}

export function useRotateQr(token: string | null) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (slug: string) => {
      const res = await adminFetch(token, `/api/admin/qr/${slug}/rotate`, {
        method: 'PATCH',
      });
      if (!res.ok) throw new Error(`rotate failed: ${res.status}`);
      return (await res.json()) as QrCode;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}

export function useToggleQrActive(token: string | null) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ slug, active }: { slug: string; active: boolean }) => {
      const res = await adminFetch(token, `/api/admin/qr/${slug}`, {
        method: 'PATCH',
        body: JSON.stringify({ active }),
      });
      if (!res.ok) throw new Error(`update failed: ${res.status}`);
      return (await res.json()) as QrCode;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}
