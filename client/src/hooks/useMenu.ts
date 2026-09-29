import { useQuery } from '@tanstack/react-query';
import { supabase, isSupabaseConfigured, Category, Product } from '@/lib/supabase';

async function fetchFromLocalAPI<T>(endpoint: string): Promise<T> {
  const response = await fetch(`/api/${endpoint}`);
  if (!response.ok) throw new Error(`API error: ${response.status}`);
  return response.json();
}

export function useCategories() {
  return useQuery({
    queryKey: ['categories'],
    queryFn: async (): Promise<Category[]> => {
      if (isSupabaseConfigured && supabase) {
        try {
          const { data, error } = await supabase
            .from('categories')
            .select('*')
            .eq('isActive', true)
            .order('sortOrder');

          if (!error && data) return data;
          // Supabase pausiert oder Fehler → lokale API
          console.warn('Supabase unavailable, falling back to local API:', error?.message);
        } catch (e) {
          console.warn('Supabase failed, falling back to local API:', e);
        }
      }

      try {
        return await fetchFromLocalAPI<Category[]>('categories');
      } catch {
        return [];
      }
    },
  });
}

export function useProducts(categoryId?: number) {
  return useQuery({
    queryKey: ['products', categoryId],
    queryFn: async (): Promise<Product[]> => {
      if (isSupabaseConfigured && supabase) {
        try {
          let query = supabase.from('products').select('*').order('sortOrder');
          if (categoryId) query = query.eq('categoryId', categoryId);

          const { data, error } = await query;

          if (!error && data) {
            return data.map(p => ({
              ...p,
              variants: p.variants
                ? (typeof p.variants === 'string' ? JSON.parse(p.variants) : p.variants)
                : null,
            }));
          }
          console.warn('Supabase unavailable, falling back to local API:', error?.message);
        } catch (e) {
          console.warn('Supabase failed, falling back to local API:', e);
        }
      }

      try {
        return await fetchFromLocalAPI<Product[]>('products');
      } catch {
        return [];
      }
    },
  });
}
