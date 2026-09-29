import { describe, it, expect } from 'vitest'
import {
  STAMP_CARD,
  getStampsProgress,
  redeemStampCard,
  type StampCardState,
} from './stampCard'

describe('STAMP_CARD Konstanten', () => {
  it('hat einen positiven Schwellwert', () => {
    expect(STAMP_CARD.STAMPS_FOR_FREE_ORDER).toBeGreaterThan(0)
  })

  it('hat einen Display-String', () => {
    expect(STAMP_CARD.DISPLAY).toBeTruthy()
  })
})

describe('getStampsProgress', () => {
  it('0 Bestellungen → 0 Stempel, nicht berechtigt', () => {
    const result = getStampsProgress({ totalOrders: 0, stampsRedeemed: 0 })
    expect(result.currentStamps).toBe(0)
    expect(result.eligible).toBe(false)
    expect(result.stampsUntilFree).toBe(STAMP_CARD.STAMPS_FOR_FREE_ORDER)
  })

  it('3 Bestellungen → 3 Stempel, 4 bis gratis', () => {
    const result = getStampsProgress({ totalOrders: 3, stampsRedeemed: 0 })
    expect(result.currentStamps).toBe(3)
    expect(result.eligible).toBe(false)
    expect(result.stampsUntilFree).toBe(STAMP_CARD.STAMPS_FOR_FREE_ORDER - 3)
  })

  it('genau 7 Bestellungen → berechtigt', () => {
    const result = getStampsProgress({ totalOrders: 7, stampsRedeemed: 0 })
    expect(result.currentStamps).toBe(STAMP_CARD.STAMPS_FOR_FREE_ORDER)
    expect(result.eligible).toBe(true)
    expect(result.stampsUntilFree).toBe(0)
  })

  it('8 Bestellungen → berechtigt, Stempel gecappt auf target', () => {
    const result = getStampsProgress({ totalOrders: 8, stampsRedeemed: 0 })
    expect(result.currentStamps).toBe(STAMP_CARD.STAMPS_FOR_FREE_ORDER)
    expect(result.eligible).toBe(true)
  })

  it('nach Einlösung: 7 Bestellungen + 1 redeemed → 0 Stempel, nicht berechtigt', () => {
    const result = getStampsProgress({ totalOrders: 7, stampsRedeemed: 1 })
    expect(result.currentStamps).toBe(0)
    expect(result.eligible).toBe(false)
    expect(result.stampsUntilFree).toBe(STAMP_CARD.STAMPS_FOR_FREE_ORDER)
  })

  it('14 Bestellungen + 1 redeemed → 7 Stempel, berechtigt für zweite Einlösung', () => {
    const result = getStampsProgress({ totalOrders: 14, stampsRedeemed: 1 })
    expect(result.currentStamps).toBe(STAMP_CARD.STAMPS_FOR_FREE_ORDER)
    expect(result.eligible).toBe(true)
  })

  it('10 Bestellungen + 1 redeemed → 3 Stempel', () => {
    const result = getStampsProgress({ totalOrders: 10, stampsRedeemed: 1 })
    expect(result.currentStamps).toBe(3)
    expect(result.eligible).toBe(false)
    expect(result.stampsUntilFree).toBe(4)
  })
})

describe('redeemStampCard', () => {
  it('gibt null zurück wenn nicht berechtigt', () => {
    const state: StampCardState = { totalOrders: 3, stampsRedeemed: 0 }
    expect(redeemStampCard(state)).toBeNull()
  })

  it('löst Stempelkarte ein wenn berechtigt', () => {
    const state: StampCardState = { totalOrders: 7, stampsRedeemed: 0 }
    const result = redeemStampCard(state)
    expect(result).not.toBeNull()
    expect(result!.stampsRedeemed).toBe(1)
    expect(result!.totalOrders).toBe(7)
  })

  it('zweite Einlösung nach 14 Bestellungen', () => {
    const state: StampCardState = { totalOrders: 14, stampsRedeemed: 1 }
    const result = redeemStampCard(state)
    expect(result).not.toBeNull()
    expect(result!.stampsRedeemed).toBe(2)
  })

  it('mutiert nicht das Original-Objekt', () => {
    const state: StampCardState = { totalOrders: 7, stampsRedeemed: 0 }
    const result = redeemStampCard(state)
    expect(state.stampsRedeemed).toBe(0)
    expect(result!.stampsRedeemed).toBe(1)
  })
})
