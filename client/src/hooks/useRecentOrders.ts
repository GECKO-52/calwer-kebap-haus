import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import type { OrderStatus } from '@shared/orderStatus';

export interface RecentOrder {
  id: number;
  orderNumber: string;
  customerName: string;
  status: OrderStatus;
  total: number; // cents
  createdAt: string; // ISO
}

/**
 * Recent-orders feed for /admin Overview live-panel. Limits at the DB level
 * (not slice(0, n) after a full scan) so we stay cheap as the orders table
 * grows. Explicit select keeps bandwidth minimal and the hook-contract
 * obvious.
 *
 * Realtime: relies on useRealtimeOrders() elsewhere on the page — it
 * invalidates queryKey=['orders'] which is a prefix of our key, so we
 * re-fetch on push. The 30 s refetchInterval is a belt-and-braces safety
 * net for the case where the Supabase Realtime channel silently disconnects.
 */
export function useRecentOrders(limit: number = 5) {
  return useQuery<RecentOrder[]>({
    queryKey: ['orders', 'recent', limit],
    queryFn: async () => {
      if (!supabase) return [];
      const { data, error } = await supabase
        .from('orders')
        .select('id, orderNumber, customerName, status, total, createdAt')
        .order('createdAt', { ascending: false })
        .limit(limit);
      if (error) throw error;
      return (data ?? []) as RecentOrder[];
    },
    refetchInterval: 30_000,
    staleTime: 10_000,
  });
}
