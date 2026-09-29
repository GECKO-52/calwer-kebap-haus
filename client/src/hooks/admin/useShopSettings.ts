import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { ShopSettings } from '@shared/settings';
import { adminFetch } from './useAdminToken';

export interface SettingsResponse {
  settings: ShopSettings;
  version: string;
  updatedAt: string | null;
}

export class SettingsError extends Error {
  constructor(message: string, public status: number, public issues: { path: string; message: string }[] = []) {
    super(message);
  }
}

const KEY = ['admin', 'settings'] as const;

export function useShopSettings(token: string | null) {
  return useQuery<SettingsResponse>({
    queryKey: KEY,
    enabled: Boolean(token),
    queryFn: async () => {
      const res = await adminFetch(token, '/api/admin/settings');
      if (!res.ok) throw new SettingsError('Einstellungen konnten nicht geladen werden', res.status);
      return res.json();
    },
  });
}

export function useSaveShopSettings(token: string | null) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ settings, version }: { settings: ShopSettings; version: string }) => {
      const res = await adminFetch(token, '/api/admin/settings', {
        method: 'PUT',
        headers: { 'If-Match': version },
        body: JSON.stringify(settings),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new SettingsError(body.error ?? 'Speichern fehlgeschlagen', res.status, body.issues ?? []);
      return body as { settings: ShopSettings; version: string };
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: KEY });
    },
  });
}
