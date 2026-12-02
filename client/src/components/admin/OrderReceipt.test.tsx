import { describe, test, expect, afterEach } from 'vitest';
import { render, screen, within, cleanup } from '@testing-library/react';
import { OrderReceipt } from './OrderReceipt';
import type { Order } from '@/lib/supabase';
import type { OrderItemRow } from '@/hooks/useOrders';

afterEach(() => cleanup());

const baseOrder: Order = {
  id: 42,
  orderNumber: 'ORD-7',
  status: 'preparing',
  orderType: 'delivery',
  expectedReadyAt: null,
  customerName: 'Hakki Özkelle',
  customerEmail: null,
  customerPhone: '+49 176 70691349',
  deliveryStreet: 'Altburger Str',
  deliveryHouseNumber: '23',
  deliveryFloor: null,
  deliveryPostalCode: '75365',
  deliveryCity: 'Calw',
  deliveryNotes: 'Klingel defekt',
  subtotal: 5050,
  deliveryFee: 0,
  discount: 0,
  total: 5050,
  paymentMethod: 'cash',
  paymentStatus: 'pending',
  createdAt: '2026-04-22T20:57:00Z',
  updatedAt: '2026-04-22T20:57:00Z',
};

const items: OrderItemRow[] = [
  {
    id: 1, orderId: 42, productId: 11, productName: 'Schüler Döner',
    variant: null, quantity: 2, unitPrice: 700, totalPrice: 1400,
    extras: ['ohne Zwiebeln', 'ohne Peperoni', 'scharfe Sauce', 'Ketchup'],
    createdAt: '2026-04-22T20:57:00Z',
  },
  {
    id: 2, orderId: 42, productId: 12, productName: 'Pizza Sucuk',
    variant: '60×40cm (Party)', quantity: 1, unitPrice: 2900, totalPrice: 2900,
    extras: ['mit Peperoni (+1,00€)', 'mit Paprika (+1,00€)', 'mit Mozzarella (+1,00€)'],
    createdAt: '2026-04-22T20:57:00Z',
  },
  {
    id: 3, orderId: 42, productId: 13, productName: 'Cola 0,5l',
    variant: null, quantity: 1, unitPrice: 750, totalPrice: 750,
    extras: null,
    createdAt: '2026-04-22T20:57:00Z',
  },
];

describe('OrderReceipt', () => {
  test('rendert Lokal-Header mit Adresse und Telefon', () => {
    render(<OrderReceipt order={baseOrder} items={items} qrDataUrl="data:image/png;base64,QR" />);
    expect(screen.getByText(/CALWER PIZZA & KEBAPHAUS/i)).toBeInTheDocument();
    expect(screen.getByText(/Inselgasse 3, 75365 Calw/i)).toBeInTheDocument();
    expect(screen.getByText(/07051\s*92\s*75\s*87/i)).toBeInTheDocument();
  });

  test('zeigt Bestellnummer + Datum/Uhrzeit', () => {
    render(<OrderReceipt order={baseOrder} items={items} qrDataUrl="data:image/png;base64,QR" />);
    expect(screen.getByText(/Bestellung\s+ORD-7/)).toBeInTheDocument();
  });

  test('zeigt Kunde und Liefer-Block mit Notizen', () => {
    render(<OrderReceipt order={baseOrder} items={items} qrDataUrl="data:image/png;base64,QR" />);
    expect(screen.getByText('Hakki Özkelle')).toBeInTheDocument();
    expect(screen.getByText('+49 176 70691349')).toBeInTheDocument();
    expect(screen.getByText('Altburger Str 23')).toBeInTheDocument();
    expect(screen.getByText('75365 Calw')).toBeInTheDocument();
    expect(screen.getByText(/Klingel defekt/)).toBeInTheDocument();
  });

  test('rendert Items mit Menge, Variante, Extras und Einzel-Total', () => {
    render(<OrderReceipt order={baseOrder} items={items} qrDataUrl="data:image/png;base64,QR" />);
    // Item 1: Schüler Döner
    expect(screen.getByText(/Schüler Döner/)).toBeInTheDocument();
    expect(screen.getAllByText(/2×/).length).toBeGreaterThan(0);
    expect(screen.getByText('14,00 €')).toBeInTheDocument();
    expect(screen.getByText(/ohne Zwiebeln/)).toBeInTheDocument();
    expect(screen.getByText(/scharfe Sauce/)).toBeInTheDocument();
    // Item 2: Pizza mit Variante
    expect(screen.getByText(/Pizza Sucuk/)).toBeInTheDocument();
    expect(screen.getByText(/60×40cm \(Party\)/)).toBeInTheDocument();
    expect(screen.getByText('29,00 €')).toBeInTheDocument();
    expect(screen.getByText(/mit Mozzarella \(\+1,00€\)/)).toBeInTheDocument();
    // Item 3: kein Extras, kein Variant — soll trotzdem rendern
    expect(screen.getByText(/Cola 0,5l/)).toBeInTheDocument();
    expect(screen.getByText('7,50 €')).toBeInTheDocument();
  });

  test('zeigt Gesamt + Zahlungsmethode', () => {
    render(<OrderReceipt order={baseOrder} items={items} qrDataUrl="data:image/png;base64,QR" />);
    const totalRow = screen.getByTestId('receipt-total');
    expect(within(totalRow).getByText('GESAMT')).toBeInTheDocument();
    expect(within(totalRow).getByText('50,50 €')).toBeInTheDocument();
    expect(screen.getByText(/Zahlung:/i)).toBeInTheDocument();
    expect(screen.getByText(/BAR/i)).toBeInTheDocument();
  });

  test('rendert QR-Code als Bild mit Hinweis-Text', () => {
    render(<OrderReceipt order={baseOrder} items={items} qrDataUrl="data:image/png;base64,QR" />);
    const qr = screen.getByAltText(/QR-Code für Fahrer/i) as HTMLImageElement;
    expect(qr).toBeInTheDocument();
    expect(qr.src).toBe('data:image/png;base64,QR');
    // P0 Driver Handoff & Navigation Contract (2026-11-15): der Hinweistext beschreibt
    // jetzt den tatsächlichen Flow (Scan öffnet nur die Lieferung, "Fahrt starten" ist
    // ein expliziter Tap in der Fahrer-App — kein automatisches "Unterwegs" mehr).
    expect(screen.getByText(/Scannen → Fahrt starten/i)).toBeInTheDocument();
  });
});
