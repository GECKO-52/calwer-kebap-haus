import type { NotificationJob } from './queue';
import type { PrintJob } from '../print/queue';

export type ChannelState = 'ok' | 'pending' | 'failed' | 'not_configured';
export type OperationalSeverity = 'ok' | 'degraded' | 'critical';

export interface OrderOperationalAlert {
  orderNumber: string;
  notification: ChannelState;
  printer: ChannelState;
  severity: OperationalSeverity;
}

/**
 * Multi-Channel-Failure-Modell (P0-6 Phase 7). PRIMARY = Küchendrucker (Küche
 * arbeitet vom Bon), SECONDARY = Betreiber-Push-Notification (schnelle Alarmierung).
 * Fällt EIN Kanal aus, ist die Bestellung weiterhin operativ sichtbar (via
 * Admin-Dashboard + verbleibendem Kanal) → 'degraded'. Fallen BEIDE aus
 * (oder ist der verbleibende Kanal gar nicht konfiguriert), ist die Bestellung
 * de facto unsichtbar für den Betrieb → 'critical'.
 */
export function computeOperationalAlerts(
  notificationJobs: NotificationJob[],
  printJobs: PrintJob[],
  printModeValue: 'direct' | 'agent' | 'off',
): OrderOperationalAlert[] {
  const alerts: OrderOperationalAlert[] = [];
  const failedNotifications = notificationJobs.filter(j => j.status === 'failed_permanent');

  for (const n of failedNotifications) {
    const matchingPrint = printJobs
      .filter(p => p.orderNumber === n.orderNumber)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0];

    let printerState: ChannelState;
    if (printModeValue === 'off') printerState = 'not_configured';
    else if (!matchingPrint) printerState = 'failed';
    else if (matchingPrint.status === 'printed') printerState = 'ok';
    else printerState = 'failed';

    const severity: OperationalSeverity =
      printerState === 'ok' ? 'degraded' : 'critical';

    alerts.push({ orderNumber: n.orderNumber, notification: 'failed', printer: printerState, severity });
  }

  return alerts;
}

export interface UnacknowledgedOrder {
  id: number;
  orderNumber: string;
  minutesSinceCreated: number;
}

/**
 * P0-6 Phase 9: noch keine SMS-/Pager-Eskalation — nur ein operatives Warnsignal,
 * wenn eine Bestellung nach X Minuten noch im Ausgangsstatus 'pending' hängt,
 * also von niemandem im Laden aktiv angenommen wurde.
 */
export function checkUnacknowledgedOrders(
  orders: { id: number; orderNumber: string; status: string; createdAt: string }[],
  thresholdMinutes = 10,
  now: number = Date.now(),
): UnacknowledgedOrder[] {
  return orders
    .filter(o => o.status === 'pending')
    .map(o => ({
      id: o.id,
      orderNumber: o.orderNumber,
      minutesSinceCreated: Math.floor((now - Date.parse(o.createdAt)) / 60_000),
    }))
    .filter(o => o.minutesSinceCreated >= thresholdMinutes);
}
