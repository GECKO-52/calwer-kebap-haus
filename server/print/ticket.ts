/**
 * Küchenbon im ESC/POS-Format (Epson/Star/Generic 80 mm).
 * - Zeichensatz CP858 (Westeuropa inkl. €): Döner, Käse, Ø 30 cm drucken korrekt
 * - Uhrzeit immer Europe/Berlin (Server kann in UTC laufen)
 * - Spaltenbreite konfigurierbar (80 mm = 48, 58 mm = 32), lange Zeilen umbrechen
 */
export interface TicketData {
  orderNumber: string;
  createdAt: string; // ISO
  orderType: 'delivery' | 'pickup';
  customerName: string;
  customerPhone?: string;
  deliveryStreet?: string;
  deliveryHouseNumber?: string;
  deliveryFloor?: string;
  deliveryPostalCode?: string;
  deliveryCity?: string;
  deliveryNotes?: string;
  paymentMethod: string;
  subtotal: number;
  deliveryFee: number;
  total: number;
  distanceNote?: string; // z. B. "6,4 km" oder "Entfernung ungeprüft"
  items: { quantity: number; productName: string; variant?: string | null; extras?: string[] | null }[];
}

const ESC = 0x1b, GS = 0x1d;
const CMD = {
  INIT: [ESC, 0x40],
  CODEPAGE_CP858: [ESC, 0x74, 19],
  BOLD_ON: [ESC, 0x45, 1], BOLD_OFF: [ESC, 0x45, 0],
  BIG: [GS, 0x21, 0x11], NORMAL: [GS, 0x21, 0x00],
  CENTER: [ESC, 0x61, 1], LEFT: [ESC, 0x61, 0],
  FEED_CUT: [GS, 0x56, 0x42, 0x03],
};

/** Unicode → CP858. Unbekannte Zeichen werden zu '?' statt Datenmüll. */
const CP858: Record<string, number> = {
  'Ç': 0x80, 'ü': 0x81, 'é': 0x82, 'â': 0x83, 'ä': 0x84, 'à': 0x85, 'å': 0x86, 'ç': 0x87,
  'ê': 0x88, 'ë': 0x89, 'è': 0x8a, 'ï': 0x8b, 'î': 0x8c, 'ì': 0x8d, 'Ä': 0x8e, 'Å': 0x8f,
  'É': 0x90, 'æ': 0x91, 'Æ': 0x92, 'ô': 0x93, 'ö': 0x94, 'ò': 0x95, 'û': 0x96, 'ù': 0x97,
  'ÿ': 0x98, 'Ö': 0x99, 'Ü': 0x9a, 'ø': 0x9b, '£': 0x9c, 'Ø': 0x9d, 'á': 0xa0, 'í': 0xa1,
  'ó': 0xa2, 'ú': 0xa3, 'ñ': 0xa4, 'Ñ': 0xa5, '°': 0xf8, 'ß': 0xe1, '€': 0xd5, '·': 0xfa,
  // Türkische Buchstaben (Namen/Adressen) auf nächstliegende ASCII-Form
  'ş': 0x73, 'Ş': 0x53, 'ğ': 0x67, 'Ğ': 0x47, 'ı': 0x69, 'İ': 0x49,
};
const ASCII_FALLBACK: Record<string, string> = { '–': '-', '—': '-', '„': '"', '“': '"', '”': '"', '‚': "'", '’': "'", '…': '...', '×': 'x' };

export function encodeCp858(text: string): number[] {
  const out: number[] = [];
  for (const ch of text.normalize('NFC')) {
    const code = ch.codePointAt(0)!;
    if (code >= 0x20 && code < 0x7f) out.push(code);
    else if (CP858[ch] !== undefined) out.push(CP858[ch]);
    else if (ASCII_FALLBACK[ch]) out.push(...Array.from(ASCII_FALLBACK[ch], c => c.charCodeAt(0)));
    else if (ch === '\n') out.push(0x0a);
    else out.push(0x3f);
  }
  return out;
}

/** Wortweiser Umbruch auf `width` Spalten, Folgezeilen mit `indent` eingerückt. */
export function wrap(text: string, width: number, indent = ''): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let cur = '';
  for (const w of words) {
    const prefix = lines.length ? indent : '';
    if ((prefix + cur + (cur ? ' ' : '') + w).length > width && cur) {
      lines.push(prefix + cur);
      cur = w;
    } else cur += (cur ? ' ' : '') + w;
  }
  if (cur) lines.push((lines.length ? indent : '') + cur);
  return lines.length ? lines : [''];
}

const eur = (c: number) => (c / 100).toFixed(2).replace('.', ',') + ' €';
const PAYMENT: Record<string, string> = { cash: 'BAR bei Übergabe', paypal: 'PayPal', card: 'Karte' };

/** Bon als Byte-Array. Reine Funktion → testbar ohne Drucker. */
export function buildTicket(t: TicketData, columns = 48): Buffer {
  const bytes: number[] = [];
  const raw = (...c: number[][]) => c.forEach(x => bytes.push(...x));
  const ln = (s = '') => { bytes.push(...encodeCp858(s), 0x0a); };
  const lines = (s: string, indent = '') => wrap(s, columns, indent).forEach(l => ln(l));
  const sep = (ch = '-') => ln(ch.repeat(columns));
  const lr = (l: string, r: string) => ln(l + ' '.repeat(Math.max(1, columns - l.length - r.length)) + r);

  const when = new Date(t.createdAt).toLocaleString('de-DE', {
    timeZone: 'Europe/Berlin', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit',
  });

  raw(CMD.INIT, CMD.CODEPAGE_CP858, CMD.CENTER, CMD.BIG, CMD.BOLD_ON);
  ln(t.orderType === 'delivery' ? 'LIEFERUNG' : 'ABHOLUNG');
  ln(t.orderNumber);
  raw(CMD.NORMAL, CMD.BOLD_OFF);
  ln(when);
  raw(CMD.LEFT);
  sep('=');

  for (const it of t.items) {
    raw(CMD.BOLD_ON);
    lines(`${it.quantity}x ${it.productName}`, '   ');
    raw(CMD.BOLD_OFF);
    if (it.variant) lines(`   ${it.variant}`, '   ');
    for (const e of it.extras ?? []) lines(`   + ${e}`, '     ');
  }
  sep('=');

  lr('Zwischensumme', eur(t.subtotal));
  if (t.orderType === 'delivery') lr('Liefergebühr', eur(t.deliveryFee));
  raw(CMD.BOLD_ON);
  lr('GESAMT', eur(t.total));
  raw(CMD.BOLD_OFF);
  ln(`Zahlung: ${PAYMENT[t.paymentMethod] ?? t.paymentMethod}`);
  sep();

  raw(CMD.BOLD_ON);
  lines(t.customerName);
  raw(CMD.BOLD_OFF);
  if (t.orderType === 'delivery') {
    lines(`${t.deliveryStreet ?? ''} ${t.deliveryHouseNumber ?? ''}`.trim());
    if (t.deliveryFloor) lines(`Etage/Zusatz: ${t.deliveryFloor}`);
    lines(`${t.deliveryPostalCode ?? ''} ${t.deliveryCity ?? ''}`.trim());
    if (t.distanceNote) ln(`Entfernung: ${t.distanceNote}`);
  }
  if (t.customerPhone) ln(`Tel: ${t.customerPhone}`);
  if (t.deliveryNotes) {
    sep();
    raw(CMD.BOLD_ON);
    lines(`NOTIZ: ${t.deliveryNotes}`, '       ');
    raw(CMD.BOLD_OFF);
  }
  ln();
  raw(CMD.FEED_CUT);
  return Buffer.from(bytes);
}
