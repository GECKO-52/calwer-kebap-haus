import type { Express } from 'express';
import { requireRole, type StaffAuthOptions } from '../admin/staff';
import type { NotificationQueue } from './queue';
import type { PrintQueue } from '../print/queue';
import { computeOperationalAlerts, checkUnacknowledgedOrders } from './alerts';
import type { getAllOrders as GetAllOrders } from '../orders-local';

/**
 * Admin-Sichtbarkeit für Notification-Zustand und Cross-Channel-Alarme (P0-6
 * Phase 10: ORDER ACCEPTED ≠ ORDER NOTIFIED muss rekonstruierbar sein).
 */
export function registerNotificationRoutes(
  app: Express,
  deps: {
    notificationQueue: NotificationQueue;
    printQueue: PrintQueue;
    printMode: () => 'direct' | 'agent' | 'off';
    getAllOrders: typeof GetAllOrders;
  },
  auth: StaffAuthOptions,
) {
  const admin = requireRole(['admin'], auth);

  app.get('/api/admin/notifications/status', admin, (_req, res) => {
    const all = deps.notificationQueue.all();
    const sent = all.filter(j => j.sentAt).sort((a, b) => (b.sentAt ?? '').localeCompare(a.sentAt ?? ''));
    const failed = all.filter(j => j.status === 'failed_permanent');
    res.set('Cache-Control', 'no-store');
    res.json({
      configured: true, // Fehlende Konfiguration führt zu failed_permanent-Jobs, nicht zu stillschweigendem "aus" (Phase 11)
      pending: deps.notificationQueue.pending().map(({ payload: _p, ...rest }) => rest),
      failed: failed.map(({ payload: _p, ...rest }) => rest),
      recentSent: sent.slice(0, 20).map(({ payload: _p, ...rest }) => rest),
    });
  });

  app.post('/api/admin/notifications/:id/retry', admin, (req, res) => {
    const j = deps.notificationQueue.retry(req.params.id);
    j ? res.status(204).end() : res.status(404).json({ error: 'Job nicht gefunden' });
  });

  app.get('/api/admin/operational-alerts', admin, (_req, res) => {
    const notificationJobs = deps.notificationQueue.all();
    const printJobs = deps.printQueue.all();
    const channelAlerts = computeOperationalAlerts(notificationJobs, printJobs, deps.printMode());

    const orders = deps.getAllOrders().filter(o => !o.orderNumber.startsWith('TEST-'));
    const unacknowledged = checkUnacknowledgedOrders(orders);

    res.set('Cache-Control', 'no-store');
    res.json({ channelAlerts, unacknowledged });
  });
}
