import { describe, it, expect } from 'vitest'
import {
  createOrder, getOrderById, updateOrderStatus,
  type CreateOrderInput,
} from './orders-local'

/**
 * P0 — Driver Handoff & Navigation Contract (2026-11-15)
 *
 * Gefundene Lücke: der QR-Scan setzte bisher automatisch status='delivering'
 * (ScanRedirect.tsx rief direkt nach dem Scan POST /api/orders/scan/:token/delivering
 * auf) — ein Test-/Kamera-Scan konnte so versehentlich den Status ändern. Jetzt setzt
 * ausschließlich der explizite "Fahrt starten"-Button in FahrerLieferung.tsx den
 * Status, über das bestehende PATCH /api/orders/:id/status mit requireSequence:true.
 *
 * requireSequence ist bewusst OPT-IN: ohne das Flag bleibt updateOrderStatus() exakt
 * so permissiv wie vorher (Admin-Dropdown, bestehende Tests in orderTrustBoundary.
 * test.ts und loyaltyTrustBoundary.test.ts springen teils absichtlich direkt von
 * 'pending' zu 'delivered', um nur den Payment-/Loyalty-Seiteneffekt zu prüfen) —
 * das bleibt zu 100% unverändert erlaubt, siehe letzter describe-Block unten.
 */

const baseDelivery: CreateOrderInput = {
  customerName: 'Erika Musterfrau',
  customerPhone: '+49 7051 123456',
  orderType: 'delivery',
  deliveryStreet: 'Teststraße',
  deliveryHouseNumber: '1',
  deliveryPostalCode: '75365',
  deliveryCity: 'Calw',
  paymentMethod: 'cash',
  totalAmount: 900,
  items: [{ productId: 1, productName: 'Döner', quantity: 1, priceAtOrder: 900 }],
}

describe('updateOrderStatus — requireSequence: zulässiger Vorher-Status für delivering/delivered', () => {
  it('"delivering" ist von "ready" aus erlaubt', () => {
    const { orderId } = createOrder(baseDelivery, { test: true })
    updateOrderStatus(orderId, 'ready')
    const result = updateOrderStatus(orderId, 'delivering', { requireSequence: true })
    expect(result).toEqual({ ok: true })
    expect(getOrderById(orderId)?.status).toBe('delivering')
  })

  it('"delivering" ist von "delivered" aus NICHT erlaubt (kein Rücksprung)', () => {
    const { orderId } = createOrder(baseDelivery, { test: true })
    updateOrderStatus(orderId, 'ready')
    updateOrderStatus(orderId, 'delivering', { requireSequence: true })
    updateOrderStatus(orderId, 'delivered', { requireSequence: true })
    const result = updateOrderStatus(orderId, 'delivering', { requireSequence: true })
    expect(result).toEqual({ ok: false, reason: 'invalid_transition' })
    expect(getOrderById(orderId)?.status).toBe('delivered')
  })

  it('"delivered" ist nur von "delivering" aus erlaubt, nicht direkt von "pending"', () => {
    const { orderId } = createOrder(baseDelivery, { test: true })
    const result = updateOrderStatus(orderId, 'delivered', { requireSequence: true })
    expect(result).toEqual({ ok: false, reason: 'invalid_transition' })
    expect(getOrderById(orderId)?.status).toBe('pending')
  })

  it('"delivered" ist nach "delivering" erlaubt', () => {
    const { orderId } = createOrder(baseDelivery, { test: true })
    updateOrderStatus(orderId, 'ready')
    updateOrderStatus(orderId, 'delivering', { requireSequence: true })
    const result = updateOrderStatus(orderId, 'delivered', { requireSequence: true })
    expect(result).toEqual({ ok: true })
    expect(getOrderById(orderId)?.status).toBe('delivered')
  })

  it('Doppel-Tap "Fahrt starten" (zweimal delivering) ist idempotent, kein Fehler', () => {
    const { orderId } = createOrder(baseDelivery, { test: true })
    updateOrderStatus(orderId, 'ready')
    updateOrderStatus(orderId, 'delivering', { requireSequence: true })
    const result = updateOrderStatus(orderId, 'delivering', { requireSequence: true })
    expect(result).toEqual({ ok: true })
    expect(getOrderById(orderId)?.status).toBe('delivering')
  })

  it('Doppel-Tap "Zugestellt" (zweimal delivered) ist idempotent, kein Fehler', () => {
    const { orderId } = createOrder(baseDelivery, { test: true })
    updateOrderStatus(orderId, 'ready')
    updateOrderStatus(orderId, 'delivering', { requireSequence: true })
    updateOrderStatus(orderId, 'delivered', { requireSequence: true })
    const result = updateOrderStatus(orderId, 'delivered', { requireSequence: true })
    expect(result).toEqual({ ok: true })
    expect(getOrderById(orderId)?.status).toBe('delivered')
  })
})

describe('updateOrderStatus — requireSequence ist opt-in, Default bleibt permissiv (keine Regression)', () => {
  it('ohne requireSequence springt "pending" → "delivered" weiterhin direkt durch (Admin-Dropdown/Test-Fixtures)', () => {
    const { orderId } = createOrder(baseDelivery, { test: true })
    const result = updateOrderStatus(orderId, 'delivered')
    expect(result).toEqual({ ok: true })
    expect(getOrderById(orderId)?.status).toBe('delivered')
  })

  it('requireSequence:false verhält sich identisch zu "weggelassen"', () => {
    const { orderId } = createOrder(baseDelivery, { test: true })
    const result = updateOrderStatus(orderId, 'delivered', { requireSequence: false })
    expect(result).toEqual({ ok: true })
  })
})
