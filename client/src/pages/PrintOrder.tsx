import { useEffect, useState } from 'react';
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
    if (!Number.isFinite(orderId) || !supabase) {
      setError('Ungültige Bestellung');
      return;
    }
    let cancelled = false;
    (async () => {
      const [{ data: o, error: oErr }, { data: it, error: iErr }] = await Promise.all([
        supabase!.from('orders').select('*').eq('id', orderId).single(),
        supabase!.from('orderItems').select('*').eq('orderId', orderId),
      ]);
      if (cancelled) return;
      if (oErr || !o) { setError('Bestellung nicht gefunden'); return; }
      if (iErr) { setError('Artikel konnten nicht geladen werden'); return; }

      const scanUrl = `${window.location.origin}/scan/${orderId}`;
      const dataUrl = await QRCode.toDataURL(scanUrl, {
        margin: 1,
        width: 360,
        errorCorrectionLevel: 'M',
      });
      if (cancelled) return;
      setOrder(o as Order);
      setItems((it ?? []) as OrderItemRow[]);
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
