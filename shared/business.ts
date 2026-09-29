/**
 * Single Source of Truth für alle Geschäftswerte des Calwer Kebap Haus.
 * ALLE Stellen (CartSidebar, Checkout, Voice-Prompt, Server) müssen
 * diese Werte importieren statt eigene Konstanten zu definieren.
 */
export const BUSINESS = {
  // Preise in Cent
  MIN_ORDER_CENTS: 1400,
  DELIVERY_FEE_CENTS: 200,
  FREE_DELIVERY_THRESHOLD_CENTS: 2500,

  // Formatierte Werte für UI/Prompts
  MIN_ORDER_DISPLAY: '14,00 €',
  DELIVERY_FEE_DISPLAY: '2,00 €',
  FREE_DELIVERY_DISPLAY: '25,00 €',

  // Restaurant-Info
  NAME: 'Calwer Pizza & Kebap Haus',
  ADDRESS: 'Inselgasse 3',
  POSTAL_CODE: '75365',
  CITY: 'Calw',
  PHONE: '+49 7051 927587',
  HOURS: 'Mo–So 10:00–22:00 Uhr',
} as const

export function getDeliveryFee(subtotalCents: number): number {
  return subtotalCents >= BUSINESS.FREE_DELIVERY_THRESHOLD_CENTS
    ? 0
    : BUSINESS.DELIVERY_FEE_CENTS
}

export function meetsMinimumOrder(
  subtotalCents: number,
  orderType: 'delivery' | 'pickup',
): boolean {
  if (orderType === 'pickup') return subtotalCents > 0
  return subtotalCents >= BUSINESS.MIN_ORDER_CENTS
}
