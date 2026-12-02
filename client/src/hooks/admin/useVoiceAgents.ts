import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { adminFetch } from './useAdminToken';

export type VoicePurpose = 'bestellung' | 'reklamation' | 'beratung' | 'allgemein' | 'custom';

export interface VoiceAgent {
  id: number;
  name: string;
  purpose: VoicePurpose;
  elevenlabsAgentId: string | null;
  systemPrompt: string | null;
  voiceId: string | null;
  phoneNumber: string | null;
  active: boolean;
  tenantId: number | null;
  createdAt: string;
  updatedAt: string;
}

const KEY = ['admin', 'voice', 'agents'] as const;

export function useVoiceAgents(token: string | null) {
  return useQuery<VoiceAgent[]>({
    queryKey: KEY,
    enabled: Boolean(token),
    queryFn: async () => {
      const res = await adminFetch(token, '/api/admin/voice/agents');
      if (!res.ok) throw new Error(`list failed: ${res.status}`);
      return res.json();
    },
    // PA-0 Admin Control Center (2026-11-15): siehe useMenu.ts — direkt an Supabase
    // gebunden, ein Ausfall braucht keinen sofortigen Retry.
    retry: false,
  });
}

export function useCreateVoiceAgent(token: string | null) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: {
      name: string;
      purpose: VoicePurpose;
      systemPrompt?: string;
      elevenlabsAgentId?: string;
    }) => {
      const res = await adminFetch(token, '/api/admin/voice/agents', {
        method: 'POST',
        body: JSON.stringify(input),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: 'unknown' }));
        throw new Error(err.error ?? `create failed: ${res.status}`);
      }
      return (await res.json()) as VoiceAgent;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}

export function useUpdateVoiceAgent(token: string | null) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, patch }: { id: number; patch: Partial<VoiceAgent> }) => {
      const res = await adminFetch(token, `/api/admin/voice/agents/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(patch),
      });
      if (!res.ok) throw new Error(`update failed: ${res.status}`);
      return (await res.json()) as VoiceAgent;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}

export function useDeleteVoiceAgent(token: string | null) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: number) => {
      const res = await adminFetch(token, `/api/admin/voice/agents/${id}`, {
        method: 'DELETE',
      });
      if (!res.ok) throw new Error(`delete failed: ${res.status}`);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}
