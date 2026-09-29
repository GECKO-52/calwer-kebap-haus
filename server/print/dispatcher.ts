import net from 'node:net';
import type { PrintQueue } from './queue';

/**
 * Direktdruck per TCP/9100 (Drucker im selben Netz wie der Server).
 * Wiederholt offene Jobs alle `intervalMs`, bis sie gedruckt sind – mit
 * begrenzter Parallelität 1 (Bons in Reihenfolge). Für Cloud-Hosting übernimmt
 * stattdessen die Abhol-API (Druck-Agent im Laden bzw. CloudPRNT/Server Direct Print).
 */
export function sendRaw(ip: string, port: number, data: Buffer, timeoutMs = 5000): Promise<void> {
  return new Promise((resolve, reject) => {
    const s = new net.Socket();
    let done = false;
    const finish = (err?: Error) => {
      if (done) return;
      done = true;
      s.destroy();
      err ? reject(err) : resolve();
    };
    s.setTimeout(timeoutMs, () => finish(new Error('Zeitüberschreitung')));
    s.once('error', e => finish(e));
    s.connect(port, ip, () => s.end(data, () => finish()));
  });
}

export function startDirectPrinting(queue: PrintQueue, opts: {
  ip: string; port?: number; intervalMs?: number; send?: typeof sendRaw; log?: (msg: string, meta?: object) => void;
}) {
  const port = opts.port ?? 9100;
  const send = opts.send ?? sendRaw;
  const log = opts.log ?? (() => {});
  let running = false;

  async function tick() {
    if (running) return;
    running = true;
    try {
      for (const job of queue.pending()) {
        try {
          await send(opts.ip, port, Buffer.from(job.payloadBase64, 'base64'));
          queue.markPrinted(job.id);
          log('Bon gedruckt', { orderNumber: job.orderNumber });
        } catch (e) {
          queue.markFailed(job.id, e instanceof Error ? e.message : String(e));
          log('Drucker nicht erreichbar – neuer Versuch folgt', { orderNumber: job.orderNumber });
          break; // Reihenfolge wahren, später erneut
        }
      }
    } finally {
      running = false;
    }
  }
  const timer = setInterval(tick, opts.intervalMs ?? 10_000);
  timer.unref?.();
  return { tick, stop: () => clearInterval(timer) };
}
