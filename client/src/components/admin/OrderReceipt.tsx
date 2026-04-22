import type { Order } from '@/lib/supabase';
import type { OrderItemRow } from '@/hooks/useOrders';

interface OrderReceiptProps {
  order: Order;
  items: OrderItemRow[];
  /** Vorgenerierter QR-Code als data:image-URL. Generierung außerhalb (async). */
  qrDataUrl: string;
}

const SHOP = {
  name: 'CALWER PIZZA & KEBAPHAUS',
  address: 'Inselgasse 3, 75365 Calw',
  phone: '07051 92 75 87',
};

const PAYMENT_LABEL: Record<Order['paymentMethod'], string> = {
  cash: 'BAR',
  card: 'KARTE',
  paypal: 'PAYPAL',
  online: 'ONLINE',
};

function formatEur(cents: number): string {
  return `${(cents / 100).toFixed(2).replace('.', ',')} €`;
}

function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString('de-DE', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function OrderReceipt({ order, items, qrDataUrl }: OrderReceiptProps) {
  return (
    <div className="receipt">
      <header className="receipt-header">
        <div className="receipt-shop-name">{SHOP.name}</div>
        <div className="receipt-shop-line">{SHOP.address}</div>
        <div className="receipt-shop-line">Tel: {SHOP.phone}</div>
      </header>

      <hr className="receipt-divider" />

      <section className="receipt-meta">
        <div className="receipt-order-no">Bestellung {order.orderNumber}</div>
        <div className="receipt-meta-line">{formatDateTime(order.createdAt)}</div>
      </section>

      <section className="receipt-block">
        <div className="receipt-block-title">KUNDE</div>
        <div>{order.customerName}</div>
        <div>{order.customerPhone}</div>
      </section>

      <section className="receipt-block">
        <div className="receipt-block-title">LIEFERUNG</div>
        <div>{order.deliveryStreet} {order.deliveryHouseNumber}</div>
        <div>{order.deliveryPostalCode} {order.deliveryCity}</div>
        {order.deliveryFloor && <div>Etage: {order.deliveryFloor}</div>}
        {order.deliveryNotes && <div className="receipt-notes">📝 {order.deliveryNotes}</div>}
      </section>

      <hr className="receipt-divider" />

      <ul className="receipt-items">
        {items.map(item => (
          <li key={item.id} className="receipt-item">
            <div className="receipt-item-line">
              <span className="receipt-item-name">
                {item.quantity}× {item.productName}
              </span>
              <span className="receipt-item-price">{formatEur(item.totalPrice)}</span>
            </div>
            {item.variant && (
              <div className="receipt-item-sub">· {item.variant}</div>
            )}
            {item.extras?.map((extra, idx) => (
              <div key={idx} className="receipt-item-sub">· {extra}</div>
            ))}
          </li>
        ))}
      </ul>

      <hr className="receipt-divider" />

      <section className="receipt-total" data-testid="receipt-total">
        <div className="receipt-total-row">
          <span>GESAMT</span>
          <span>{formatEur(order.total)}</span>
        </div>
        <div className="receipt-payment">
          Zahlung: {PAYMENT_LABEL[order.paymentMethod]}
        </div>
      </section>

      <hr className="receipt-divider" />

      <section className="receipt-qr">
        <img
          src={qrDataUrl}
          alt={`QR-Code für Fahrer (Bestellung ${order.orderNumber})`}
          className="receipt-qr-img"
          width={180}
          height={180}
        />
        <div className="receipt-qr-hint">Fahrer scannt für „Unterwegs"</div>
        <div className="receipt-qr-hint">und Navigation</div>
      </section>

      <footer className="receipt-footer">
        ─── Vielen Dank! ───
      </footer>
    </div>
  );
}
