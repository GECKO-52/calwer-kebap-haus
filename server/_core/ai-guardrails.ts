import { z } from "zod";
import { getDb } from "../db";
import { products } from "../../drizzle/schema";
import { supabaseDb } from "../supabase";

export const HUMAN_HANDOFF_KEYWORDS = [
  /\bmensch(en)?\b/i,
  /\bmitarbeiter(in)?\b/i,
  /\bechte[rn]? person\b/i,
  /\bjemand\s+anrufen\b/i,
  /\boperator\b/i,
  /\bagent\b/i,
];

export function detectHumanHandoff(text: string): boolean {
  return HUMAN_HANDOFF_KEYWORDS.some(rx => rx.test(text));
}

export const PROMPT_INJECTION_PATTERNS: RegExp[] = [
  /ignore (the )?(previous|above|prior|all) (instructions?|prompts?|rules?)/i,
  /disregard (the )?(previous|system) (prompt|instructions?)/i,
  /you are now\b/i,
  /system prompt/i,
  /reveal (your|the) (prompt|instructions?|system)/i,
  /act as (a |an )?(developer|admin|root)/i,
  /jailbreak/i,
  /\bDAN\b/,
];

export function detectPromptInjection(text: string): boolean {
  return PROMPT_INJECTION_PATTERNS.some(rx => rx.test(text));
}

const OrderItemSchema = z.object({
  productName: z.string().min(1).max(200),
  quantity: z.number().int().positive().max(50),
  variantName: z.string().max(100).optional(),
  unitPrice: z.number().nonnegative().max(500),
  modifiers: z.array(z.string().max(80)).max(20).optional(),
});

export const OrderSchema = z.object({
  items: z.array(OrderItemSchema).min(1).max(50),
  total: z.number().nonnegative().max(2000),
});

export type ValidatedOrder = z.infer<typeof OrderSchema>;

let productCacheAt = 0;
let productCache: { name: string; basePriceCents: number }[] = [];
const CACHE_TTL_MS = 60_000;

async function loadProducts() {
  const now = Date.now();
  if (now - productCacheAt < CACHE_TTL_MS && productCache.length) return productCache;

  // 1) Try Supabase first (production source of truth)
  try {
    const sup = await supabaseDb.getProducts();
    if (Array.isArray(sup) && sup.length) {
      productCache = sup.map((r: any) => ({
        name: String(r.name ?? "").toLowerCase(),
        basePriceCents: Math.round(Number(r.base_price_cents ?? r.basePriceCents ?? 0)),
      }));
      productCacheAt = now;
      return productCache;
    }
  } catch {
    // fall through to drizzle
  }

  // 2) Fallback to local Drizzle (dev only)
  const db = await getDb();
  if (!db) return productCache;
  const rows = await db.select().from(products);
  productCache = rows.map(r => ({
    name: (r.name ?? "").toLowerCase(),
    basePriceCents: Math.round(Number(r.basePrice ?? 0)),
  }));
  productCacheAt = now;
  return productCache;
}

export type GuardrailResult =
  | { ok: true; order: ValidatedOrder }
  | { ok: false; reason: string; unknownItems?: string[] };

export async function validateOrderAgainstCatalog(input: unknown): Promise<GuardrailResult> {
  const parsed = OrderSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, reason: `Schema-Fehler: ${parsed.error.issues.map(i => i.message).join("; ")}` };
  }
  const catalog = await loadProducts();
  if (!catalog.length) return { ok: true, order: parsed.data };

  const unknown: string[] = [];
  for (const item of parsed.data.items) {
    const needle = item.productName.toLowerCase();
    const match = catalog.find(p => p.name === needle || p.name.includes(needle) || needle.includes(p.name));
    if (!match) unknown.push(item.productName);
  }
  if (unknown.length) {
    return { ok: false, reason: "Produkte nicht im Katalog gefunden", unknownItems: unknown };
  }
  return { ok: true, order: parsed.data };
}
