#!/usr/bin/env node
/**
 * Druck-Agent für den Laden (Mini-PC, Raspberry Pi, alter Laptop).
 * Holt offene Küchenbons vom Server und schickt sie an den Bondrucker im WLAN.
 * Nur ausgehende HTTPS-Verbindungen nötig – keine Portfreigabe im Router.
 *
 *   SERVER_URL=https://calwer-kebap.de PRINTER_API_TOKEN=… PRINTER_IP=192.168.1.50 node scripts/print-agent.mjs
 *
 * Läuft dauerhaft (z. B. als systemd-Dienst oder launchd), wiederholt bei Fehlern.
 */
import net from 'node:net';

const SERVER = (process.env.SERVER_URL ?? 'http://localhost:3001').replace(/\/$/, '');
const TOKEN = process.env.PRINTER_API_TOKEN;
const IP = process.env.PRINTER_IP;
const PORT = Number(process.env.PRINTER_PORT ?? 9100);
const INTERVAL = Number(process.env.POLL_MS ?? 3000);

if (!TOKEN || !IP) {
  console.error('PRINTER_API_TOKEN und PRINTER_IP müssen gesetzt sein.');
  process.exit(1);
}

const send = (data) => new Promise((resolve, reject) => {
  const s = new net.Socket();
  s.setTimeout(5000, () => { s.destroy(); reject(new Error('Drucker-Timeout')); });
  s.once('error', (e) => { s.destroy(); reject(e); });
  s.connect(PORT, IP, () => s.end(data, resolve));
});

const api = (path, init = {}) =>
  fetch(`${SERVER}${path}`, { ...init, headers: { 'X-Printer-Token': TOKEN, 'Content-Type': 'application/json', ...init.headers } });

let lastOk = 0;
async function tick() {
  try {
    const res = await api('/api/print/jobs');
    if (!res.ok) throw new Error(`Server ${res.status}`);
    for (const job of await res.json()) {
      try {
        await send(Buffer.from(job.payloadBase64, 'base64'));
        await api(`/api/print/jobs/${job.id}/ack`, { method: 'POST' });
        console.log(new Date().toISOString(), 'gedruckt', job.orderNumber);
      } catch (e) {
        await api(`/api/print/jobs/${job.id}/fail`, { method: 'POST', body: JSON.stringify({ error: String(e.message ?? e) }) }).catch(() => {});
        console.error(new Date().toISOString(), 'Druck fehlgeschlagen', job.orderNumber, e.message ?? e);
        break; // Reihenfolge wahren
      }
    }
    lastOk = Date.now();
  } catch (e) {
    if (Date.now() - lastOk > 60_000) console.error(new Date().toISOString(), 'Server nicht erreichbar:', e.message ?? e);
  } finally {
    setTimeout(tick, INTERVAL);
  }
}
console.log(`Druck-Agent läuft: ${SERVER} → ${IP}:${PORT}`);
tick();
