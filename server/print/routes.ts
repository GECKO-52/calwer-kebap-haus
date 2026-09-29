import type { Express } from 'express';
import { requireRole, type StaffAuthOptions } from '../admin/staff';
import type { PrintQueue } from './queue';

/**
 * Abhol-API für Drucker im Laden (Druck-Agent, später CloudPRNT/Server Direct
 * Print) und Admin-Übersicht. Drucker-Token darf NUR Bons abholen/bestätigen.
 */
export function registerPrintRoutes(app: Express, queue: PrintQueue, auth: StaffAuthOptions, mode: () => string) {
  const printer = requireRole(['printer', 'admin'], auth);
  const admin = requireRole(['admin'], auth);
  let lastPollAt: string | null = null;

  app.get('/api/print/jobs', printer, (_req, res) => {
    lastPollAt = new Date().toISOString();
    res.set('Cache-Control', 'no-store');
    res.json(queue.pending().map(j => ({ id: j.id, orderNumber: j.orderNumber, createdAt: j.createdAt, payloadBase64: j.payloadBase64 })));
  });

  app.post('/api/print/jobs/:id/ack', printer, (req, res) => {
    const j = queue.markPrinted(req.params.id);
    j ? res.status(204).end() : res.status(404).json({ error: 'Job nicht gefunden' });
  });

  app.post('/api/print/jobs/:id/fail', printer, (req, res) => {
    const msg = typeof req.body?.error === 'string' ? req.body.error : 'Druckfehler';
    const j = queue.markFailed(req.params.id, msg);
    j ? res.status(204).end() : res.status(404).json({ error: 'Job nicht gefunden' });
  });

  app.get('/api/admin/print/status', admin, (_req, res) => {
    const all = queue.all();
    const printed = all.filter(j => j.printedAt).sort((a, b) => (b.printedAt ?? '').localeCompare(a.printedAt ?? ''));
    res.set('Cache-Control', 'no-store');
    res.json({
      mode: mode(),
      lastPollAt,
      lastPrintedAt: printed[0]?.printedAt ?? null,
      pending: queue.pending().map(({ payloadBase64: _p, ...rest }) => rest),
      recent: printed.slice(0, 20).map(({ payloadBase64: _p, ...rest }) => rest),
    });
  });

  app.post('/api/admin/print/jobs/:id/reprint', admin, (req, res) => {
    const j = queue.reprint(req.params.id);
    j ? res.status(201).json({ id: j.id }) : res.status(404).json({ error: 'Job nicht gefunden' });
  });
}
