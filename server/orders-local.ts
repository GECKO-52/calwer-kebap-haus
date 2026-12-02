// Lokaler JSON-Fallback für Bestellungen wenn Supabase nicht verfügbar ist.
// Kein natives Binary nötig — pure Node.js fs-Operationen.
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import { BUSINESS } from '../shared/business';
import { resolveDataDir } from './_core/data-dir';
import { isStatusValidForOrderType, type OrderStatus } from '../shared/orderStatus';

const DATA_DIR = resolveDataDir();
if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });

const ORDERS_FILE = path.join(DATA_DIR, 'orders.json');
const ITEMS_FILE = path.join(DATA_DIR, 'order_items.json');

export type LocalOrder = {
  id: number;
  orderNumber: string;
  status: string;
  /** P0 Order Type Integrity (2026-11-15): vorher nirgends persistiert — siehe createOrder(). */
  orderType: 'delivery' | 'pickup';
  customerName: string;
  customerEmail: string | null;
  customerPhone: string;
  deliveryStreet: string;
  deliveryHouseNumber: string;
  deliveryFloor: string | null;
  deliveryPostalCode: string;
  deliveryCity: string;
  deliveryNotes: string | null;
  subtotal: number;
  deliveryFee: number;
  discount: number;
  total: number;
  paymentMethod: string;
  paymentStatus: string;
  /** Von Küche/Admin beim Annehmen gesetzt (ISO-Timestamp), nicht vom Kunden erfunden. */
  expectedReadyAt: string | null;
  /** Herkunft: Website oder Telefon-Agent */
  source?: 'web' | 'phone';
  /** Kryptographisch zufälliger Besitznachweis für öffentliches Order-Tracking (P0-1). Niemals PII, niemals erratbar. */
  trackingToken: string;
  /** Separater Besitznachweis nur für den QR-Scan-Flow (Fahrer) — bewusst getrennt vom trackingToken,
   *  damit ein geleakter Tracking-Link allein keine Statusänderung erlaubt (P0-1 / P0-2b). */
  scanToken: string;
  createdAt: string;
  updatedAt: string;
};

export type LocalOrderItem = {
  id: number;
  orderId: number;
  productId: number;
  productName: string;
  variant: string | null;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  extras: string[] | null;
  createdAt: string;
};

function readOrders(): LocalOrder[] {
  try {
    if (!fs.existsSync(ORDERS_FILE)) return [];
    return JSON.parse(fs.readFileSync(ORDERS_FILE, 'utf8'));
  } catch {
    return [];
  }
}

function writeOrders(orders: LocalOrder[]): void {
  fs.writeFileSync(ORDERS_FILE, JSON.stringify(orders, null, 2));
}

function readItems(): LocalOrderItem[] {
  try {
    if (!fs.existsSync(ITEMS_FILE)) return [];
    return JSON.parse(fs.readFileSync(ITEMS_FILE, 'utf8'));
  } catch {
    return [];
  }
}

function writeItems(items: LocalOrderItem[]): void {
  fs.writeFileSync(ITEMS_FILE, JSON.stringify(items, null, 2));
}

export function getAllOrders(): LocalOrder[] {
  return readOrders().sort((a, b) => b.id - a.id);
}

export function getOrderById(id: number): LocalOrder | null {
  return readOrders().find(o => o.id === id) ?? null;
}

/** Nur für öffentliches Tracking (P0-1). Order-Nummer/ID sind dafür NICHT ausreichend — nur der Token. */
export function getOrderByTrackingToken(token: string): LocalOrder | null {
  if (!token) return null;
  return readOrders().find(o => o.trackingToken === token) ?? null;
}

/** Nur für den QR-Scan-Flow (Fahrer, P0-2b). Bewusst getrennt von trackingToken. */
export function getOrderByScanToken(token: string): LocalOrder | null {
  if (!token) return null;
  return readOrders().find(o => o.scanToken === token) ?? null;
}

export type PublicTrackingResponse = {
  orderNumber: string;
  status: string;
  orderType: 'delivery' | 'pickup';
  expectedReadyAt: string | null;
  total: number;
  paymentMethod: string;
  paymentStatus: string;
  createdAt: string;
  items: {
    id: number;
    productName: string;
    quantity: number;
    unitPrice: number;
    variant: string | null;
    extras: string[] | null;
  }[];
};

/** Explizite Allow-List — niemals das volle Order-Objekt an öffentliche Clients serialisieren (P0-1). */
export function toPublicTrackingResponse(order: LocalOrder, items: LocalOrderItem[]): PublicTrackingResponse {
  return {
    orderNumber: order.orderNumber,
    status: order.status,
    orderType: order.orderType,
    expectedReadyAt: order.expectedReadyAt,
    total: order.total,
    paymentMethod: order.paymentMethod,
    paymentStatus: order.paymentStatus,
    createdAt: order.createdAt,
    items: items.map(i => ({
      id: i.id,
      productName: i.productName,
      quantity: i.quantity,
      unitPrice: i.unitPrice,
      variant: i.variant,
      extras: i.extras,
    })),
  };
}

export function getOrderItems(orderIds: number[]): LocalOrderItem[] {
  if (orderIds.length === 0) return [];
  const set = new Set(orderIds);
  return readItems().filter(i => set.has(i.orderId));
}

export type CreateOrderInput = {
  customerName: string;
  customerEmail?: string;
  customerPhone: string;
  orderType?: 'delivery' | 'pickup';
  deliveryStreet: string;
  deliveryHouseNumber: string;
  deliveryFloor?: string;
  deliveryPostalCode: string;
  deliveryCity: string;
  deliveryNotes?: string;
  paymentMethod: 'cash' | 'paypal';
  items: {
    productId: number;
    productName: string;
    quantity: number;
    priceAtOrder: number;
    variant?: string | null;
    extras?: string[];
  }[];
  totalAmount: number;
  deliveryFee?: number;
  source?: 'web' | 'phone';
  expectedReadyAt?: string | null;
};

export function createOrder(
  input: CreateOrderInput,
  opts: { test?: boolean } = {},
): { orderId: number; orderNumber: string; trackingToken: string } {
  const orders = readOrders();
  const items = readItems();
  const now = new Date().toISOString();

  const orderId = (orders.reduce((max, o) => Math.max(max, o.id), 0)) + 1;
  // Testbestellungen sind am Präfix erkennbar und im Admin standardmäßig ausgeblendet.
  const orderNumber = `${opts.test ? 'TEST-' : ''}ORD-${orderId}`;
  const fee = input.deliveryFee ?? BUSINESS.DELIVERY_FEE_CENTS;
  // 16 Byte Zufall (128 Bit) — nicht erratbar, im Gegensatz zur sequenziellen orderNumber (P0-1).
  const trackingToken = crypto.randomBytes(16).toString('hex');
  const scanToken = crypto.randomBytes(16).toString('hex');

  const newOrder: LocalOrder = {
    id: orderId,
    orderNumber,
    status: 'pending',
    // P0 Order Type Integrity: das hier war der Punkt, an dem `orderType` bisher
    // komplett verloren ging — `input.orderType` existierte längst (aus der validierten
    // Anfrage), wurde aber nie auf das gespeicherte Order-Objekt geschrieben. Der
    // `?? 'delivery'`-Fallback greift NUR für diese interne Funktion (z.B. bestehende
    // Unit-Tests, die createOrder() direkt ohne orderType aufrufen); der echte
    // Customer-Pfad (placeOrder → OrderInputSchema) verlangt orderType inzwischen
    // verpflichtend (kein Zod-Default mehr) und liefert es hier immer explizit.
    orderType: input.orderType ?? 'delivery',
    trackingToken,
    scanToken,
    customerName: input.customerName,
    customerEmail: input.customerEmail ?? null,
    customerPhone: input.customerPhone,
    deliveryStreet: input.deliveryStreet,
    deliveryHouseNumber: input.deliveryHouseNumber,
    deliveryFloor: input.deliveryFloor ?? null,
    deliveryPostalCode: input.deliveryPostalCode,
    deliveryCity: input.deliveryCity,
    deliveryNotes: input.deliveryNotes ?? null,
    subtotal: input.totalAmount,
    deliveryFee: fee,
    discount: 0,
    total: input.totalAmount + fee,
    paymentMethod: input.paymentMethod,
    paymentStatus: 'pending',
    source: input.source ?? 'web',
    expectedReadyAt: input.expectedReadyAt ?? null,
    createdAt: now,
    updatedAt: now,
  };

  const nextItemId = (items.reduce((max, i) => Math.max(max, i.id), 0)) + 1;
  const newItems: LocalOrderItem[] = input.items.map((item, idx) => ({
    id: nextItemId + idx,
    orderId,
    productId: item.productId,
    productName: item.productName,
    variant: item.variant ?? null,
    quantity: item.quantity,
    unitPrice: item.priceAtOrder,
    totalPrice: item.priceAtOrder * item.quantity,
    extras: item.extras && item.extras.length > 0 ? item.extras : null,
    createdAt: now,
  }));

  writeOrders([...orders, newOrder]);
  writeItems([...items, ...newItems]);

  return { orderId, orderNumber, trackingToken };
}

export type UpdateOrderStatusResult =
  | { ok: true }
  | { ok: false; reason: 'not_found' }
  | { ok: false; reason: 'invalid_status' }
  | { ok: false; reason: 'invalid_transition' };

/**
 * P0 Driver Handoff & Navigation Contract (2026-11-15): für 'delivering'/'delivered'
 * erlaubte Vorgänger-Status, NUR geprüft wenn der Aufrufer `requireSequence: true`
 * setzt (siehe unten). Default bleibt bewusst permissiv — Admin-Dropdown und die
 * bestehenden, bereits grün laufenden Tests (orderTrustBoundary, loyaltyTrustBoundary)
 * springen teils absichtlich direkt z.B. von 'pending' zu 'delivered', um nur den
 * Payment-/Loyalty-Seiteneffekt zu prüfen — das bleibt unverändert erlaubt. Die neue
 * Fahrer-App (FAHRT STARTEN / ZUGESTELLT) fordert die Sequenzprüfung explizit an.
 */
const DELIVERY_SEQUENCE_PREDECESSORS: Record<string, readonly string[]> = {
  delivering: ['pending', 'confirmed', 'preparing', 'ready', 'delivering'],
  delivered: ['delivering', 'delivered'],
};

/**
 * P0 Order Type Integrity (2026-11-15): lehnt jetzt Status/orderType-Kombinationen ab,
 * die für diese Order gar nicht existieren (z.B. 'delivering' auf einer Pickup-Order,
 * 'picked_up' auf einer Delivery-Order) — siehe shared/orderStatus.ts
 * isStatusValidForOrderType(). Verhindert strukturell, dass eine Order jemals in den
 * Workflow der falschen Fulfillment-Art rutscht.
 *
 * `expectedReadyAt` ist optional und getrennt von `status`: Küche/Admin setzen es beim
 * Annehmen (siehe PATCH /api/orders/:id/status), es beeinflusst aber nie paymentStatus.
 */
export function updateOrderStatus(
  orderId: number,
  status: string,
  extra: { expectedReadyAt?: string | null; requireSequence?: boolean } = {},
): UpdateOrderStatusResult {
  const orders = readOrders();
  const idx = orders.findIndex(o => o.id === orderId);
  if (idx === -1) return { ok: false, reason: 'not_found' };
  const order = orders[idx];
  if (!isStatusValidForOrderType(status, order.orderType)) {
    return { ok: false, reason: 'invalid_status' };
  }
  if (extra.requireSequence) {
    const allowedPredecessors = DELIVERY_SEQUENCE_PREDECESSORS[status];
    if (allowedPredecessors && !allowedPredecessors.includes(order.status)) {
      return { ok: false, reason: 'invalid_transition' };
    }
  }
  order.status = status;
  if (extra.expectedReadyAt !== undefined) order.expectedReadyAt = extra.expectedReadyAt;
  // Zahlungsstatus ist serverseitige Entscheidung, nie clientseitig gesetzt: Barzahlung
  // gilt erst bei Zustellung als bezahlt. Mission-Vorgabe (P0 Order Type + Pickup
  // Workflow, Punkt 10): PaymentStatus und Fulfillment-Status bleiben getrennte
  // Wahrheiten — bewusst KEINE analoge "picked_up → paid"-Regel hier, keine neue
  // Payment-Logik in diesem Auftrag.
  if (status === 'delivered' && order.paymentMethod === 'cash') {
    order.paymentStatus = 'paid';
  }
  order.updatedAt = new Date().toISOString();
  writeOrders(orders);
  return { ok: true };
}

const SCAN_DELIVERING_ELIGIBLE: readonly string[] = ['pending', 'confirmed', 'preparing'];

/**
 * Minimal-Disclosure-Lesezugriff für den QR-Scan-Redirect: keine PII.
 * Lookup ausschließlich über den unerratbaren scanToken (P0-1/P0-2b) — eine numerische
 * Order-ID allein ist kein Berechtigungsnachweis und wird hier bewusst nicht akzeptiert,
 * auch nicht als Fallback. Die ID wird NUR zurückgegeben, nachdem der Token bereits
 * geprüft wurde — Kenntnis der ID allein gewährt keinen weiteren Zugriff, da
 * /api/orders/track/:id ausschließlich per Staff-Token funktioniert.
 */
export function getScanStatusByToken(token: string): { id: number; status: string } | null {
  const order = getOrderByScanToken(token);
  if (!order) return null;
  return { id: order.id, status: order.status };
}

/**
 * Gleiche Transition wie bisher im Client, jetzt serverseitig, PII-frei und token-gebunden.
 * P0 Order Type + Pickup Workflow: Pickup-Orders haben keinen Fahrer und keinen
 * Fahrer-Scan — ein Scan auf einer Pickup-Order ist daher ein No-Op (Status bleibt
 * unverändert), nie ein Rutsch in 'delivering'.
 */
export function transitionToDeliveringByToken(token: string): { id: number; status: string } | null {
  const order = getOrderByScanToken(token);
  if (!order) return null;
  if (order.orderType === 'delivery' && SCAN_DELIVERING_ELIGIBLE.includes(order.status)) {
    updateOrderStatus(order.id, 'delivering');
    return { id: order.id, status: 'delivering' };
  }
  return { id: order.id, status: order.status };
}
