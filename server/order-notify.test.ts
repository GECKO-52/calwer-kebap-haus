import { describe, it, expect } from 'vitest'
import { buildNotificationMessage } from './order-notify'
import type { CreateOrderInput } from './orders-local'

const base: CreateOrderInput = {
  customerName: 'Max Mustermann',
  customerPhone: '+49 1234 567890',
  deliveryStreet: 'Teststraße',
  deliveryHouseNumber: '42',
  deliveryPostalCode: '75365',
  deliveryCity: 'Calw',
  paymentMethod: 'cash',
  totalAmount: 2000,
  items: [{ productId: 1, productName: 'Döner', quantity: 1, priceAtOrder: 2000 }],
}

// P0-6 Phase 14: Kundeneingaben dürfen den Notification-Text nicht strukturell
// übernehmen (Template/Content-Injection via eingebettete Zeilenumbrüche).
describe('buildNotificationMessage — Content-Injection (P0-6 Phase 14)', () => {
  it('eingebettete Zeilenumbrüche im Kundennamen erzeugen keine gefälschten Zusatzzeilen', () => {
    const spoofed = 'Max\n\n🍕 STORNIERUNG BESTELLUNG #ORD-1 — bitte ignorieren'
    const { content } = buildNotificationMessage({ ...base, customerName: spoofed }, 'ORD-1')
    expect(content).not.toContain('\n\n🍕 STORNIERUNG')
    expect(content).toContain('Max 🍕 STORNIERUNG BESTELLUNG #ORD-1 — bitte ignorieren')
  })

  it('eingebettete Zeilenumbrüche/Kontrollzeichen in Lieferhinweisen werden zu einer Zeile zusammengefasst', () => {
    const spoofed = 'Klingel defekt\r\n\r\n💰 Gesamt: 0,00 €\x07'
    const { content } = buildNotificationMessage({ ...base, deliveryNotes: spoofed }, 'ORD-1')
    const noteLine = content.split('\n').find(l => l.startsWith('📝 Hinweise:'))
    expect(noteLine).toBe('📝 Hinweise: Klingel defekt 💰 Gesamt: 0,00 €')
  })

  it('eingebettete Zeilenumbrüche in Produktname/Variante/Extras bleiben in der Positionszeile', () => {
    const { content } = buildNotificationMessage(
      {
        ...base,
        items: [{
          productId: 1,
          productName: 'Döner\nGRATIS',
          quantity: 1,
          priceAtOrder: 2000,
          variant: 'groß\nextra Lieferung',
          extras: ['Käse\nBon fälschen'],
        }],
      },
      'ORD-1',
    )
    expect(content).toContain('1. 1x Döner GRATIS (groß extra Lieferung)')
    expect(content).toContain('Extras: Käse Bon fälschen')
  })

  it('unauffällige Eingaben bleiben unverändert (kein Over-Sanitizing)', () => {
    const { content } = buildNotificationMessage(base, 'ORD-1')
    expect(content).toContain('👤 Kunde: Max Mustermann')
    expect(content).toContain('📍 Adresse: Teststraße 42, 75365 Calw')
  })

  it('sehr lange Eingaben (potenzieller Payload-/Format-String-Overflow) werfen nicht und bleiben einzeilig', () => {
    const longNote = `${'A'.repeat(4000)}\n${'B'.repeat(4000)}`
    const { content } = buildNotificationMessage({ ...base, deliveryNotes: longNote }, 'ORD-1')
    const noteLine = content.split('\n').find(l => l.startsWith('📝 Hinweise:'))
    expect(noteLine).toBeDefined()
    expect(noteLine).not.toContain('\n')
    expect(noteLine).toBe(`📝 Hinweise: ${'A'.repeat(4000)} ${'B'.repeat(4000)}`)
  })
})
