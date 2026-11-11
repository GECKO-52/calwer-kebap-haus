import { describe, expect, it } from 'vitest'
import { computeOperationalAlerts, checkUnacknowledgedOrders } from './alerts'
import type { NotificationJob } from './queue'
import type { PrintJob } from '../print/queue'

function notifJob(overrides: Partial<NotificationJob>): NotificationJob {
  return {
    id: 'n1', idempotencyKey: 'k', orderNumber: 'ORD-1', payload: { title: 't', content: 'c' },
    status: 'failed_permanent', attempts: 8, lastError: 'x', lastAttemptAt: null,
    nextAttemptAt: new Date().toISOString(), sentAt: null, createdAt: new Date().toISOString(),
    ...overrides,
  }
}
function printJob(overrides: Partial<PrintJob>): PrintJob {
  return {
    id: 'p1', orderNumber: 'ORD-1', createdAt: new Date().toISOString(), status: 'pending',
    attempts: 0, lastError: null, lastAttemptAt: null, printedAt: null, payloadBase64: '',
    ...overrides,
  }
}

describe('computeOperationalAlerts (P0-6 Phase 7)', () => {
  // Test H: Printer fail + Email/Notification success → kein Alert
  it('H: Notification success → kein Alert, egal was der Printer macht', () => {
    const alerts = computeOperationalAlerts([], [printJob({ status: 'pending' })], 'direct')
    expect(alerts).toHaveLength(0)
  })

  // Test I: Notification fail + Printer success → degraded (Order bleibt operativ sichtbar über Printer)
  it('I: Notification fail, Printer hat gedruckt → degraded', () => {
    const alerts = computeOperationalAlerts(
      [notifJob({ status: 'failed_permanent' })],
      [printJob({ status: 'printed' })],
      'direct',
    )
    expect(alerts).toEqual([{ orderNumber: 'ORD-1', notification: 'failed', printer: 'ok', severity: 'degraded' }])
  })

  // Test J: alle Kanäle fail → critical
  it('J: Notification fail UND Printer fail → critical', () => {
    const alerts = computeOperationalAlerts(
      [notifJob({ status: 'failed_permanent' })],
      [printJob({ status: 'pending', attempts: 5 })],
      'direct',
    )
    expect(alerts[0].severity).toBe('critical')
    expect(alerts[0].printer).toBe('failed')
  })

  it('J: Notification fail UND Drucker gar nicht konfiguriert → critical', () => {
    const alerts = computeOperationalAlerts([notifJob({ status: 'failed_permanent' })], [], 'off')
    expect(alerts[0]).toMatchObject({ severity: 'critical', printer: 'not_configured' })
  })

  it('J: Notification fail, kein passender Print-Job für diese Order gefunden → critical', () => {
    const alerts = computeOperationalAlerts(
      [notifJob({ orderNumber: 'ORD-9', status: 'failed_permanent' })],
      [printJob({ orderNumber: 'ORD-1', status: 'printed' })],
      'direct',
    )
    expect(alerts[0]).toMatchObject({ orderNumber: 'ORD-9', severity: 'critical', printer: 'failed' })
  })

  it('pending/sent Notification-Jobs erzeugen keinen Alert', () => {
    const alerts = computeOperationalAlerts([notifJob({ status: 'pending' }), notifJob({ status: 'sent' })], [], 'off')
    expect(alerts).toHaveLength(0)
  })
})

describe('checkUnacknowledgedOrders (P0-6 Phase 9)', () => {
  it('pending-Order über dem Schwellwert → Warnung', () => {
    const now = Date.parse('2026-11-11T12:00:00Z')
    const orders = [{ id: 1, orderNumber: 'ORD-1', status: 'pending', createdAt: '2026-11-11T11:45:00Z' }]
    const result = checkUnacknowledgedOrders(orders, 10, now)
    expect(result).toEqual([{ id: 1, orderNumber: 'ORD-1', minutesSinceCreated: 15 }])
  })

  it('pending-Order unter dem Schwellwert → keine Warnung', () => {
    const now = Date.parse('2026-11-11T12:00:00Z')
    const orders = [{ id: 1, orderNumber: 'ORD-1', status: 'pending', createdAt: '2026-11-11T11:55:00Z' }]
    expect(checkUnacknowledgedOrders(orders, 10, now)).toHaveLength(0)
  })

  it('bereits angenommene Order (status != pending) → nie eine Warnung', () => {
    const now = Date.parse('2026-11-11T12:00:00Z')
    const orders = [{ id: 1, orderNumber: 'ORD-1', status: 'preparing', createdAt: '2026-11-11T10:00:00Z' }]
    expect(checkUnacknowledgedOrders(orders, 10, now)).toHaveLength(0)
  })
})
