import { describe, it, expect, vi, afterEach } from 'vitest'
import fs from 'fs'
import { createOrder, type CreateOrderInput } from './orders-local'

const validInput: CreateOrderInput = {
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

// P0-6 Test L: Order-Persistence-Fehler darf dem Kunden NIEMALS eine erfolgreiche
// Bestellbestätigung vortäuschen. placeOrder() in server/_core/index.ts ruft
// createOrder() synchron auf und sendet res.json(...) erst NACH diesem Aufruf,
// innerhalb desselben try/catch — ein Wurf hier erreicht nie den Erfolgspfad.
// Dieser Test verifiziert die Grundlage dafür: ein Disk-Fehler bei createOrder()
// propagiert als Exception statt ein beliebiges Ergebnis zurückzugeben.
describe('createOrder — Persistence-Failure propagiert (P0-6 Phase 8 / Test L)', () => {
  afterEach(() => vi.restoreAllMocks())

  it('Disk-Fehler beim Schreiben wirft, statt einen Erfolg zu simulieren', () => {
    vi.spyOn(fs, 'writeFileSync').mockImplementation(() => {
      throw new Error('ENOSPC: no space left on device')
    })
    expect(() => createOrder(validInput)).toThrow(/ENOSPC/)
  })
})
