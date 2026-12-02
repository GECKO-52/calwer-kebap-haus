import { describe, it, expect } from 'vitest'
import {
  createOrder, getOrderById, getOrderItems, toPublicTrackingResponse,
  updateOrderStatus, transitionToDeliveringByToken,
  type CreateOrderInput,
} from './orders-local'

/**
 * P0 Order Type + Pickup Workflow (2026-11-15)
 *
 * Root Cause: Ein Kunde wählte ABHOLUNG, der Admin zeigte dieselbe Bestellung als
 * LIEFERUNG. orderType erreichte den Server korrekt validiert (OrderInputSchema), ging
 * aber in server/orders-local.ts createOrder() verloren — das gespeicherte Order-Objekt
 * hatte nie ein orderType-Feld, also sah auch Admin/Tracking nichts davon und zeigte
 * implizit den (einzigen vorhandenen) Lieferungs-Flow an.
 *
 * Diese Tests verfolgen orderType exakt dort, wo die Mission es verlangt: persisted
 * Order → Admin-API (GET /api/orders liefert volle LocalOrder-Objekte, s. index.ts) →
 * Tracking-DTO (toPublicTrackingResponse). Der Client→Server-Teil der Kette ist bereits
 * in shared/order-validation.test.ts abgedeckt (orderType jetzt ohne stillen Default).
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

const basePickup: CreateOrderInput = {
  ...baseDelivery,
  orderType: 'pickup',
  deliveryStreet: '',
  deliveryHouseNumber: '',
  deliveryFee: 0,
}

describe('P0 Order Type Integrity — Pickup-Kette', () => {
  it('Payload orderType=pickup → persisted orderType=pickup (nicht delivery)', () => {
    const { orderId } = createOrder(basePickup, { test: true })
    const order = getOrderById(orderId)!
    expect(order.orderType).toBe('pickup')
  })

  it('Admin-API-Objekt (volles LocalOrder) zeigt orderType=pickup', () => {
    const { orderId } = createOrder(basePickup, { test: true })
    const order = getOrderById(orderId)!
    // GET /api/orders liefert getAllOrders() 1:1 — das volle LocalOrder-Objekt.
    expect(order).toMatchObject({ orderType: 'pickup' })
  })

  it('Tracking-DTO zeigt orderType=pickup, kein Fahrerstatus möglich', () => {
    const { orderId } = createOrder(basePickup, { test: true })
    const order = getOrderById(orderId)!
    const items = getOrderItems([orderId])
    const dto = toPublicTrackingResponse(order, items)
    expect(dto.orderType).toBe('pickup')
  })

  it('Pickup-Journey: pending → confirmed → preparing → ready → picked_up, alles erlaubt', () => {
    const { orderId } = createOrder(basePickup, { test: true })
    for (const status of ['confirmed', 'preparing', 'ready', 'picked_up'] as const) {
      const result = updateOrderStatus(orderId, status)
      expect(result).toEqual({ ok: true })
    }
    expect(getOrderById(orderId)?.status).toBe('picked_up')
  })

  it('ABGEHOLT ist eine explizite Aktion — kein automatischer Übergang aus "ready"', () => {
    const { orderId } = createOrder(basePickup, { test: true })
    updateOrderStatus(orderId, 'ready')
    // Ohne expliziten zweiten Aufruf bleibt die Order "ready", niemals von selbst "picked_up".
    expect(getOrderById(orderId)?.status).toBe('ready')
    const result = updateOrderStatus(orderId, 'picked_up')
    expect(result).toEqual({ ok: true })
    expect(getOrderById(orderId)?.status).toBe('picked_up')
  })

  it('ABGEHOLT setzt NICHT automatisch paymentStatus=paid (Payment ≠ Fulfillment, Mission Punkt 10)', () => {
    const { orderId } = createOrder({ ...basePickup, paymentMethod: 'cash' }, { test: true })
    updateOrderStatus(orderId, 'ready')
    updateOrderStatus(orderId, 'picked_up')
    const order = getOrderById(orderId)!
    expect(order.status).toBe('picked_up')
    expect(order.paymentStatus).toBe('pending')
  })

  it('kein Fahrerstatus für Pickup: "delivering" wird abgelehnt', () => {
    const { orderId } = createOrder(basePickup, { test: true })
    updateOrderStatus(orderId, 'ready')
    const result = updateOrderStatus(orderId, 'delivering')
    expect(result).toEqual({ ok: false, reason: 'invalid_status' })
    expect(getOrderById(orderId)?.status).toBe('ready') // unverändert, kein stiller Erfolg
  })

  it('kein Fahrerstatus für Pickup: "delivered" wird abgelehnt', () => {
    const { orderId } = createOrder(basePickup, { test: true })
    const result = updateOrderStatus(orderId, 'delivered')
    expect(result).toEqual({ ok: false, reason: 'invalid_status' })
  })

  it('QR-Scan/Fahrer-Flow ist für Pickup ein No-Op, nie ein Rutsch in "delivering"', () => {
    const { orderId } = createOrder(basePickup, { test: true })
    const token = getOrderById(orderId)!.scanToken
    updateOrderStatus(orderId, 'preparing')
    const result = transitionToDeliveringByToken(token)
    // Status bleibt unverändert — kein Fahrer-Konzept für Pickup.
    expect(result).toEqual({ id: orderId, status: 'preparing' })
    expect(getOrderById(orderId)?.status).toBe('preparing')
  })
})

describe('P0 Order Type Integrity — Delivery-Kette (Regression)', () => {
  it('Payload orderType=delivery → persisted orderType=delivery', () => {
    const { orderId } = createOrder(baseDelivery, { test: true })
    expect(getOrderById(orderId)?.orderType).toBe('delivery')
  })

  it('Tracking-DTO zeigt orderType=delivery', () => {
    const { orderId } = createOrder(baseDelivery, { test: true })
    const order = getOrderById(orderId)!
    const dto = toPublicTrackingResponse(order, getOrderItems([orderId]))
    expect(dto.orderType).toBe('delivery')
  })

  it('Delivery-Journey: pending → confirmed → preparing → ready → delivering → delivered, alles erlaubt', () => {
    const { orderId } = createOrder(baseDelivery, { test: true })
    for (const status of ['confirmed', 'preparing', 'ready', 'delivering', 'delivered'] as const) {
      expect(updateOrderStatus(orderId, status)).toEqual({ ok: true })
    }
    expect(getOrderById(orderId)?.status).toBe('delivered')
  })

  it('"picked_up" wird für Delivery-Orders abgelehnt', () => {
    const { orderId } = createOrder(baseDelivery, { test: true })
    const result = updateOrderStatus(orderId, 'picked_up')
    expect(result).toEqual({ ok: false, reason: 'invalid_status' })
  })

  it('Fahrer-Scan funktioniert für Delivery weiterhin unverändert', () => {
    const { orderId } = createOrder(baseDelivery, { test: true })
    const token = getOrderById(orderId)!.scanToken
    updateOrderStatus(orderId, 'preparing')
    const result = transitionToDeliveringByToken(token)
    expect(result).toEqual({ id: orderId, status: 'delivering' })
  })

  it('bestehende Zahlungsregel bleibt unverändert: Barzahlung + delivered → paid', () => {
    const { orderId } = createOrder({ ...baseDelivery, paymentMethod: 'cash' }, { test: true })
    updateOrderStatus(orderId, 'delivered')
    expect(getOrderById(orderId)?.paymentStatus).toBe('paid')
  })
})

describe('P0 Order Type Integrity — unabhängige Bestellungen beeinflussen sich nicht', () => {
  it('eine Pickup- und eine Delivery-Order nacheinander erzeugt bleiben beide korrekt (kein Cross-Talk/Caching)', () => {
    const { orderId: pickupId } = createOrder(basePickup, { test: true })
    const { orderId: deliveryId } = createOrder(baseDelivery, { test: true })
    const { orderId: pickupId2 } = createOrder(basePickup, { test: true })

    expect(getOrderById(pickupId)?.orderType).toBe('pickup')
    expect(getOrderById(deliveryId)?.orderType).toBe('delivery')
    expect(getOrderById(pickupId2)?.orderType).toBe('pickup')
  })
})

describe('P0 Order Type Integrity — invalide/fehlende Werte nie still zu delivery', () => {
  it('updateOrderStatus lehnt einen Status ab, der für KEINEN orderType existiert', () => {
    const { orderId } = createOrder(basePickup, { test: true })
    const result = updateOrderStatus(orderId, 'unterwegs-zu-fuss')
    expect(result).toEqual({ ok: false, reason: 'invalid_status' })
  })

  it('updateOrderStatus auf eine nicht existierende Order liefert not_found, keinen stillen Erfolg', () => {
    const result = updateOrderStatus(999_999_999, 'confirmed')
    expect(result).toEqual({ ok: false, reason: 'not_found' })
  })
})
