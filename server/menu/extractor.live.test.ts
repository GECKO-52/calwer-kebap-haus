import 'dotenv/config';
import { describe, test, expect } from 'vitest';
import { extractMenuFromImage } from './extractor';
import { createOllamaProvider } from './providers';
import { generateMenuImage } from './__fixtures__/generateMenuImage';

const OLLAMA_URL = process.env.OLLAMA_BASE_URL ?? 'http://localhost:11434';

async function isOllamaReachable(): Promise<boolean> {
  try {
    const res = await fetch(`${OLLAMA_URL}/api/tags`, {
      signal: AbortSignal.timeout(1000),
    });
    return res.ok;
  } catch {
    return false;
  }
}

const ollamaUp = await isOllamaReachable();

describe.skipIf(!ollamaUp)('extractMenuFromImage (live Ollama Vision)', () => {
  test(
    'extrahiert mindestens 1 Kategorie und 3 Items mit korrekten Preisen aus synthetischem Menü-PNG',
    { timeout: 120_000, retry: 1 },
    async () => {
      const fixture = await generateMenuImage();
      const provider = createOllamaProvider();

      const { draft, usage, model } = await extractMenuFromImage({
        base64: fixture.base64,
        mediaType: fixture.mediaType,
        provider,
      });

      expect(draft.categories.length).toBeGreaterThanOrEqual(1);

      const allItems = draft.categories.flatMap(c => c.items);
      expect(allItems.length).toBeGreaterThanOrEqual(3);

      for (const expected of fixture.expectedItems) {
        // Fuzzy match: Vision-LLMs can truncate ("Döner Kebap" → "Döner") or
        // preserve full names depending on prompt strictness. We only assert
        // the first word of the expected name appears — enough to prove OCR
        // saw the right row.
        const firstWord = expected.name.split(' ')[0].toLowerCase();
        const found = allItems.find(item =>
          item.name.toLowerCase().includes(firstWord)
        );
        expect(found, `Item mit '${firstWord}' nicht gefunden in: ${allItems.map(i => i.name).join(', ')}`).toBeDefined();
        expect(
          Math.abs(found!.priceCents - expected.priceCents),
          `Preis für '${firstWord}': erwartet ${expected.priceCents}, bekommen ${found!.priceCents}`
        ).toBeLessThanOrEqual(50);
      }

      for (const item of allItems) {
        expect(
          Number.isInteger(item.priceCents),
          `${item.name}: priceCents muss Integer sein, war ${item.priceCents}`
        ).toBe(true);
        expect(item.priceCents).toBeGreaterThan(0);
      }

      // eslint-disable-next-line no-console
      console.log(
        `[live] model=${model} items=${allItems.length}` +
          (usage ? ` tokens=${usage.inputTokens}in/${usage.outputTokens}out` : '')
      );
    }
  );
});

if (!ollamaUp) {
  // eslint-disable-next-line no-console
  console.warn(`[menu live] SKIPPED: Ollama not reachable at ${OLLAMA_URL}`);
}
