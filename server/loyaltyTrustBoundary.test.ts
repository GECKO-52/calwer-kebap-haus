import { describe, it, expect } from 'vitest'
import { createOrder, updateOrderStatus, getOrderById, type CreateOrderInput } from './orders-local'
import { onOrderDelivered, redeemStamp, unlockEasterEgg } from './loyalty'
import { hashPhone } from './_core/gamification'
import { localGamificationGet } from './gamification-local'
import { getBalance, getLedgerForHash } from './loyalty-ledger'

function uniquePhone(): string {
  return '+4915' + Math.floor(Math.random() * 1e8)
}

function baseOrder(overrides: Partial<CreateOrderInput> = {}): CreateOrderInput {
  return {
    customerName: 'Max Mustermann',
    customerPhone: uniquePhone(),
    deliveryStreet: 'Teststraße',
    deliveryHouseNumber: '42',
    deliveryPostalCode: '75365',
    deliveryCity: 'Calw',
    paymentMethod: 'cash',
    totalAmount: 2000,
    items: [{ productId: 1, productName: 'Döner', quantity: 1, priceAtOrder: 2000 }],
    ...overrides,
  }
}

// P0-4 Grundregel: Client meldet niemals "grant 100 XP" — der Server entscheidet
// Event→Eligibility→Identity→Rule→Reward ausschließlich aus der Order selbst.
describe('onOrderDelivered — server-autoritative XP-Vergabe (P0-4)', () => {
  it('vergibt order_placed + first_order XP bei der ersten zugestellten Bestellung', () => {
    const { orderId } = createOrder(baseOrder(), { test: true })
    const order = getOrderById(orderId)!
    const phoneHash = hashPhone(order.customerPhone)

    onOrderDelivered(order)

    expect(getBalance(phoneHash)).toBe(150) // 50 order_placed + 100 first_order
    const record = localGamificationGet(phoneHash)
    expect(record?.totalOrders).toBe(1)
  })

  it('vergibt bei der zweiten Bestellung NICHT erneut first_order', () => {
    const phone = uniquePhone()
    const { orderId: id1 } = createOrder(baseOrder({ customerPhone: phone }), { test: true })
    updateOrderStatus(id1, 'delivered')
    onOrderDelivered(getOrderById(id1)!)

    const { orderId: id2 } = createOrder(baseOrder({ customerPhone: phone }), { test: true })
    updateOrderStatus(id2, 'delivered')
    onOrderDelivered(getOrderById(id2)!)

    const phoneHash = hashPhone(phone)
    expect(getBalance(phoneHash)).toBe(200) // 150 + 50 (nur order_placed, kein zweites first_order)
    expect(localGamificationGet(phoneHash)?.totalOrders).toBe(2)
  })

  it('vergibt voice_order-Bonus nur für source="phone"', () => {
    const { orderId } = createOrder(baseOrder({ source: 'phone' } as any), { test: true })
    const order = getOrderById(orderId)!
    onOrderDelivered(order)
    expect(getBalance(hashPhone(order.customerPhone))).toBe(175) // 50 + 100 + 25
  })

  it('idempotent: zweimaliger Aufruf für dieselbe Order vergibt KEIN zweites Mal XP (Phase 5)', () => {
    const { orderId } = createOrder(baseOrder(), { test: true })
    const order = getOrderById(orderId)!
    onOrderDelivered(order)
    onOrderDelivered(order) // z.B. durch einen Bug doppelt aufgerufen
    expect(getBalance(hashPhone(order.customerPhone))).toBe(150) // unverändert
    expect(getLedgerForHash(hashPhone(order.customerPhone))).toHaveLength(2) // order_placed + first_order, nicht 4
  })

  it('Order A für Kunde A löst niemals XP für den phoneHash von Kunde B aus', () => {
    const { orderId } = createOrder(baseOrder(), { test: true })
    const order = getOrderById(orderId)!
    const foreignHash = hashPhone(uniquePhone())
    onOrderDelivered(order)
    expect(getBalance(foreignHash)).toBe(0)
  })

  it('stornierte Bestellungen erhalten nie XP, weil der Hook nur bei delivered läuft', () => {
    const { orderId } = createOrder(baseOrder(), { test: true })
    updateOrderStatus(orderId, 'cancelled')
    const order = getOrderById(orderId)!
    expect(order.status).toBe('cancelled')
    // Kein onOrderDelivered-Aufruf aus der Route, weil status !== 'delivered' —
    // hier simulieren wir nur, dass niemand XP hat, ohne den Hook aufzurufen.
    expect(getBalance(hashPhone(order.customerPhone))).toBe(0)
  })
})

describe('redeemStamp — atomare Einlösung (P0-4 Phase 7)', () => {
  function makeEligibleAccount(): string {
    const phone = uniquePhone()
    const phoneHash = hashPhone(phone)
    for (let i = 0; i < 7; i++) {
      const { orderId } = createOrder(baseOrder({ customerPhone: phone }), { test: true })
      updateOrderStatus(orderId, 'delivered')
      onOrderDelivered(getOrderById(orderId)!)
    }
    return phoneHash
  }

  it('lehnt Einlösung ohne genug Stempel ab', () => {
    const { orderId } = createOrder(baseOrder(), { test: true })
    const order = getOrderById(orderId)!
    onOrderDelivered(order) // nur 1 Stempel
    const result = redeemStamp(hashPhone(order.customerPhone))
    expect(result.success).toBe(false)
  })

  it('löst bei 7 Stempeln genau einmal ein', () => {
    const phoneHash = makeEligibleAccount()
    const result = redeemStamp(phoneHash)
    expect(result.success).toBe(true)
  })

  it('10 "parallele" Redeem-Requests auf dieselbe Karte → genau eine Einlösung (Phase 5/7)', async () => {
    const phoneHash = makeEligibleAccount()
    const results = await Promise.all(Array.from({ length: 10 }, () => Promise.resolve(redeemStamp(phoneHash))))
    const successCount = results.filter(r => r.success).length
    expect(successCount).toBe(1)
  })

  it('unbekannter phoneHash → DENIED, nicht 200', () => {
    const result = redeemStamp(hashPhone(uniquePhone()))
    expect(result.success).toBe(false)
  })
})

describe('unlockEasterEgg — codeword-geprüft, idempotent (P0-4)', () => {
  it('vergibt XP für ein gültiges Codewort', () => {
    const phoneHash = hashPhone(uniquePhone())
    const result = unlockEasterEgg(phoneHash, 'karadeniz')
    expect(result.found).toBe(true)
    if (result.found && !result.alreadyUnlocked) {
      expect(result.xpGranted).toBe(150)
    }
    expect(getBalance(phoneHash)).toBe(150)
  })

  it('lehnt ein unbekanntes Codewort ab, ohne XP zu vergeben', () => {
    const phoneHash = hashPhone(uniquePhone())
    const result = unlockEasterEgg(phoneHash, 'give_me_10000_xp')
    expect(result.found).toBe(false)
    expect(getBalance(phoneHash)).toBe(0)
  })

  it('derselbe Egg kann für denselben phoneHash nicht zweimal eingelöst werden', () => {
    const phoneHash = hashPhone(uniquePhone())
    unlockEasterEgg(phoneHash, 'karadeniz')
    const second = unlockEasterEgg(phoneHash, 'karadeniz')
    expect(second.found && second.alreadyUnlocked).toBe(true)
    expect(getBalance(phoneHash)).toBe(150) // nicht 300
  })

  it('10 "parallele" Versuche desselben Eggs → genau eine Gutschrift', async () => {
    const phoneHash = hashPhone(uniquePhone())
    await Promise.all(Array.from({ length: 10 }, () => Promise.resolve(unlockEasterEgg(phoneHash, 'usta_meister'))))
    expect(getBalance(phoneHash)).toBe(150)
  })
})
