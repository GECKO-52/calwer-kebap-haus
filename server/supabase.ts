import { createClient } from '@supabase/supabase-js';
import 'dotenv/config';

const supabaseUrl = process.env.VITE_SUPABASE_URL || '';
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY || '';

const supabase = supabaseUrl && supabaseKey
  ? createClient(supabaseUrl, supabaseKey)
  : null;

function getClient() {
  if (!supabase) throw new Error('Supabase nicht konfiguriert');
  return supabase;
}

export const supabaseDb = {
  async getCategories() {
    const { data, error } = await getClient()
      .from('categories')
      .select('*')
      .eq('isActive', true)
      .order('sortOrder');
    if (error) throw error;
    return data ?? [];
  },

  async getProducts(categoryId?: number) {
    // Server-seitig von server/_core/ai-guardrails.ts aufgerufen (AI-Order-Validierung).
    // Ohne Timeout hing ein fetch gegen das pausierte Supabase-Projekt reproduzierbar
    // ~7s, bevor es fehlschlug — zu lang für eine Validierung im Bestellpfad. Gebunden
    // auf 2.5s, danach greift der bestehende Drizzle/Local-Fallback in loadProducts().
    let query = getClient().from('products').select('*').order('sortOrder').abortSignal(AbortSignal.timeout(2500));
    if (categoryId) query = query.eq('categoryId', categoryId);
    const { data, error } = await query;
    if (error) throw error;
    return (data ?? []).map((p: any) => ({
      ...p,
      variants: p.variants
        ? (typeof p.variants === 'string' ? JSON.parse(p.variants) : p.variants)
        : null,
    }));
  },

  async getProductBySlug(slug: string) {
    const { data, error } = await getClient()
      .from('products')
      .select('*')
      .eq('slug', slug)
      .single();
    if (error) return null;
    return data;
  },

  async getProductById(id: number) {
    const { data, error } = await getClient()
      .from('products')
      .select('*')
      .eq('id', id)
      .single();
    if (error) return null;
    return data;
  },

  async getFeaturedProducts(limit: number) {
    const { data, error } = await getClient()
      .from('products')
      .select('*')
      .eq('isFeatured', true)
      .limit(limit);
    if (error) throw error;
    return data ?? [];
  },

  async searchProducts(query: string) {
    const { data, error } = await getClient()
      .from('products')
      .select('*')
      .ilike('name', `%${query}%`);
    if (error) throw error;
    return data ?? [];
  },

  async createOrder(order: Record<string, unknown>) {
    const { data, error } = await getClient()
      .from('orders')
      .insert(order)
      .select()
      .single();
    if (error) throw error;
    return data;
  },

  async createOrderItems(items: Record<string, unknown>[]) {
    const { error } = await getClient().from('orderItems').insert(items);
    if (error) throw error;
  },

  async getOrders() {
    const { data, error } = await getClient()
      .from('orders')
      .select('*')
      .order('createdAt', { ascending: false });
    if (error) throw error;
    return data ?? [];
  },

  async updateOrderStatus(orderId: number, status: string) {
    const { error } = await getClient()
      .from('orders')
      .update({ status })
      .eq('id', orderId);
    if (error) throw error;
  },
};
