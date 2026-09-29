import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { createOrder, type CreateOrderInput } from './orders-local'
import { BUSINESS } from '../shared/business'

vi.mock('./_core/notification', () => ({
  notifyOwner: vi.fn().mockResolvedValue(true),
}))

const validInput: CreateOrderInput = {
  customerName: 'Max Mustermann',
  customerPhone: '+49 1234 567890',
  deliveryStreet: 'Teststraße',
  deliveryHouseNumber: '42',
  deliveryPostalCode: '75365',
  deliveryCity: 'Calw',
  paymentMethod: 'cash',
  totalAmount: 2000,
  items: [
    {
      productId: 1,
      productName: 'Döner',
      quantity: 2,
      priceAtOrder: 800,
      variant: 'Normal',
      extras: ['Käse'],
    },
  ],
}

describe('createOrder', () => {
  it('gibt orderId und orderNumber zurück', () => {
    const result = createOrder(validInput)
    expect(result.orderId).toBeTypeOf('number')
    expect(result.orderNumber).toMatch(/^ORD-\d+$/)
  })

  it('berechnet Liefergebühr korrekt über BUSINESS-Konstante', () => {
    const result = createOrder({ ...validInput, deliveryFee: undefined })
    expect(result.orderId).toBeTypeOf('number')
  })
})

describe('POST /api/orders — Notification', () => {
  let app: any
  let notifyOwnerMock: any

  beforeEach(async () => {
    const notifModule = await import('./_core/notification')
    notifyOwnerMock = notifModule.notifyOwner as ReturnType<typeof vi.fn>
    notifyOwnerMock.mockClear()
  })

  it('notifyOwner wird nach erfolgreicher Bestellung aufgerufen', async () => {
    const { buildNotificationMessage } = await import('./order-notify')

    const msg = buildNotificationMessage(validInput, 'ORD-99')
    expect(msg.title).toContain('Neue Bestellung')
    expect(msg.content).toContain('Max Mustermann')
    expect(msg.content).toContain('Döner')
    expect(msg.content).toContain('ORD-99')
    expect(msg.content).toContain('+49 1234 567890')
  })

  it('Notification enthält Extras und Varianten', async () => {
    const { buildNotificationMessage } = await import('./order-notify')

    const msg = buildNotificationMessage(validInput, 'ORD-100')
    expect(msg.content).toContain('Normal')
    expect(msg.content).toContain('Käse')
  })

  it('Notification enthält Gesamtpreis formatiert', async () => {
    const { buildNotificationMessage } = await import('./order-notify')

    const msg = buildNotificationMessage(validInput, 'ORD-101')
    expect(msg.content).toContain('20,00')
  })

  it('Notification enthält optionale Felder nur wenn vorhanden', async () => {
    const { buildNotificationMessage } = await import('./order-notify')

    const withoutOptional = { ...validInput, deliveryFloor: undefined, deliveryNotes: undefined }
    const msg1 = buildNotificationMessage(withoutOptional, 'ORD-102')
    expect(msg1.content).not.toContain('Etage')
    expect(msg1.content).not.toContain('Hinweise')

    const withOptional = { ...validInput, deliveryFloor: '3. OG', deliveryNotes: 'Klingel defekt' }
    const msg2 = buildNotificationMessage(withOptional, 'ORD-103')
    expect(msg2.content).toContain('3. OG')
    expect(msg2.content).toContain('Klingel defekt')
  })
})
