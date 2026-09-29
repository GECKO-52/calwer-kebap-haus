// Lokaler JSON-Fallback für Bestellungen wenn Supabase nicht verfügbar ist.
// Kein natives Binary nötig — pure Node.js fs-Operationen.
import path from 'path';
import fs from 'fs';
import { BUSINESS } from '../shared/business';

const DATA_DIR = path.join(process.cwd(), 'data');
if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });

const ORDERS_FILE = path.join(DATA_DIR, 'orders.json');
const ITEMS_FILE = path.join(DATA_DIR, 'order_items.json');

export type LocalOrder = {
  id: number;
  orderNumber: string;
  status: string;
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
  /** Herkunft: Website oder Telefon-Agent */
  source?: 'web' | 'phone';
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

export function getOrderByNumber(orderNumber: string): LocalOrder | null {
  return readOrders().find(o => o.orderNumber === orderNumber) ?? null;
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
};

export function createOrder(
  input: CreateOrderInput,
  opts: { test?: boolean } = {},
): { orderId: number; orderNumber: string } {
  const orders = readOrders();
  const items = readItems();
  const now = new Date().toISOString();

  const orderId = (orders.reduce((max, o) => Math.max(max, o.id), 0)) + 1;
  // Testbestellungen sind am Präfix erkennbar und im Admin standardmäßig ausgeblendet.
  const orderNumber = `${opts.test ? 'TEST-' : ''}ORD-${orderId}`;
  const fee = input.deliveryFee ?? BUSINESS.DELIVERY_FEE_CENTS;

  const newOrder: LocalOrder = {
    id: orderId,
    orderNumber,
    status: 'pending',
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

  return { orderId, orderNumber };
}

export function updateOrderStatus(orderId: number, status: string): boolean {
  const orders = readOrders();
  const idx = orders.findIndex(o => o.id === orderId);
  if (idx === -1) return false;
  orders[idx].status = status;
  orders[idx].updatedAt = new Date().toISOString();
  writeOrders(orders);
  return true;
}
