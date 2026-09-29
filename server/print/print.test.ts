import { afterEach, describe, expect, it } from 'vitest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import net from 'node:net';
import { buildTicket, encodeCp858, wrap, type TicketData } from './ticket';
import { createPrintQueue } from './queue';
import { sendRaw, startDirectPrinting } from './dispatcher';

const ticket: TicketData = {
  orderNumber: 'ORD-42', createdAt: '2026-09-29T17:05:00Z', orderType: 'delivery',
  customerName: 'Ayşe Müller', customerPhone: '+49 7051 1234', deliveryStreet: 'Lederstraße',
  deliveryHouseNumber: '12', deliveryPostalCode: '75365', deliveryCity: 'Calw', deliveryNotes: 'Klingel defekt',
  paymentMethod: 'cash', subtotal: 1800, deliveryFee: 200, total: 2000, distanceNote: '3,2 km',
  items: [{ quantity: 2, productName: 'Döner', variant: null, extras: ['mit Käse', 'ohne Zwiebeln'] },
          { quantity: 1, productName: 'Pizza Margherita', variant: 'Ø 30cm', extras: null }],
};

describe('Bon', () => {
  it('Umlaute, ß, Ø und € in CP858', () => {
    expect(encodeCp858('äöüÄÖÜß€Ø')).toEqual([0x84, 0x94, 0x81, 0x8e, 0x99, 0x9a, 0xe1, 0xd5, 0x9d]);
    expect(encodeCp858('Ayşe')).toEqual([...Buffer.from('Ayse')]);
    expect(encodeCp858('😀')).toEqual([0x3f]);
  });
  it('Zeitzone Berlin, Codepage gesetzt, Summen + Entfernung auf dem Bon', () => {
    const b = buildTicket(ticket);
    const txt = Buffer.from(b).toString('latin1');
    expect(b.subarray(0, 5)).toEqual(Buffer.from([0x1b, 0x40, 0x1b, 0x74, 19]));
    expect(txt).toContain('29.09., 19:05'); // 17:05 UTC = 19:05 Berlin
    expect(txt).toContain('GESAMT');
    expect(txt).toContain('3,2 km');
    expect(b.subarray(-4)).toEqual(Buffer.from([0x1d, 0x56, 0x42, 0x03]));
  });
  it('Umbruch hält die Spaltenbreite ein', () => {
    for (const l of wrap('mit Thunfisch, mit Oliven, mit Paprika, mit Mais, mit Zwiebeln, mit Ei', 32, '   ')) {
      expect(l.length).toBeLessThanOrEqual(32);
    }
  });
});

describe('Warteschlange + Direktdruck', () => {
  const dirs: string[] = [];
  const tmp = () => { const d = fs.mkdtempSync(path.join(os.tmpdir(), 'ck-print-')); dirs.push(d); return d; };
  afterEach(() => dirs.splice(0).forEach(d => fs.rmSync(d, { recursive: true, force: true })));

  it('Drucker aus → Job bleibt offen; Drucker an → gedruckt, Reihenfolge bleibt', async () => {
    const q = createPrintQueue(tmp());
    q.enqueue('ORD-1', Buffer.from('A'));
    q.enqueue('ORD-2', Buffer.from('B'));
    let online = false;
    const sent: string[] = [];
    const p = startDirectPrinting(q, {
      ip: '127.0.0.1', intervalMs: 60_000,
      send: async (_ip, _port, data) => { if (!online) throw new Error('offline'); sent.push(data.toString()); },
    });
    await p.tick();
    expect(q.pending().map(j => j.orderNumber)).toEqual(['ORD-1', 'ORD-2']);
    expect(q.pending()[0].attempts).toBe(1);
    online = true;
    await p.tick();
    p.stop();
    expect(sent).toEqual(['A', 'B']);
    expect(q.pending()).toHaveLength(0);
  });

  it('überlebt Neustart (Datei) und Nachdruck erzeugt neuen Job', () => {
    const d = tmp();
    const j = createPrintQueue(d).enqueue('ORD-7', Buffer.from('X'));
    const q2 = createPrintQueue(d);
    expect(q2.pending()).toHaveLength(1);
    q2.markPrinted(j.id);
    expect(q2.reprint(j.id)?.orderNumber).toBe('ORD-7');
    expect(q2.pending()).toHaveLength(1);
  });

  it('echter TCP-Versand an Test-Drucker (Port 9100-Protokoll)', async () => {
    const received: Buffer[] = [];
    const srv = net.createServer(sock => sock.on('data', d => received.push(d)));
    await new Promise<void>(r => srv.listen(0, '127.0.0.1', r));
    const port = (srv.address() as net.AddressInfo).port;
    await sendRaw('127.0.0.1', port, buildTicket(ticket));
    await new Promise(r => setTimeout(r, 50));
    srv.close();
    expect(Buffer.concat(received).equals(buildTicket(ticket))).toBe(true);
  });

  it('nicht erreichbarer Drucker → Fehler statt Hängen', async () => {
    await expect(sendRaw('127.0.0.1', 1, Buffer.from('x'), 1000)).rejects.toBeTruthy();
  });
});
