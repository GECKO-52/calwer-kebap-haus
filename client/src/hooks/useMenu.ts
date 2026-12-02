import { useQuery } from '@tanstack/react-query';
import { supabase, isSupabaseConfigured, Category, Product } from '@/lib/supabase';

async function fetchFromLocalAPI<T>(endpoint: string): Promise<T> {
  const response = await fetch(`/api/${endpoint}`);
  if (!response.ok) throw new Error(`API error: ${response.status}`);
  return response.json();
}

/**
 * PA-0 Emergency Stabilization (2026-11-14), Phase G: `isSupabaseConfigured` ist nur
 * "URL + Key sind gesetzt", nicht "Supabase ist erreichbar". Live-Messung im Browser
 * (Performance-API) zeigte: ohne Timeout hängt der Versuch über mehrere Sekunden (DNS-
 * Fehlschlag + Retry-Backoff), bevor überhaupt die längst verfügbare lokale API
 * versucht wird — das war der Hauptanteil der "Lade Speisekarte"-Wartezeit. Diese
 * Funktion lässt den Supabase-Versuch nach kurzer Zeit fehlschlagen, statt zu hängen,
 * damit der Fallback sofort greift. Keine künstliche Mindestladezeit wird eingeführt —
 * nur eine Obergrenze für den externen Versuch.
 */
function withTimeout<T>(promise: PromiseLike<T>, ms: number): Promise<T> {
  return Promise.race([
    Promise.resolve(promise),
    new Promise<T>((_, reject) => setTimeout(() => reject(new Error(`Supabase timeout after ${ms}ms`)), ms)),
  ]);
}

const SUPABASE_TIMEOUT_MS = 1200;

/**
 * PA-0 Cinematic Verification Fixes — Finding #4 (CLS ≈ 0,27): Root Cause war nicht
 * der Timeout-Wert selbst, sondern dass der lokale API-Fallback erst GESTARTET wurde,
 * NACHDEM der Supabase-Versuch bereits fehlgeschlagen/getimed-out war (sequenziell) —
 * bei pausiertem/unerreichbarem Supabase hieß das: Kunde wartet bis zu 1200ms auf
 * nichts, bevor der längst verfügbare lokale Request überhaupt losgeht. Fix: beide
 * Quellen gleichzeitig starten (`Promise.any`) und die erste erfolgreiche Antwort
 * nehmen — ist Supabase erreichbar und schnell, gewinnt es wie bisher; ist es
 * unerreichbar, kommt die lokale API ohne künstliche Wartezeit durch. Keine neue
 * Datenquelle, keine DB-Migration — nur die bestehenden zwei Quellen anders verdrahtet.
 * `Promise.any` wirft nur, wenn BEIDE fehlschlagen (siehe PA-0 Phase H unten).
 */
async function fetchCategoriesFromSupabase(): Promise<Category[]> {
  if (!isSupabaseConfigured || !supabase) throw new Error('Supabase not configured');
  const { data, error } = await withTimeout(
    supabase.from('categories').select('*').eq('isActive', true).order('sortOrder'),
    SUPABASE_TIMEOUT_MS,
  );
  if (error || !data) throw error ?? new Error('Supabase: no category data');
  return data;
}

async function fetchProductsFromSupabase(categoryId?: number): Promise<Product[]> {
  if (!isSupabaseConfigured || !supabase) throw new Error('Supabase not configured');
  let query = supabase.from('products').select('*').order('sortOrder');
  if (categoryId) query = query.eq('categoryId', categoryId);
  const { data, error } = await withTimeout(query, SUPABASE_TIMEOUT_MS);
  if (error || !data) throw error ?? new Error('Supabase: no product data');
  return data.map(p => ({
    ...p,
    variants: p.variants
      ? (typeof p.variants === 'string' ? JSON.parse(p.variants) : p.variants)
      : null,
  }));
}

export function useCategories() {
  return useQuery({
    queryKey: ['categories'],
    queryFn: async (): Promise<Category[]> => {
      try {
        return await Promise.any([
          fetchCategoriesFromSupabase(),
          fetchFromLocalAPI<Category[]>('categories'),
        ]);
      } catch (e) {
        // PA-0 Phase H: NICHT mehr still zu [] zurückfallen, wenn auch die lokale API
        // fehlschlägt — das sah für den Kunden identisch aus wie "keine Kategorien
        // vorhanden". Werfen, damit React Query isError setzt und die Seite einen
        // erkennbaren Fehlerzustand statt eines leeren Menüs zeigt.
        console.warn('Supabase and local API both unavailable (categories):', e);
        throw e;
      }
    },
  });
}

export function useProducts(categoryId?: number) {
  return useQuery({
    queryKey: ['products', categoryId],
    queryFn: async (): Promise<Product[]> => {
      try {
        return await Promise.any([
          fetchProductsFromSupabase(categoryId),
          fetchFromLocalAPI<Product[]>('products'),
        ]);
      } catch (e) {
        // PA-0 Phase H: siehe useCategories — werfen statt still [] zurückzugeben.
        console.warn('Supabase and local API both unavailable (products):', e);
        throw e;
      }
    },
  });
}
