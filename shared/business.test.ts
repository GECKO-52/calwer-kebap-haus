import { describe, it, expect } from 'vitest'
import {
  BUSINESS,
  getDeliveryFee,
  meetsMinimumOrder,
} from './business'

describe('BUSINESS constants', () => {
  it('hat konsistente Werte definiert', () => {
    expect(BUSINESS.MIN_ORDER_CENTS).toBeTypeOf('number')
    expect(BUSINESS.DELIVERY_FEE_CENTS).toBeTypeOf('number')
    expect(BUSINESS.FREE_DELIVERY_THRESHOLD_CENTS).toBeTypeOf('number')
    expect(BUSINESS.MIN_ORDER_CENTS).toBeGreaterThan(0)
    expect(BUSINESS.DELIVERY_FEE_CENTS).toBeGreaterThanOrEqual(0)
    expect(BUSINESS.FREE_DELIVERY_THRESHOLD_CENTS).toBeGreaterThan(BUSINESS.MIN_ORDER_CENTS)
  })

  it('hat Restaurant-Kontaktdaten', () => {
    expect(BUSINESS.PHONE).toBeTruthy()
    expect(BUSINESS.ADDRESS).toBeTruthy()
    expect(BUSINESS.CITY).toBeTruthy()
  })
})

describe('getDeliveryFee', () => {
  it('gibt reguläre Liefergebühr bei kleiner Bestellung', () => {
    expect(getDeliveryFee(1000)).toBe(BUSINESS.DELIVERY_FEE_CENTS)
  })

  it('gibt 0 bei Bestellung über Free-Delivery-Schwelle', () => {
    expect(getDeliveryFee(BUSINESS.FREE_DELIVERY_THRESHOLD_CENTS)).toBe(0)
    expect(getDeliveryFee(BUSINESS.FREE_DELIVERY_THRESHOLD_CENTS + 1)).toBe(0)
  })

  it('gibt reguläre Gebühr knapp unter Schwelle', () => {
    expect(getDeliveryFee(BUSINESS.FREE_DELIVERY_THRESHOLD_CENTS - 1)).toBe(BUSINESS.DELIVERY_FEE_CENTS)
  })
})

describe('meetsMinimumOrder', () => {
  it('false bei 0', () => {
    expect(meetsMinimumOrder(0, 'delivery')).toBe(false)
  })

  it('false unter Mindestbestellwert bei Lieferung', () => {
    expect(meetsMinimumOrder(BUSINESS.MIN_ORDER_CENTS - 1, 'delivery')).toBe(false)
  })

  it('true bei genau Mindestbestellwert bei Lieferung', () => {
    expect(meetsMinimumOrder(BUSINESS.MIN_ORDER_CENTS, 'delivery')).toBe(true)
  })

  it('true bei Abholung ohne Mindestbestellwert', () => {
    expect(meetsMinimumOrder(100, 'pickup')).toBe(true)
  })
})
