import { describe, it, expect } from 'vitest'
import { isDealActive, formatDealPrice, type Deal } from './deals'

const baseDeal: Deal = {
  id: 'test-1',
  title: 'Döner + Cola Spar-Menü',
  description: 'Döner und Cola zum Sparpreis',
  discountType: 'fixed_price',
  discountValue: 750,
  productIds: [1, 2],
  active: true,
  sortOrder: 0,
}

describe('isDealActive', () => {
  it('aktiver Deal ohne Datum → true', () => {
    expect(isDealActive(baseDeal)).toBe(true)
  })

  it('inaktiver Deal → false', () => {
    expect(isDealActive({ ...baseDeal, active: false })).toBe(false)
  })

  it('validFrom in der Zukunft → false', () => {
    const future = new Date(Date.now() + 86400000).toISOString()
    expect(isDealActive({ ...baseDeal, validFrom: future })).toBe(false)
  })

  it('validUntil in der Vergangenheit → false', () => {
    const past = new Date(Date.now() - 86400000).toISOString()
    expect(isDealActive({ ...baseDeal, validUntil: past })).toBe(false)
  })

  it('validFrom in Vergangenheit + validUntil in Zukunft → true', () => {
    const past = new Date(Date.now() - 86400000).toISOString()
    const future = new Date(Date.now() + 86400000).toISOString()
    expect(isDealActive({ ...baseDeal, validFrom: past, validUntil: future })).toBe(true)
  })
})

describe('formatDealPrice', () => {
  it('fixed_price formatiert als Euro', () => {
    expect(formatDealPrice(baseDeal)).toBe('7,50 €')
  })

  it('percent_off formatiert mit Prozent', () => {
    expect(formatDealPrice({ ...baseDeal, discountType: 'percent_off', discountValue: 20 })).toBe('20% Rabatt')
  })

  it('free_item zeigt Gratis', () => {
    expect(formatDealPrice({ ...baseDeal, discountType: 'free_item', discountValue: 0 })).toBe('Gratis')
  })
})
