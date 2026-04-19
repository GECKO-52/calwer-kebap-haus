import type { Express } from 'express';
import { requireAdmin } from '../admin/auth';
import {
  extractMenuFromImage,
  SUPPORTED_MIME,
  type ExtractMenuOptions,
  type ExtractMenuResult,
  type SupportedMime,
} from './extractor';

const MAX_RAW_BYTES = 10 * 1024 * 1024; // 10 MB

export type MenuExtractor = (opts: ExtractMenuOptions) => Promise<ExtractMenuResult>;

export interface MenuImportDeps {
  adminToken: string;
  /**
   * Function that runs the OCR. Production wires this to the Anthropic-backed
   * extractMenuFromImage. Accepting it as a parameter lets the route test
   * assert authentication and validation without making paid API calls.
   * Both code paths execute the same downstream logic.
   */
  extractor?: MenuExtractor;
}

function base64RawSize(b64: string): number {
  // Each 4 base64 chars encode 3 raw bytes; account for padding.
  const len = b64.length;
  const pad = b64.endsWith('==') ? 2 : b64.endsWith('=') ? 1 : 0;
  return Math.floor((len * 3) / 4) - pad;
}

export function registerMenuImportRoutes(app: Express, deps: MenuImportDeps): void {
  const gate = requireAdmin({ token: deps.adminToken });
  const extractor: MenuExtractor = deps.extractor ?? extractMenuFromImage;

  app.post('/api/admin/menu/import', gate, async (req, res) => {
    const body = req.body as { image?: unknown; mimeType?: unknown };

    if (typeof body.image !== 'string' || body.image.length === 0) {
      res.status(400).json({ error: 'image (base64 string) is required' });
      return;
    }
    if (typeof body.mimeType !== 'string') {
      res.status(400).json({ error: 'mimeType is required' });
      return;
    }
    if (!SUPPORTED_MIME.includes(body.mimeType as SupportedMime)) {
      res.status(400).json({
        error: `unsupported mimeType — use one of ${SUPPORTED_MIME.join(', ')}`,
      });
      return;
    }
    if (base64RawSize(body.image) > MAX_RAW_BYTES) {
      res.status(413).json({ error: `image exceeds ${MAX_RAW_BYTES} bytes raw` });
      return;
    }

    try {
      const { draft, usage } = await extractor({
        base64: body.image,
        mediaType: body.mimeType as SupportedMime,
      });
      res.json(usage ? { ...draft, _usage: usage } : draft);
    } catch (e) {
      req.log?.error?.({ err: e }, 'menu extraction failed');
      res.status(502).json({ error: (e as Error).message });
    }
  });
}
