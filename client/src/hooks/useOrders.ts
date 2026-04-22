import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { supabase, isSupabaseConfigured, Order } from '@/lib/supabase';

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
      if (!supabase) throw new Error('Supabase ist nicht konfiguriert');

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
          deliveryFee: 0,
          discount: 0,
          total: input.totalAmount,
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
    },
  });
}

export function useOrders() {
  return useQuery({
    queryKey: ['orders'],
    queryFn: async (): Promise<Order[]> => {
      if (!supabase) return [];
      const { data, error } = await supabase
        .from('orders')
        .select('*')
        .order('createdAt', { ascending: false });

      if (error) throw error;
      return data || [];
    },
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
      if (!supabase) return {};
      const { data, error } = await supabase
        .from('orderItems')
        .select('*')
        .in('orderId', sortedIds);

      if (error) throw error;
      const grouped: Record<number, OrderItemRow[]> = {};
      (data ?? []).forEach((row: OrderItemRow) => {
        (grouped[row.orderId] ??= []).push(row);
      });
      return grouped;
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
      if (!supabase) throw new Error('Supabase ist nicht konfiguriert');
      const { data, error } = await supabase
        .from('orders')
        .update({ status })
        .eq('id', orderId)
        .select();
      if (error) throw error;
      if (!data || data.length === 0) {
        throw new Error('Status-Änderung wurde von der DB ignoriert (RLS-Policy?). 0 rows betroffen.');
      }
      return { success: true };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['orders'] });
    },
  });
}
