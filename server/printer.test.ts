import { describe, it, expect, vi, afterEach } from 'vitest'
import net from 'net'
import { printKitchenTicket, type KitchenTicketData } from './_core/printer'

const sampleOrder: KitchenTicketData = {
  orderNumber: 'ORD-42',
  orderType: 'delivery',
  customerName: 'Max Mustermann',
  customerPhone: '+49 1234 567890',
  deliveryStreet: 'Teststraße',
  deliveryHouseNumber: '7',
  deliveryPostalCode: '75365',
  deliveryCity: 'Calw',
  paymentMethod: 'cash',
  totalAmount: 1800,
  items: [
    { quantity: 2, productName: 'Döner', variant: 'Normal', extras: ['Käse'] },
    { quantity: 1, productName: 'Ayran' },
  ],
}

describe('printKitchenTicket', () => {
  afterEach(() => {
    vi.restoreAllMocks()
    delete process.env.PRINTER_IP
    delete process.env.PRINTER_PORT
  })

  it('does nothing when PRINTER_IP is not set', () => {
    const connectSpy = vi.spyOn(net.Socket.prototype, 'connect')

    printKitchenTicket(sampleOrder)

    expect(connectSpy).not.toHaveBeenCalled()
  })

  it('opens a TCP socket to PRINTER_IP:9100 when PRINTER_IP is set', () => {
    process.env.PRINTER_IP = '192.168.1.100'

    const connectSpy = vi.spyOn(net.Socket.prototype, 'connect').mockImplementation(function (this: net.Socket) {
      return this
    })
    vi.spyOn(net.Socket.prototype, 'setTimeout').mockImplementation(function (this: net.Socket) { return this })

    printKitchenTicket(sampleOrder)

    expect(connectSpy).toHaveBeenCalledWith(9100, '192.168.1.100', expect.any(Function))
  })

  it('uses custom PRINTER_PORT when set', () => {
    process.env.PRINTER_IP = '10.0.0.5'
    process.env.PRINTER_PORT = '9101'

    const connectSpy = vi.spyOn(net.Socket.prototype, 'connect').mockImplementation(function (this: net.Socket) {
      return this
    })
    vi.spyOn(net.Socket.prototype, 'setTimeout').mockImplementation(function (this: net.Socket) { return this })

    printKitchenTicket(sampleOrder)

    expect(connectSpy).toHaveBeenCalledWith(9101, '10.0.0.5', expect.any(Function))
  })
})
