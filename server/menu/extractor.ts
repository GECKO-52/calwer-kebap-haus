import { z } from 'zod';
import { createVisionProviderFromEnv, type VisionProvider } from './providers';

// Accept both `null` (what most LLMs emit for absent optional fields) and
// `undefined` (TypeScript-native). Transform empty strings / empty arrays to
// undefined so downstream code doesn't need to remember both conventions.
const nullableTrimmedString = z
  .union([z.string(), z.null()])
  .transform(s => (s === null ? undefined : s.replace(/\s+/g, ' ').trim()))
  .transform(s => (s === '' ? undefined : s));

const ItemVariantSchema = z.object({
  label: z.string().trim().min(1).max(80),
  priceCents: z.number().int().nonnegative(),
});

const nullableVariants = z
  .union([z.array(ItemVariantSchema), z.null()])
  .transform(v => (v === null || v.length === 0 ? undefined : v));

const ItemSchema = z.object({
  name: z
    .string()
    .transform(s => s.replace(/\s+/g, ' ').trim())
    .pipe(z.string().min(1).max(200)),
  description: nullableTrimmedString.optional(),
  priceCents: z.number().int().nonnegative(),
  variants: nullableVariants.optional(),
});

const CategorySchema = z.object({
  // Use a placeholder name for categories the LLM left blank ("") — keeps the
  // draft usable (admin renames it manually) instead of 502'ing the upload.
  name: z
    .string()
    .transform(s => s.replace(/\s+/g, ' ').trim())
    .transform(s => (s === '' ? 'Sonstiges' : s))
    .pipe(z.string().min(1).max(120)),
  items: z.array(ItemSchema).min(1).max(80),
});

const MenuDraftSchema = z.object({
  categories: z.array(CategorySchema).min(1).max(30),
});

export type MenuDraft = z.infer<typeof MenuDraftSchema>;
export type MenuCategoryDraft = z.infer<typeof CategorySchema>;
export type MenuItemDraft = z.infer<typeof ItemSchema>;

function stripCodeFence(text: string): string {
  let t = text.trim();
  t = t.replace(/^```(?:json)?\s*/i, '');
  t = t.replace(/\s*```\s*$/, '');
  return t.trim();
}

/**
 * Drop items the LLM failed to price. Vision models occasionally emit
 * `priceCents: null` when a price on the photo is smudged or cut off —
 * failing the whole extraction over a single row is worse UX than handing
 * the admin a draft with the readable items filled in. Empty categories
 * after filtering are dropped too.
 */
function pruneInvalidItems(value: unknown): unknown {
  if (!value || typeof value !== 'object' || !Array.isArray((value as { categories?: unknown }).categories)) {
    return value;
  }
  const draft = value as { categories: Array<{ items?: unknown[]; [k: string]: unknown }> };
  const prunedCategories = draft.categories
    .map(cat => {
      if (!Array.isArray(cat.items)) return null;
      const items = cat.items.filter(
        (it): it is { priceCents: number; [k: string]: unknown } =>
          !!it &&
          typeof it === 'object' &&
          typeof (it as { priceCents: unknown }).priceCents === 'number' &&
          Number.isFinite((it as { priceCents: number }).priceCents) &&
          (it as { priceCents: number }).priceCents >= 0
      );
      if (items.length === 0) return null;
      return { ...cat, items };
    })
    .filter((c): c is NonNullable<typeof c> => c !== null);
  return { ...draft, categories: prunedCategories };
}

export function parseMenuResponse(raw: string): MenuDraft {
  const cleaned = stripCodeFence(raw);
  let json: unknown;
  try {
    json = JSON.parse(cleaned);
  } catch (e) {
    throw new Error(`Failed to parse menu response as JSON: ${(e as Error).message}`);
  }
  const pruned = pruneInvalidItems(json);
  const result = MenuDraftSchema.safeParse(pruned);
  if (!result.success) {
    // Log the raw LLM output so we can inspect malformed responses in dev.
    // eslint-disable-next-line no-console
    console.error('[menu] raw LLM response that failed schema:', cleaned.slice(0, 2000));
    throw new Error(
      `Menu schema validation failed: ${result.error.issues
        .map(i => `${i.path.join('.')}: ${i.message}`)
        .join('; ')}`
    );
  }
  return result.data;
}

export const SUPPORTED_MIME = [
  'image/jpeg',
  'image/png',
  'image/gif',
  'image/webp',
] as const;
export type SupportedMime = (typeof SUPPORTED_MIME)[number];

const SYSTEM_PROMPT = `Du bist ein OCR-Parser für Speisekarten-Fotos. Lies das Bild Zeile für Zeile. Jede Zeile = ein Gericht mit Preis.`;

const USER_PROMPT = `Extrahiere aus diesem Foto einer Speisekarte alle Kategorien und Gerichte als JSON in diesem Schema:

{"categories":[{"name":"string","items":[{"name":"string","priceCents":integer}]}]}

Preise als ganze Cent-Integer: "8,50 €" → 850, "9,00 €" → 900. Gerichte-Namen vollständig übernehmen wie im Bild (z.B. "Pizza Margherita", nicht nur "Pizza"). Wenn ein Preis nicht erkennbar ist, lass das Gericht ganz weg. Antworte AUSSCHLIESSLICH mit dem JSON, kein Markdown, kein Kommentar.`;

export interface ExtractMenuOptions {
  base64: string;
  mediaType: SupportedMime;
  signal?: AbortSignal;
  /** Override provider for tests / experimentation. Default: from env. */
  provider?: VisionProvider;
}

export interface ExtractMenuUsage {
  inputTokens: number;
  outputTokens: number;
}

export interface ExtractMenuResult {
  draft: MenuDraft;
  usage?: ExtractMenuUsage;
  model: string;
}

export async function extractMenuFromImage(
  opts: ExtractMenuOptions
): Promise<ExtractMenuResult> {
  if (!SUPPORTED_MIME.includes(opts.mediaType)) {
    throw new Error(`unsupported mime type: ${opts.mediaType}`);
  }
  const provider = opts.provider ?? createVisionProviderFromEnv();
  const output = await provider({
    base64: opts.base64,
    mediaType: opts.mediaType,
    systemPrompt: SYSTEM_PROMPT,
    userPrompt: USER_PROMPT,
    signal: opts.signal,
  });
  const draft = parseMenuResponse(output.text);
  return output.usage
    ? { draft, usage: output.usage, model: output.model }
    : { draft, model: output.model };
}
