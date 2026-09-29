import type { Express, Response } from 'express';
import { createHash } from 'node:crypto';
import { z } from 'zod';
import { requireRole, type StaffAuthOptions } from '../admin/staff';
import { minUnitPrice, type CatalogProduct } from '../../shared/order-validation';
import type { PublicConfig } from '../../shared/settings';
import type { Address, DeliveryCheckResult } from '../delivery';

/**
 * Server-Tools für den Telefon-Agenten (ElevenLabs „Webhook“-Tools).
 * Am Telefon gibt es keinen Browser-Warenkorb – der Agent ruft diese Endpunkte.
 * - Auth: Header X-Voice-Token (als Secret im ElevenLabs-Tool hinterlegt)
 * - Preise rechnet ausschließlich der Server (Katalog), nie das Sprachmodell
 * - Bestellung läuft durch dieselbe Pipeline wie die Website (Prüfung, Bon)
 */
interface Deps {
  auth: StaffAuthOptions;
  loadProducts: () => Promise<any[]>;
  placeOrder: (body: unknown, res: Response) => Promise<unknown>;
  checkDelivery: (a: Address) => Promise<DeliveryCheckResult>;
  publicConfig: () => PublicConfig;
}

const norm = (s: string) =>
  s.toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss')
    .replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
const eur = (c: number) => (c / 100).toFixed(2).replace('.', ',') + ' €';

/** Stabile UUID aus der ElevenLabs-Gesprächs-ID → Doppelbestellungen im selben Anruf ausgeschlossen. */
export function uuidFrom(text: string): string {
  const h = createHash('sha256').update(text).digest('hex');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-8${h.slice(17, 20)}-${h.slice(20, 32)}`;
}

const toCatalog = (p: any): CatalogProduct => ({
  id: Number(p.id), name: p.name, basePrice: Number(p.basePrice),
  isAvailable: p.isAvailable !== false && p.isAvailable !== 0, variants: p.variants ?? null,
});

const PhoneOrderSchema = z.object({
  conversationId: z.string().min(4).max(200),
  customerName: z.string().trim().min(2).max(100),
  customerPhone: z.string().trim().min(6).max(25), // Anrufer-ID (system__caller_id) oder erfragte Rückrufnummer
  orderType: z.enum(['delivery', 'pickup']),
  deliveryStreet: z.string().trim().max(120).default(''),
  deliveryHouseNumber: z.string().trim().max(20).default(''),
  deliveryPostalCode: z.string().trim().max(5).default(''),
  deliveryCity: z.string().trim().max(80).default(''),
  deliveryNotes: z.string().trim().max(500).optional(),
  items: z.array(z.object({
    productId: z.number().int().positive(),
    quantity: z.number().int().min(1).max(20),
    variant: z.string().max(120).nullish(),
    extras: z.array(z.string().max(120)).max(20).optional(),
  })).min(1).max(30),
});

export function registerVoiceTools(app: Express, d: Deps) {
  const voice = requireRole(['voice', 'admin'], d.auth);

  app.post('/api/voice/tools/info', voice, (_req, res) => {
    const c = d.publicConfig();
    res.json({
      open: c.isOpen, orderingAvailable: c.orderingAvailable, deliveryAvailable: c.deliveryAvailable,
      nextOpenAt: c.nextOpenAt, minOrder: eur(c.minOrderCents), deliveryFee: eur(c.deliveryFeeCents),
      freeDeliveryFrom: c.freeDeliveryThresholdCents > 0 ? eur(c.freeDeliveryThresholdCents) : null,
      maxRouteKm: c.deliveryArea.maxRouteKm, eta: `${c.eta.minMinutes}–${c.eta.maxMinutes} Minuten`,
    });
  });

  app.post('/api/voice/tools/menu', voice, async (req, res) => {
    const q = norm(String(req.body?.query ?? ''));
    const words = q.split(' ').filter(Boolean);
    const products = (await d.loadProducts()).map(toCatalog).filter(p => p.isAvailable);
    const scored = products
      .map(p => ({ p, score: words.length ? words.filter(w => norm(p.name).includes(w)).length : 1 }))
      .filter(x => x.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 8);
    res.json({
      results: scored.map(({ p }) => ({
        productId: p.id, name: p.name, price: eur(p.basePrice),
        sizes: (p.variants ?? []).filter(v => !/^(mit|ohne)\s/i.test(v.name)).map(v => `${v.name}: ${eur(v.price)}`),
        options: (p.variants ?? []).filter(v => /^(mit|ohne)\s/i.test(v.name)).map(v => v.price ? `${v.name} (+${eur(v.price)})` : v.name),
      })),
    });
  });

  app.post('/api/voice/tools/check-delivery', voice, async (req, res) => {
    const a = req.body ?? {};
    res.json(await d.checkDelivery({ street: String(a.street ?? ''), houseNumber: String(a.houseNumber ?? ''), postalCode: String(a.postalCode ?? ''), city: String(a.city ?? '') }));
  });

  app.post('/api/voice/tools/order', voice, async (req, res) => {
    const parsed = PhoneOrderSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: 'Angaben unvollständig: ' + parsed.error.issues.map(i => i.path.join('.')).join(', '),
        code: 'INVALID_INPUT',
      });
    }
    const o = parsed.data;
    const catalog = new Map((await d.loadProducts()).map(p => [Number(p.id), toCatalog(p)]));
    const items = [];
    for (const it of o.items) {
      const p = catalog.get(it.productId);
      if (!p) return res.status(409).json({ error: `Produkt ${it.productId} gibt es nicht.`, code: 'PRODUCT_UNAVAILABLE' });
      // Preis vom Server aus dem Katalog – das Sprachmodell nennt nie selbst Preise
      items.push({ ...it, productName: p.name, priceAtOrder: minUnitPrice(p, it.variant, it.extras ?? []) });
    }
    return d.placeOrder({
      customerName: o.customerName,
      customerPhone: o.customerPhone,
      orderType: o.orderType,
      deliveryStreet: o.deliveryStreet,
      deliveryHouseNumber: o.deliveryHouseNumber,
      deliveryPostalCode: o.deliveryPostalCode,
      deliveryCity: o.deliveryCity,
      deliveryNotes: ['TELEFON-BESTELLUNG (KI)', o.deliveryNotes].filter(Boolean).join(' – '),
      paymentMethod: 'cash',
      idempotencyKey: uuidFrom(o.conversationId),
      items,
    }, res);
  });
}
