import { useEffect, useRef } from 'react';
import { toast } from 'sonner';
import type { Order } from '@/lib/supabase';

function playAlertSound() {
  try {
    const ctx = new AudioContext();
    const t = ctx.currentTime;
    [0, 0.18, 0.36].forEach(offset => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.type = 'sine';
      osc.frequency.setValueAtTime(880, t + offset);
      gain.gain.setValueAtTime(0.3, t + offset);
      gain.gain.exponentialRampToValueAtTime(0.001, t + offset + 0.15);
      osc.start(t + offset);
      osc.stop(t + offset + 0.15);
    });
  } catch { /* AudioContext not available */ }
}

function requestNotificationPermission() {
  if (typeof Notification !== 'undefined' && Notification.permission === 'default') {
    Notification.requestPermission().catch(() => {});
  }
}

function showBrowserNotification(order: Order) {
  if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return;
  try {
    new Notification('🔔 Neue Bestellung!', {
      body: `${order.orderNumber}: ${order.customerName} · ${(Number(order.total) / 100).toFixed(2)} €`,
      tag: `order-${order.id}`,
    });
  } catch { /* ignore */ }
}

export function useNewOrderAlert(orders: Order[] | undefined) {
  const prevCountRef = useRef<number | null>(null);
  const mountedRef = useRef(false);

  useEffect(() => {
    requestNotificationPermission();
  }, []);

  useEffect(() => {
    if (!orders) return;
    const count = orders.length;

    // Erster Load: nur Anzahl merken, kein Alert
    if (!mountedRef.current) {
      mountedRef.current = true;
      prevCountRef.current = count;
      return;
    }

    if (prevCountRef.current !== null && count > prevCountRef.current) {
      const newCount = count - prevCountRef.current;
      const newest = orders[0];

      playAlertSound();

      toast.success(
        newCount > 1
          ? `🔔 ${newCount} neue Bestellungen!`
          : `🔔 Neue Bestellung: ${newest?.orderNumber}`,
        {
          description: newest
            ? `${newest.customerName} · ${(Number(newest.total) / 100).toFixed(2)} €`
            : undefined,
          duration: 12_000,
        }
      );

      if (newest) showBrowserNotification(newest);
    }

    prevCountRef.current = count;
  }, [orders]);
}
