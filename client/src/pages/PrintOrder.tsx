import { useEffect, useState } from 'react';
import { staffFetch } from '@/lib/staffFetch';
import { useRoute } from 'wouter';
import QRCode from 'qrcode';
import { supabase, type Order } from '@/lib/supabase';
import type { OrderItemRow } from '@/hooks/useOrders';
import { OrderReceipt } from '@/components/admin/OrderReceipt';

/**
 * Druck-Seite für einen Bon. Lädt Order + Items, generiert QR-Code,
 * triggert window.print() automatisch sobald alles geladen ist.
 *
 * Public-Route: kein PIN-Gate. Wer die Order-ID kennt sieht den Bon.
 * (Akzeptabel für Single-Restaurant lokal; signierter Print-Token später.)
 */
export default function PrintOrder() {
  const [match, params] = useRoute('/print/order/:id');
  const orderId = match ? Number(params!.id) : NaN;

  const [order, setOrder] = useState<Order | null>(null);
  const [items, setItems] = useState<OrderItemRow[]>([]);
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!Number.isFinite(orderId)) {
      setError('Ungültige Bestellung');
      return;
    }
    let cancelled = false;
    (async () => {
      let orderData: Order | null = null;
      let itemsData: OrderItemRow[] = [];

      // Supabase versuchen
      if (supabase) {
        try {
          const [{ data: o, error: oErr }, { data: it }] = await Promise.all([
            supabase.from('orders').select('*').eq('id', orderId).single(),
            supabase.from('orderItems').select('*').eq('orderId', orderId),
          ]);
          if (!oErr && o) {
            orderData = o as Order;
            itemsData = (it ?? []) as OrderItemRow[];
          }
        } catch (_e) {}
      }

      // Fallback: lokale API
      if (!orderData) {
        try {
          const res = await staffFetch(`/api/orders/track/${orderId}`);
          if (res.ok) {
            const data = await res.json();
            orderData = data as Order;
            itemsData = data.items ?? [];
          }
        } catch (_e) {}
      }

      if (cancelled) return;
      if (!orderData) { setError('Bestellung nicht gefunden'); return; }

      const publicBase =
        (import.meta.env.VITE_PUBLIC_BASE_URL as string | undefined) ??
        `${window.location.protocol}//${window.location.host}`;
      const scanUrl = `${publicBase}/scan/${orderId}`;
      const dataUrl = await QRCode.toDataURL(scanUrl, {
        margin: 1,
        width: 360,
        errorCorrectionLevel: 'M',
      });
      if (cancelled) return;
      setOrder(orderData);
      setItems(itemsData);
      setQrDataUrl(dataUrl);
    })();
    return () => { cancelled = true; };
  }, [orderId]);

  // Auto-Print sobald alles geladen ist
  useEffect(() => {
    if (!order || !qrDataUrl) return;
    const t = setTimeout(() => window.print(), 300);
    return () => clearTimeout(t);
  }, [order, qrDataUrl]);

  if (error) {
    return <div className="p-6 text-red-600">⚠️ {error}</div>;
  }
  if (!order || !qrDataUrl) {
    return <div className="p-6 text-neutral-500">Lade Beleg…</div>;
  }
  return <OrderReceipt order={order} items={items} qrDataUrl={qrDataUrl} />;
}
