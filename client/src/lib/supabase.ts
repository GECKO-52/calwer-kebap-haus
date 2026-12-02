import { createClient, SupabaseClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

// Only create client if both URL and key are configured
export const supabase: SupabaseClient | null = 
  supabaseUrl && supabaseAnonKey 
    ? createClient(supabaseUrl, supabaseAnonKey)
    : null;

export const isSupabaseConfigured = Boolean(supabase);

// Database types
export interface Category {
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

export interface Product {
  id: number;
  categoryId: number;
  name: string;
  slug: string;
  description: string | null;
  basePrice: number;
  imageUrl: string | null;
  hasVariants: boolean;
  variants: ProductVariant[] | null;
  isAvailable: boolean;
  isFeatured: boolean;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface ProductVariant {
  name: string;
  price: number;
}

export interface Order {
  id: number;
  orderNumber: string;
  status: 'pending' | 'confirmed' | 'preparing' | 'ready' | 'delivering' | 'delivered' | 'picked_up' | 'cancelled';
  /** P0 Order Type Integrity (2026-11-15). */
  orderType: 'delivery' | 'pickup';
  customerName: string;
  customerEmail: string | null;
  customerPhone: string;
  deliveryStreet: string;
  deliveryHouseNumber: string;
  deliveryFloor: string | null;
  deliveryPostalCode: string;
  deliveryCity: string;
  deliveryNotes: string | null;
  subtotal: number;
  deliveryFee: number;
  discount: number;
  total: number;
  paymentMethod: 'cash' | 'card' | 'paypal' | 'online';
  paymentStatus: 'pending' | 'paid' | 'failed';
  expectedReadyAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface OrderItem {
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

export interface User {
  id: string;
  email: string | null;
  name: string | null;
  role: 'user' | 'admin';
}
