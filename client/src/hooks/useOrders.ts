import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { staffFetch } from '@/lib/staffFetch';
import { useEffect } from 'react';
import { supabase, isSupabaseConfigured, Order } from '@/lib/supabase';
import { getDeliveryFee } from '@shared/business';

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

// Ab diesem Zeitstempel werden Bestellnummern sequenziell ab 1 vergeben.
// Bestellungen davor behalten ihre alte ORD-{timestamp}-{random}-Nummer.
const ORDER_NUMBER_RESET_AT = '2026-04-20T22:00:00.000Z';

async function nextSequentialOrderNumber(): Promise<string> {
  if (!supabase) return `ORD-${Date.now()}`;
  const { count } = await supabase
    .from('orders')
    .select('*', { count: 'exact', head: true })
    .gte('createdAt', ORDER_NUMBER_RESET_AT);
  return `ORD-${(count ?? 0) + 1}`;
}

export function useCreateOrder() {
  return useMutation({
    mutationFn: async (input: CreateOrderInput) => {
      // Supabase versuchen
      if (isSupabaseConfigured && supabase) {
        try {
          return await createOrderViaSupabase(supabase, input);
        } catch (_e) {
          console.warn('[useCreateOrder] Supabase fehlgeschlagen, nutze lokale API');
        }
      }
      // Fallback: lokale SQLite-API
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

async function createOrderViaSupabase(client: NonNullable<typeof import('@/lib/supabase').supabase>, input: CreateOrderInput) {
      const supabase = client;

      // Sequenzielle Bestellnummer (ORD-1, ORD-2, ...)
      const orderNumber = await nextSequentialOrderNumber();

      // Create order
      const { data: order, error: orderError } = await supabase
        .from('orders')
        .insert({
          orderNumber,
          status: 'pending',
          customerName: input.customerName,
          customerEmail: input.customerEmail || null,
          customerPhone: input.customerPhone,
          deliveryStreet: input.deliveryStreet,
          deliveryHouseNumber: input.deliveryHouseNumber,
          deliveryFloor: input.deliveryFloor || null,
          deliveryPostalCode: input.deliveryPostalCode,
          deliveryCity: input.deliveryCity,
          deliveryNotes: input.deliveryNotes || null,
          subtotal: input.totalAmount,
          deliveryFee: input.deliveryFee ?? getDeliveryFee(input.totalAmount),
          discount: 0,
          total: input.totalAmount + (input.deliveryFee ?? getDeliveryFee(input.totalAmount)),
          paymentMethod: input.paymentMethod,
          paymentStatus: 'pending',
        })
        .select()
        .single();

      if (orderError) throw orderError;

      // Get product names for order items
      const productIds = input.items.map(item => item.productId);
      const { data: products } = await supabase
        .from('products')
        .select('id, name')
        .in('id', productIds);

      const productMap = new Map(products?.map(p => [p.id, p.name]) || []);

      // Create order items
      const orderItems = input.items.map(item => ({
        orderId: order.id,
        productId: item.productId,
        productName: productMap.get(item.productId) || 'Unknown Product',
        variant: item.variant || null,
        quantity: item.quantity,
        unitPrice: item.priceAtOrder,
        totalPrice: item.priceAtOrder * item.quantity,
        extras: (item.extras && item.extras.length > 0) ? item.extras : null,
      }));

      const { error: itemsError } = await supabase
        .from('orderItems')
        .insert(orderItems);

      if (itemsError) throw itemsError;

      // Optional: WhatsApp/Push-Benachrichtigung via Edge Function.
      // Standardmässig aus — Browser würde sonst CORS-Errors loggen wenn Function nicht deployed ist.
      // In .env mit VITE_NOTIFY_ORDER_ENABLED=true einschalten sobald die Edge Function live ist.
      if (import.meta.env.VITE_NOTIFY_ORDER_ENABLED === 'true') {
        try {
          await supabase.functions.invoke('notify-order', {
            body: {
              orderNumber,
              customerName: input.customerName,
              customerPhone: input.customerPhone,
              deliveryAddress: `${input.deliveryStreet} ${input.deliveryHouseNumber}, ${input.deliveryPostalCode} ${input.deliveryCity}`,
              items: input.items,
              total: input.totalAmount,
              paymentMethod: input.paymentMethod,
            },
          });
        } catch (e) {
          console.warn('Notification failed:', e);
        }
      }

      return {
        success: true,
        orderNumber,
        orderId: order.id,
      };
}

export function useOrders() {
  return useQuery({
    queryKey: ['orders'],
    queryFn: async (): Promise<Order[]> => {
      if (isSupabaseConfigured && supabase) {
        try {
          const { data, error } = await supabase
            .from('orders')
            .select('*')
            .order('createdAt', { ascending: false });
          if (!error && data && data.length > 0) return data;
        } catch (_e) {}
      }
      // Fallback: lokale SQLite-API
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
      // Supabase versuchen
      if (isSupabaseConfigured && supabase) {
        try {
          const { data, error } = await supabase
            .from('orderItems')
            .select('*')
            .in('orderId', sortedIds);
          if (!error && data && data.length > 0) {
            const grouped: Record<number, OrderItemRow[]> = {};
            data.forEach((row: OrderItemRow) => {
              (grouped[row.orderId] ??= []).push(row);
            });
            return grouped;
          }
        } catch (_e) {}
      }
      // Fallback: lokale API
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
      // Supabase versuchen
      if (isSupabaseConfigured && supabase) {
        try {
          const { data, error } = await supabase
            .from('orders')
            .update({ status })
            .eq('id', orderId)
            .select();
          if (!error && data && data.length > 0) return { success: true };
        } catch (_e) {}
      }
      // Fallback: lokale API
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
