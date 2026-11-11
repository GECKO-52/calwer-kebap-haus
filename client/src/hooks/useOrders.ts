import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { staffFetch } from '@/lib/staffFetch';
import { useEffect } from 'react';
import { supabase, Order } from '@/lib/supabase';

interface CreateOrderInput {
  customerName: string;
  customerEmail?: string;
  customerPhone: string;
  deliveryStreet: string;
  deliveryHouseNumber: string;
  deliveryFloor?: string;
  deliveryPostalCode: string;
  deliveryCity: string;
  deliveryNotes?: string;
  paymentMethod: 'cash' | 'paypal';
  items: {
    productId: number;
    quantity: number;
    priceAtOrder: number;
    variant?: string | null;
    extras?: string[];
  }[];
  totalAmount: number;
  deliveryFee?: number;
}

// Bestellnummern werden ausschließlich serverseitig vergeben (sequenziell, ORD-<id>),
// siehe server/orders-local.ts createOrder(). Kein Client-Pfad darf Orders/OrderItems
// mehr direkt in der DB anlegen — das war der RLS-Bypass (P0-2, 2026-11-10).
export function useCreateOrder() {
  return useMutation({
    mutationFn: async (input: CreateOrderInput) => {
      const localInput = {
        ...input,
        items: input.items.map(item => ({
          ...item,
          productName: (item as any).productName ?? `Produkt #${item.productId}`,
        })),
      };
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(localInput),
      });
      if (!res.ok) throw new Error('Bestellung konnte nicht gespeichert werden');
      return res.json();
    },
  });
}

export function useOrders() {
  return useQuery({
    queryKey: ['orders'],
    queryFn: async (): Promise<Order[]> => {
      try {
        const res = await staffFetch('/api/orders');
        if (res.ok) return res.json();
      } catch (_e) {}
      return [];
    },
    refetchInterval: 15_000,
  });
}

/**
 * Lädt alle OrderItems für die übergebenen orderIds in einer Query.
 * Returnt Map<orderId, OrderItem[]> für schnellen Lookup im UI.
 */
export function useOrderItems(orderIds: number[]) {
  const sortedIds = [...orderIds].sort((a, b) => a - b);
  return useQuery({
    queryKey: ['orderItems', sortedIds],
    enabled: sortedIds.length > 0,
    queryFn: async (): Promise<Record<number, OrderItemRow[]>> => {
      try {
        const res = await staffFetch(`/api/orders/items?orderIds=${sortedIds.join(',')}`);
        if (res.ok) {
          const rows: OrderItemRow[] = await res.json();
          const grouped: Record<number, OrderItemRow[]> = {};
          rows.forEach(row => {
            (grouped[row.orderId] ??= []).push(row);
          });
          return grouped;
        }
      } catch (_e) {}
      return {};
    },
  });
}

export interface OrderItemRow {
  id: number;
  orderId: number;
  productId: number;
  productName: string;
  variant: string | null;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  extras: string[] | null;
  createdAt: string;
}

export function useRealtimeOrders() {
  const queryClient = useQueryClient();

  useEffect(() => {
    const client = supabase;
    if (!client) return;

    const channel = client
      .channel('orders-realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'orders' }, () => {
        queryClient.invalidateQueries({ queryKey: ['orders'] });
      })
      .subscribe();

    return () => {
      client.removeChannel(channel);
    };
  }, [queryClient]);
}

export function useUpdateOrderStatus() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ orderId, status }: { orderId: number; status: Order['status'] }) => {
      const res = await staffFetch(`/api/orders/${orderId}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });
      if (!res.ok) throw new Error('Status-Update fehlgeschlagen');
      return { success: true };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['orders'] });
    },
  });
}
