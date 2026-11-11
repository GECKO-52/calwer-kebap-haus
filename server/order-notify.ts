import type { CreateOrderInput } from './orders-local'
import type { NotificationPayload } from './_core/notification'

// P0-6 Phase 14: anders als der Druck-Pfad (wrap() absorbiert \n als Wortumbruch,
// encodeCp858 wandelt Kontrollzeichen zu '?') baut diese Funktion den Push-Text per
// simpler String-Interpolation. Ohne diese Sanitisierung könnte ein Kunde über z.B.
// customerName/deliveryNotes eingebettete Zeilenumbrüche nutzen, um gefälschte
// Zusatzzeilen (z.B. eine vorgetäuschte Stornierung) in die Betreiber-Notification
// einzuschleusen — jedes Kundenfeld läuft daher zuerst durch oneLine().
const oneLine = (s: string): string =>
  s.replace(/[\u0000-\u001F\u007F]/g, ' ').replace(/\s+/g, ' ').trim()

export function buildNotificationMessage(
  input: CreateOrderInput,
  orderNumber: string,
): NotificationPayload {
  const itemsList = input.items
    .map((item, idx) => {
      const variant = item.variant ? ` (${oneLine(item.variant)})` : ''
      const extras =
        item.extras && item.extras.length > 0
          ? `\n   Extras: ${item.extras.map(oneLine).join(', ')}`
          : ''
      return `${idx + 1}. ${item.quantity}x ${oneLine(item.productName)}${variant}${extras}`
    })
    .join('\n')

  const lines = [
    `🍕 NEUE BESTELLUNG #${orderNumber}`,
    '',
    `👤 Kunde: ${oneLine(input.customerName)}`,
    `📞 Telefon: ${oneLine(input.customerPhone)}`,
    `📍 Adresse: ${oneLine(input.deliveryStreet)} ${oneLine(input.deliveryHouseNumber)}, ${oneLine(input.deliveryPostalCode)} ${oneLine(input.deliveryCity)}`,
  ]

  if (input.deliveryFloor) lines.push(`🏢 Etage: ${oneLine(input.deliveryFloor)}`)
  if (input.deliveryNotes) lines.push(`📝 Hinweise: ${oneLine(input.deliveryNotes)}`)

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
