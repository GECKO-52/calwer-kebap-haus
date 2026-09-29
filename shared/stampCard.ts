export const STAMP_CARD = {
  STAMPS_FOR_FREE_ORDER: 7,
  DISPLAY: '7 Bestellungen → 1 gratis',
} as const

export interface StampCardState {
  totalOrders: number;
  stampsRedeemed: number;
}

export function getStampsProgress(state: StampCardState): {
  currentStamps: number;
  target: number;
  eligible: boolean;
  stampsUntilFree: number;
} {
  const currentStamps = state.totalOrders - state.stampsRedeemed * STAMP_CARD.STAMPS_FOR_FREE_ORDER
  const eligible = currentStamps >= STAMP_CARD.STAMPS_FOR_FREE_ORDER
  const stampsUntilFree = eligible ? 0 : STAMP_CARD.STAMPS_FOR_FREE_ORDER - currentStamps

  return {
    currentStamps: Math.min(currentStamps, STAMP_CARD.STAMPS_FOR_FREE_ORDER),
    target: STAMP_CARD.STAMPS_FOR_FREE_ORDER,
    eligible,
    stampsUntilFree,
  }
}

export function redeemStampCard(state: StampCardState): StampCardState | null {
  const { eligible } = getStampsProgress(state)
  if (!eligible) return null
  return { ...state, stampsRedeemed: state.stampsRedeemed + 1 }
}
