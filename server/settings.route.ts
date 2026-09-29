import type { Express } from 'express';
import { ZodError } from 'zod';
import { toPublicConfig } from '../shared/settings';
import type { SettingsStore } from './settings-store';
import { requireRole, type StaffAuthOptions } from './admin/staff';

/**
 * GET  /api/config/public   – öffentlich, für Checkout/Warenkorb (no-cache)
 * GET  /api/admin/settings  – Admin: aktuelle Einstellungen + Version
 * PUT  /api/admin/settings  – Admin: ersetzen; optimistische Sperre über If-Match
 */
export function registerSettingsRoutes(app: Express, store: SettingsStore, auth: StaffAuthOptions) {
  const adminOnly = requireRole(['admin'], auth);

  app.get('/api/config/public', (_req, res) => {
    const { settings, version } = store.get();
    // Immer frisch validieren: geänderte Preise/Öffnungszeiten sofort sichtbar.
    res.set('Cache-Control', 'no-cache');
    res.json(toPublicConfig(settings, version));
  });

  app.get('/api/admin/settings', adminOnly, (_req, res) => {
    res.set('Cache-Control', 'no-store');
    res.json(store.get());
  });

  app.put('/api/admin/settings', adminOnly, (req, res) => {
    const ifMatch = req.header('If-Match');
    const current = store.get();
    if (ifMatch && ifMatch !== current.version) {
      res.status(409).json({ error: 'Einstellungen wurden inzwischen geändert – bitte neu laden.', current });
      return;
    }
    try {
      const saved = store.update(req.body, 'admin');
      res.json(saved);
    } catch (err) {
      if (err instanceof ZodError) {
        res.status(400).json({
          error: 'Ungültige Eingaben',
          issues: err.issues.map(i => ({ path: i.path.join('.'), message: i.message })),
        });
        return;
      }
      res.status(500).json({ error: 'Speichern fehlgeschlagen' });
    }
  });
}
