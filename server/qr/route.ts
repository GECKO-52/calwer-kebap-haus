import type { Express, RequestHandler } from 'express';
import type { QrStore } from './resolve';
import { resolveQrSlug } from './resolve';

const SLUG_PATTERN = /^[A-Za-z0-9]{4,16}$/;

export function createQrHandler(store: QrStore): RequestHandler {
  return async (req, res) => {
    const slug = req.params.slug ?? '';

    if (!SLUG_PATTERN.test(slug)) {
      res.status(404).type('text/plain').send('QR code not found');
      return;
    }

    try {
      const result = await resolveQrSlug(slug, store, new Date());
      if (!result.found) {
        res.status(404).type('text/plain').send('QR code not found');
        return;
      }
      res.redirect(302, result.targetPath);
    } catch (err) {
      req.log?.error?.({ err, slug }, 'qr resolve failed');
      res.status(500).type('text/plain').send('Internal error');
    }
  };
}

export function registerQrRoutes(app: Express, store: QrStore): void {
  app.get('/q/:slug', createQrHandler(store));
}
