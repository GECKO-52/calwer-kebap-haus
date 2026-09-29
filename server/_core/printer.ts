import net from "net";
import pino from "pino";
import { BUSINESS } from "../../shared/business";

const logger = pino({ level: process.env.LOG_LEVEL ?? "info" });

// ESC/POS control bytes
const ESC = 0x1b;
const GS = 0x1d;

const CMD = {
  INIT: Buffer.from([ESC, 0x40]),
  BOLD_ON: Buffer.from([ESC, 0x45, 0x01]),
  BOLD_OFF: Buffer.from([ESC, 0x45, 0x00]),
  DOUBLE_SIZE: Buffer.from([GS, 0x21, 0x11]),
  NORMAL_SIZE: Buffer.from([GS, 0x21, 0x00]),
  ALIGN_CENTER: Buffer.from([ESC, 0x61, 0x01]),
  ALIGN_LEFT: Buffer.from([ESC, 0x61, 0x00]),
  CUT: Buffer.from([GS, 0x56, 0x42, 0x00]),
  LF: Buffer.from([0x0a]),
};

export interface KitchenTicketData {
  orderNumber: string;
  orderType: "delivery" | "pickup";
  customerName: string;
  customerPhone?: string;
  deliveryStreet?: string;
  deliveryHouseNumber?: string;
  deliveryPostalCode?: string;
  deliveryCity?: string;
  paymentMethod: string;
  totalAmount: number;
  items: Array<{
    quantity: number;
    productName: string;
    variant?: string;
    extras?: string[];
    notes?: string;
  }>;
  notes?: string;
}

function line(text = ""): Buffer {
  return Buffer.concat([Buffer.from(text, "utf8"), CMD.LF]);
}

function separator(char = "-", width = 32): Buffer {
  return line(char.repeat(width));
}

function buildTicket(order: KitchenTicketData): Buffer {
  const now = new Date();
  const time = now.toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" });
  const date = now.toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit", year: "numeric" });

  const chunks: Buffer[] = [
    CMD.INIT,
    CMD.LF,
    CMD.ALIGN_CENTER,
    CMD.DOUBLE_SIZE,
    CMD.BOLD_ON,
    line("CALWER KEBAP HAUS"),
    CMD.NORMAL_SIZE,
    CMD.BOLD_OFF,
    line(`${date}  ${time}`),
    CMD.LF,
    CMD.ALIGN_LEFT,
    separator("="),
    CMD.BOLD_ON,
    line(`BESTELLUNG: ${order.orderNumber}`),
    CMD.BOLD_OFF,
    line(order.orderType === "delivery" ? ">>> LIEFERUNG <<<" : ">>> ABHOLUNG <<<"),
    separator("-"),
    CMD.BOLD_ON,
    line(`Kunde: ${order.customerName}`),
    CMD.BOLD_OFF,
  ];

  if (order.orderType === "delivery" && order.deliveryStreet) {
    chunks.push(
      line(`${order.deliveryStreet} ${order.deliveryHouseNumber ?? ""}`),
      line(`${order.deliveryPostalCode ?? ""} ${order.deliveryCity ?? ""}`),
    );
  }

  if (order.customerPhone) {
    chunks.push(line(`Tel: ${order.customerPhone}`));
  }

  chunks.push(separator("="));
  chunks.push(CMD.BOLD_ON, line("ARTIKEL:"), CMD.BOLD_OFF);
  chunks.push(separator("-"));

  for (const item of order.items) {
    chunks.push(CMD.BOLD_ON, line(`${item.quantity}x  ${item.productName}`), CMD.BOLD_OFF);
    if (item.variant) chunks.push(line(`    Variante: ${item.variant}`));
    if (item.extras?.length) chunks.push(line(`    + ${item.extras.join(", ")}`));
    if (item.notes) chunks.push(line(`    Notiz: ${item.notes}`));
  }

  chunks.push(separator("="));

  const total = (order.totalAmount / 100).toFixed(2);
  chunks.push(CMD.BOLD_ON, line(`GESAMT: ${total} EUR`), CMD.BOLD_OFF);
  chunks.push(line(`Zahlung: ${order.paymentMethod === "cash" ? "Barzahlung" : "Karte"}`));

  if (order.notes) {
    chunks.push(separator("-"), line(`NOTIZ: ${order.notes}`));
  }

  chunks.push(separator("="), CMD.LF, CMD.LF, CMD.LF, CMD.CUT);

  return Buffer.concat(chunks);
}

export function printKitchenTicket(order: KitchenTicketData): void {
  const ip = process.env.PRINTER_IP;
  const port = parseInt(process.env.PRINTER_PORT ?? "9100", 10);

  if (!ip) {
    logger.debug("PRINTER_IP not set — skipping kitchen print");
    return;
  }

  const ticket = buildTicket(order);
  const socket = new net.Socket();

  socket.setTimeout(5000);

  socket.connect(port, ip, () => {
    socket.write(ticket, () => {
      socket.end();
      logger.info({ orderNumber: order.orderNumber }, "Kitchen ticket printed");
    });
  });

  socket.on("timeout", () => {
    logger.warn({ ip, port }, "Printer connection timed out");
    socket.destroy();
  });

  socket.on("error", (err) => {
    logger.warn({ err, ip, port }, "Printer error — order saved, print failed");
    socket.destroy();
  });
}
