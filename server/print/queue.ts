import fs from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';

/**
 * Dauerhafte Druck-Warteschlange: Jeder Bon bleibt „pending“, bis ein Drucker
 * (direkt per TCP oder über Abhol-API) ihn bestätigt. Server-Neustart,
 * Drucker aus, Papier leer → nichts geht verloren.
 * DSGVO: gedruckte Jobs (enthalten Kundendaten) werden nach 24 h gelöscht.
 */
export type JobStatus = 'pending' | 'printed';
export interface PrintJob {
  id: string;
  orderNumber: string;
  createdAt: string;
  status: JobStatus;
  attempts: number;
  lastError: string | null;
  lastAttemptAt: string | null;
  printedAt: string | null;
  payloadBase64: string; // ESC/POS
}

const RETENTION_MS = 24 * 60 * 60 * 1000;

export function createPrintQueue(dir = path.join(process.cwd(), 'data')) {
  const file = path.join(dir, 'print-jobs.json');
  fs.mkdirSync(dir, { recursive: true });

  const read = (): PrintJob[] => {
    try { return fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : []; }
    catch { return []; }
  };
  const write = (jobs: PrintJob[]) => {
    const now = Date.now();
    const kept = jobs.filter(j => j.status === 'pending' || now - Date.parse(j.printedAt ?? j.createdAt) < RETENTION_MS);
    const tmp = `${file}.${process.pid}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(kept), { mode: 0o600 });
    fs.renameSync(tmp, file);
  };

  const update = (id: string, patch: Partial<PrintJob>): PrintJob | null => {
    const jobs = read();
    const i = jobs.findIndex(j => j.id === id);
    if (i === -1) return null;
    jobs[i] = { ...jobs[i], ...patch };
    write(jobs);
    return jobs[i];
  };

  return {
    enqueue(orderNumber: string, payload: Buffer): PrintJob {
      const job: PrintJob = {
        id: randomUUID(), orderNumber, createdAt: new Date().toISOString(), status: 'pending',
        attempts: 0, lastError: null, lastAttemptAt: null, printedAt: null,
        payloadBase64: payload.toString('base64'),
      };
      write([...read(), job]);
      return job;
    },
    pending(): PrintJob[] {
      return read().filter(j => j.status === 'pending').sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    },
    all(): PrintJob[] {
      return read();
    },
    markPrinted(id: string) {
      return update(id, { status: 'printed', printedAt: new Date().toISOString(), lastError: null });
    },
    markFailed(id: string, error: string) {
      const j = read().find(x => x.id === id);
      return update(id, { attempts: (j?.attempts ?? 0) + 1, lastError: error.slice(0, 200), lastAttemptAt: new Date().toISOString() });
    },
    /** Nachdruck: erzeugt einen neuen Job mit demselben Bon. */
    reprint(id: string): PrintJob | null {
      const j = read().find(x => x.id === id);
      return j ? this.enqueue(j.orderNumber, Buffer.from(j.payloadBase64, 'base64')) : null;
    },
  };
}

export type PrintQueue = ReturnType<typeof createPrintQueue>;
