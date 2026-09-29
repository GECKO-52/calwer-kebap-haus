import type { CreateOrderInput } from './orders-local'
import type { NotificationPayload } from './_core/notification'

export function buildNotificationMessage(
  input: CreateOrderInput,
  orderNumber: string,
): NotificationPayload {
  const itemsList = input.items
    .map((item, idx) => {
      const variant = item.variant ? ` (${item.variant})` : ''
      const extras =
        item.extras && item.extras.length > 0
          ? `\n   Extras: ${item.extras.join(', ')}`
          : ''
      return `${idx + 1}. ${item.quantity}x ${item.productName}${variant}${extras}`
    })
    .join('\n')

  const lines = [
    `🍕 NEUE BESTELLUNG #${orderNumber}`,
    '',
    `👤 Kunde: ${input.customerName}`,
    `📞 Telefon: ${input.customerPhone}`,
    `📍 Adresse: ${input.deliveryStreet} ${input.deliveryHouseNumber}, ${input.deliveryPostalCode} ${input.deliveryCity}`,
  ]

  if (input.deliveryFloor) lines.push(`🏢 Etage: ${input.deliveryFloor}`)
  if (input.deliveryNotes) lines.push(`📝 Hinweise: ${input.deliveryNotes}`)

  lines.push(
    '',
    `📦 Bestellung:`,
    itemsList,
    '',
    `💰 Gesamt: ${(input.totalAmount / 100).toFixed(2).replace('.', ',')} €`,
    `💳 Zahlung: ${input.paymentMethod === 'cash' ? 'Bar bei Lieferung' : 'PayPal'}`,
  )

  return {
    title: '🍕 Neue Bestellung eingegangen!',
    content: lines.join('\n'),
  }
}
