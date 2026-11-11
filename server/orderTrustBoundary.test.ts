import { describe, it, expect } from 'vitest'
import {
  createOrder, updateOrderStatus, getOrderById,
  getScanStatusByToken, transitionToDeliveringByToken,
  type CreateOrderInput,
} from './orders-local'

const base: CreateOrderInput = {
  customerName: 'Max Mustermann',
  customerPhone: '+49 1234 567890',
  deliveryStreet: 'Teststraße',
  deliveryHouseNumber: '42',
  deliveryPostalCode: '75365',
  deliveryCity: 'Calw',
  paymentMethod: 'cash',
  totalAmount: 2000,
  items: [
    { productId: 1, productName: 'Döner', quantity: 1, priceAtOrder: 2000 },
  ],
}

// P0-2: Business-Invariante "Client ist nie autoritativ für Zahlungsstatus" —
// paymentStatus wird ausschließlich hier serverseitig entschieden, nie vom
// Aufrufer übergeben (updateOrderStatus(id, status) nimmt keinen paymentStatus-Parameter).
describe('updateOrderStatus — Zahlungsstatus serverseitig, nicht client-gesetzt (P0-2)', () => {
  it('setzt paymentStatus=paid bei Barzahlung + status=delivered', () => {
    const { orderId } = createOrder({ ...base, paymentMethod: 'cash' }, { test: true })
    updateOrderStatus(orderId, 'delivered')
    const order = getOrderById(orderId)
    expect(order?.status).toBe('delivered')
    expect(order?.paymentStatus).toBe('paid')
  })

  it('lässt paymentStatus bei Online-Zahlung unverändert (bleibt "pending", bis ein Webhook es setzt)', () => {
    const { orderId } = createOrder({ ...base, paymentMethod: 'paypal' }, { test: true })
    updateOrderStatus(orderId, 'delivered')
    const order = getOrderById(orderId)
    expect(order?.paymentStatus).toBe('pending')
  })

  it('ändert paymentStatus bei anderen Statusübergängen nicht', () => {
    const { orderId } = createOrder({ ...base, paymentMethod: 'cash' }, { test: true })
    updateOrderStatus(orderId, 'preparing')
    const order = getOrderById(orderId)
    expect(order?.paymentStatus).toBe('pending')
  })
})

// P0-1/P0-2b: Scan-Flow darf weder PII liefern noch per erratbarer Order-ID
// angesprochen werden können — ausschließlich über den unerratbaren scanToken.
describe('getScanStatusByToken — minimal disclosure + token-only lookup (P0-1/P0-2b)', () => {
  it('liefert ausschließlich id und status, keine PII', () => {
    const { orderId } = createOrder(base, { test: true })
    const order = getOrderById(orderId)!
    const result = getScanStatusByToken(order.scanToken)
    expect(result).toEqual({ id: orderId, status: 'pending' })
    expect(Object.keys(result!).sort()).toEqual(['id', 'status'])
  })

  it('gibt null für unbekannten Token zurück (kein Enumeration-Leak)', () => {
    expect(getScanStatusByToken('deadbeefdeadbeefdeadbeefdeadbeef')).toBeNull()
  })

  it('lehnt die numerische Order-ID als Token ab — ID ist kein Berechtigungsnachweis', () => {
    const { orderId } = createOrder(base, { test: true })
    expect(getScanStatusByToken(String(orderId))).toBeNull()
  })
})

describe('transitionToDeliveringByToken — gleiche Guard-Logik wie vorher, jetzt token-gebunden (P0-1/P0-2b)', () => {
  it('wechselt von "preparing" zu "delivering"', () => {
    const { orderId } = createOrder(base, { test: true })
    const token = getOrderById(orderId)!.scanToken
    updateOrderStatus(orderId, 'preparing')
    const result = transitionToDeliveringByToken(token)
    expect(result).toEqual({ id: orderId, status: 'delivering' })
    expect(getOrderById(orderId)?.status).toBe('delivering')
  })

  it('wechselt NICHT von "delivered" zu "delivering" (kein Rücksprung)', () => {
    const { orderId } = createOrder(base, { test: true })
    const token = getOrderById(orderId)!.scanToken
    updateOrderStatus(orderId, 'delivered')
    const result = transitionToDeliveringByToken(token)
    expect(result).toEqual({ id: orderId, status: 'delivered' })
    expect(getOrderById(orderId)?.status).toBe('delivered')
  })

  it('gibt null für unbekannten Token zurück', () => {
    expect(transitionToDeliveringByToken('deadbeefdeadbeefdeadbeefdeadbeef')).toBeNull()
  })

  it('ein geratener/benachbarter Token (z.B. durch ID-Enumeration abgeleitet) darf keine fremde Bestellung mutieren', () => {
    const { orderId: idA } = createOrder(base, { test: true })
    const { orderId: idB } = createOrder(base, { test: true })
    const tokenA = getOrderById(idA)!.scanToken
    const tokenB = getOrderById(idB)!.scanToken
    expect(tokenA).not.toBe(tokenB)
    // Ein Angreifer, der nur die ID von B kennt, kann aus tokenA keinen validen Token für B ableiten.
    expect(transitionToDeliveringByToken(tokenA)).not.toEqual(
      expect.objectContaining({ id: idB }),
    )
  })
})
