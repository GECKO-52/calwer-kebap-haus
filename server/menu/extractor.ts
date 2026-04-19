import { z } from 'zod';
import { createVisionProviderFromEnv, type VisionProvider } from './providers';

const ItemVariantSchema = z.object({
  label: z.string().trim().min(1).max(80),
  priceCents: z.number().int().nonnegative(),
});

const ItemSchema = z.object({
  name: z
    .string()
    .transform(s => s.replace(/\s+/g, ' ').trim())
    .pipe(z.string().min(1).max(200)),
  description: z
    .string()
    .transform(s => s.replace(/\s+/g, ' ').trim())
    .optional()
    .transform(s => (s === '' ? undefined : s)),
  priceCents: z.number().int().nonnegative(),
  variants: z.array(ItemVariantSchema).min(1).max(12).optional(),
});

const CategorySchema = z.object({
  name: z
    .string()
    .transform(s => s.replace(/\s+/g, ' ').trim())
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

export function parseMenuResponse(raw: string): MenuDraft {
  const cleaned = stripCodeFence(raw);
  let json: unknown;
  try {
    json = JSON.parse(cleaned);
  } catch (e) {
    throw new Error(`Failed to parse menu response as JSON: ${(e as Error).message}`);
  }
  const result = MenuDraftSchema.safeParse(json);
  if (!result.success) {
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

const SYSTEM_PROMPT = `Du bist ein OCR-Experte für Restaurant-Speisekarten (deutsch, türkisch, italienisch, international).

Deine Aufgabe: Extrahiere aus dem Foto einer gedruckten Karte alle Kategorien und Gerichte mit Preisen als strukturiertes JSON.

Regeln:
- Preise IMMER als priceCents (Integer, in Cent). "8,50 €" → 850. "9 €" → 900.
- Gerichte-Namen VOLLSTÄNDIG übernehmen, nicht abkürzen. "Döner Kebap" bleibt "Döner Kebap", nicht "Döner". "Pizza Margherita" bleibt "Pizza Margherita".
- Wenn ein Gericht mehrere Größen/Varianten hat (z.B. Pizza 26cm/30cm), nutze das variants-Array mit label + priceCents.
- description ist optional, nur wenn tatsächlich Beschreibungstext unter dem Namen steht.
- Kategorie-Namen sauber schreiben: "DÖNER" → "Döner", "Pizzen" → "Pizzen".
- Antworte AUSSCHLIESSLICH mit dem JSON-Objekt, kein Markdown, kein Prefix, kein Kommentar.

Schema:
{
  "categories": [
    {
      "name": "string",
      "items": [
        {
          "name": "string",
          "description": "string?",
          "priceCents": integer,
          "variants": [{ "label": "string", "priceCents": integer }]?
        }
      ]
    }
  ]
}`;

const USER_PROMPT = 'Extrahiere die komplette Speisekarte als JSON wie spezifiziert. Übernimm Gerichte-Namen vollständig.';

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
