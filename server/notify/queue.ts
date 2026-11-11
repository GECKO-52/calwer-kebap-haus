import fs from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import type { NotificationPayload } from '../_core/notification';

/**
 * Dauerhafte Notification-Outbox (P0-6). Jede Bestellung, die den Betreiber
 * informieren soll, bekommt HIER zuerst einen persistierten Intent — bevor der
 * eigentliche Versand versucht wird. Server-Neustart, Provider down, Netzwerkfehler
 * → der Intent bleibt erhalten und wird vom Dispatcher erneut versucht, bis er
 * zugestellt ist oder endgültig fehlschlägt (sichtbar, nicht stillschweigend).
 *
 * Bewusst dieselbe Architektur wie server/print/queue.ts (JSON-Datei, atomarer
 * tmp+rename-Write) — kein Kafka/Redis/Queue-Service für ein Restaurant mit
 * diesem Bestellvolumen (P0-6 Negative Selection).
 */
export type NotificationJobStatus = 'pending' | 'sent' | 'failed_permanent';

export interface NotificationJob {
  id: string;
  /** Stabiler Key, z.B. order:<orderId>:restaurant:new-order — verhindert doppelte Jobs bei Retry/Doppelaufruf. */
  idempotencyKey: string;
  orderNumber: string;
  payload: NotificationPayload;
  status: NotificationJobStatus;
  attempts: number;
  lastError: string | null;
  lastAttemptAt: string | null;
  /** Dispatcher versucht diesen Job erst wieder, wenn now >= nextAttemptAt (bounded backoff, P0-6 Phase 5). */
  nextAttemptAt: string;
  sentAt: string | null;
  createdAt: string;
}

const RETENTION_MS = 24 * 60 * 60 * 1000;

export function createNotificationQueue(dir = path.join(process.cwd(), 'data')) {
  const file = path.join(dir, 'notification-jobs.json');
  fs.mkdirSync(dir, { recursive: true });

  const read = (): NotificationJob[] => {
    try { return fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : []; }
    catch { return []; }
  };
  const write = (jobs: NotificationJob[]) => {
    const now = Date.now();
    // 'sent' Jobs enthalten Kundendaten (Name/Adresse/Telefon im Payload) — DSGVO-Retention wie beim Bon.
    // 'pending' und 'failed_permanent' bleiben erhalten, bis sie zugestellt oder bewusst geprüft wurden.
    const kept = jobs.filter(j => j.status !== 'sent' || now - Date.parse(j.sentAt ?? j.createdAt) < RETENTION_MS);
    const tmp = `${file}.${process.pid}.${randomUUID()}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(kept), { mode: 0o600 });
    fs.renameSync(tmp, file);
  };

  const update = (id: string, patch: Partial<NotificationJob>): NotificationJob | null => {
    const jobs = read();
    const i = jobs.findIndex(j => j.id === id);
    if (i === -1) return null;
    jobs[i] = { ...jobs[i], ...patch };
    write(jobs);
    return jobs[i];
  };

  return {
    /** Idempotent: ein zweiter enqueue()-Aufruf mit demselben Key liefert den bestehenden Job zurück statt einen Duplikat-Job anzulegen. */
    enqueue(idempotencyKey: string, orderNumber: string, payload: NotificationPayload): NotificationJob {
      const existing = read().find(j => j.idempotencyKey === idempotencyKey);
      if (existing) return existing;
      const now = new Date().toISOString();
      const job: NotificationJob = {
        id: randomUUID(), idempotencyKey, orderNumber, payload,
        status: 'pending', attempts: 0, lastError: null, lastAttemptAt: null,
        nextAttemptAt: now, sentAt: null, createdAt: now,
      };
      write([...read(), job]);
      return job;
    },
    /** Nur Jobs, die jetzt versucht werden dürfen (pending + Backoff-Fenster abgelaufen). */
    due(now: number = Date.now()): NotificationJob[] {
      return read()
        .filter(j => j.status === 'pending' && Date.parse(j.nextAttemptAt) <= now)
        .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    },
    pending(): NotificationJob[] {
      return read().filter(j => j.status === 'pending').sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    },
    all(): NotificationJob[] {
      return read();
    },
    markSent(id: string) {
      return update(id, { status: 'sent', sentAt: new Date().toISOString(), lastError: null });
    },
    /** Transiente Fehler: Job bleibt 'pending', bekommt neuen Backoff-Zeitpunkt. */
    markRetry(id: string, error: string, nextAttemptAt: string) {
      const j = read().find(x => x.id === id);
      return update(id, {
        attempts: (j?.attempts ?? 0) + 1,
        lastError: error.slice(0, 200),
        lastAttemptAt: new Date().toISOString(),
        nextAttemptAt,
      });
    },
    /** Permanente Fehler ODER max attempts erreicht: Job endgültig fehlgeschlagen, kein weiterer Retry (P0-6 Phase 5). */
    markFailedPermanent(id: string, error: string) {
      const j = read().find(x => x.id === id);
      return update(id, {
        status: 'failed_permanent',
        attempts: (j?.attempts ?? 0) + 1,
        lastError: error.slice(0, 200),
        lastAttemptAt: new Date().toISOString(),
      });
    },
    /** Admin-Werkzeug: ein endgültig fehlgeschlagener Job kann erneut zum Versand eingeplant werden. */
    retry(id: string): NotificationJob | null {
      return update(id, { status: 'pending', nextAttemptAt: new Date().toISOString(), lastError: null });
    },
  };
}

export type NotificationQueue = ReturnType<typeof createNotificationQueue>;
