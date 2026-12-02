import { describe, it, expect } from 'vitest'
import {
  createOrder, getOrderById, getOrderItems,
  getOrderByTrackingToken, toPublicTrackingResponse,
  type CreateOrderInput,
} from './orders-local'

// P0-1: Öffentliches Tracking (vorher: GET /api/orders/track/:ref akzeptierte die
// sequenzielle orderNumber ORD-<id> ohne jede Authentifizierung und gab das volle
// Order-Objekt zurück — customerName/Phone/Email, Lieferadresse, Notizen, Zahlungsstatus,
// für jeden der ORD-1, ORD-2, ... durchzählt). Der Besitznachweis ist jetzt ausschließlich
// der kryptographisch zufällige trackingToken, und die Antwort ist eine feste Allow-List.

const base: CreateOrderInput = {
  customerName: 'Max Mustermann',
  customerEmail: 'max@example.com',
  customerPhone: '+49 1234 567890',
  deliveryStreet: 'Teststraße',
  deliveryHouseNumber: '42',
  deliveryPostalCode: '75365',
  deliveryCity: 'Calw',
  deliveryNotes: 'Bitte klingeln',
  paymentMethod: 'cash',
  totalAmount: 2000,
  items: [
    { productId: 1, productName: 'Döner', quantity: 1, priceAtOrder: 2000 },
  ],
}

const FORBIDDEN_KEYS = [
  'customerName', 'customerEmail', 'customerPhone',
  'deliveryStreet', 'deliveryHouseNumber', 'deliveryFloor', 'deliveryPostalCode', 'deliveryCity',
  'deliveryNotes', 'id', 'source', 'updatedAt', 'trackingToken', 'scanToken', 'subtotal', 'deliveryFee', 'discount',
]

describe('toPublicTrackingResponse — Data Minimization, feste Allow-List (P0-1)', () => {
  it('enthält keines der verbotenen Felder, auch wenn sie am Order-Objekt vorhanden sind', () => {
    const { orderId } = createOrder(base, { test: true })
    const order = getOrderById(orderId)!
    const items = getOrderItems([orderId])
    const response = toPublicTrackingResponse(order, items) as Record<string, unknown>

    for (const forbidden of FORBIDDEN_KEYS) {
      expect(response).not.toHaveProperty(forbidden)
    }
    // P0 Order Type + Pickup Workflow (2026-11-15): orderType + expectedReadyAt kamen
    // zur Allow-List dazu — beide sind keine PII (kein Name/Telefon/Adresse), der Kunde
    // braucht sie aber für die richtige Tracking-Journey (Pickup vs. Delivery) und eine
    // reale ETA (Mission Punkt 8).
    expect(Object.keys(response).sort()).toEqual(
      ['createdAt', 'expectedReadyAt', 'items', 'orderNumber', 'orderType', 'paymentMethod', 'paymentStatus', 'status', 'total'].sort(),
    )
  })

  it('Item-Zeilen enthalten keine internen Felder (orderId/createdAt der Position)', () => {
    const { orderId } = createOrder(base, { test: true })
    const order = getOrderById(orderId)!
    const items = getOrderItems([orderId])
    const response = toPublicTrackingResponse(order, items)
    expect(Object.keys(response.items[0]).sort()).toEqual(
      ['extras', 'id', 'productName', 'quantity', 'unitPrice', 'variant'].sort(),
    )
  })
})

describe('getOrderByTrackingToken — Besitznachweis ist NUR der Token (P0-1)', () => {
  it('findet die Bestellung über ihren eigenen trackingToken', () => {
    const { orderId, trackingToken } = createOrder(base, { test: true })
    const found = getOrderByTrackingToken(trackingToken)
    expect(found?.id).toBe(orderId)
  })

  it('lehnt die sequenzielle orderNumber (ORD-X) als Token ab', () => {
    const { orderNumber } = createOrder(base, { test: true })
    expect(getOrderByTrackingToken(orderNumber)).toBeNull()
  })

  it('lehnt die rohe numerische ID als Token ab', () => {
    const { orderId } = createOrder(base, { test: true })
    expect(getOrderByTrackingToken(String(orderId))).toBeNull()
  })

  it('Enumeration benachbarter IDs (N-2..N+2) liefert keinen Treffer', () => {
    const { orderId } = createOrder(base, { test: true })
    for (let d = -2; d <= 2; d++) {
      expect(getOrderByTrackingToken(String(orderId + d))).toBeNull()
    }
  })

  it('leerer/undefined Token liefert null statt eines Crashs oder Full-Table-Treffers', () => {
    expect(getOrderByTrackingToken('')).toBeNull()
  })

  it('zwei Bestellungen erhalten unterschiedliche, nicht ableitbare Tokens', () => {
    const a = createOrder(base, { test: true })
    const b = createOrder(base, { test: true })
    expect(a.trackingToken).not.toBe(b.trackingToken)
    expect(a.trackingToken).toMatch(/^[a-f0-9]{32}$/)
    expect(b.trackingToken).toMatch(/^[a-f0-9]{32}$/)
  })
})
