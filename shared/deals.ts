export interface Deal {
  id: string
  title: string
  description: string
  discountType: 'fixed_price' | 'percent_off' | 'free_item'
  discountValue: number
  productIds: number[]
  minQuantity?: number
  active: boolean
  validFrom?: string
  validUntil?: string
  imageUrl?: string
  sortOrder: number
}

export function isDealActive(deal: Deal, now: Date = new Date()): boolean {
  if (!deal.active) return false
  if (deal.validFrom && new Date(deal.validFrom) > now) return false
  if (deal.validUntil && new Date(deal.validUntil) < now) return false
  return true
}

export function formatDealPrice(deal: Deal): string {
  switch (deal.discountType) {
    case 'fixed_price':
      return `${(deal.discountValue / 100).toFixed(2).replace('.', ',')} €`
    case 'percent_off':
      return `${deal.discountValue}% Rabatt`
    case 'free_item':
      return 'Gratis'
  }
}
