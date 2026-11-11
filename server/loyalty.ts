// Server-autoritative Loyalty-Orchestrierung (P0-4, 2026-11-10).
// Einziger Ort, der XP tatsächlich vergibt: Event (Order → delivered) → Eligibility
// (erste Order? Telefon-Order?) → Identity (phoneHash aus der Order selbst, nicht
// vom Client behauptet) → Rule (XP_REASONS) → Reward → Ledger Entry.
import pino from 'pino';
import { getAllOrders, type LocalOrder } from './orders-local';
import { hashPhone, XP_REASONS, tierForXp, type XpReason, EASTER_EGGS } from './_core/gamification';
import { localGamificationGet, localGamificationUpsert } from './gamification-local';
import { appendIfNew, getBalance, hasIdempotencyKey } from './loyalty-ledger';
import { getStampsProgress, redeemStampCard } from '../shared/stampCard';

const logger = pino({ level: process.env.LOG_LEVEL ?? 'info' });

function logSummary(phoneHash: string) {
  return phoneHash.slice(0, 8) + '...';
}

function grant(phoneHash: string, reason: XpReason, sourceReference: string, idempotencyKey: string): void {
  const { applied } = appendIfNew({
    phoneHash,
    type: 'xp_grant',
    source: reason,
    sourceReference,
    pointsDelta: XP_REASONS[reason],
    idempotencyKey,
  });
  if (!applied) {
    logger.info({ event: 'duplicate_reward_attempt', reason, idempotencyKey }, 'Loyalty grant skipped — already applied');
    return;
  }
  const newXp = getBalance(phoneHash);
  localGamificationUpsert(phoneHash, { currentXp: newXp, tierLevel: tierForXp(newXp).name });
  logger.info(
    { event: 'reward_granted', reason, phoneHash: logSummary(phoneHash), points: XP_REASONS[reason], newXp },
    'Loyalty XP granted',
  );
}

/**
 * Einziger Trigger für order-gebundene XP. Wird ausschließlich vom Server
 * aufgerufen, wenn eine Order den Status 'delivered' erreicht — nie vom Client
 * oder einem AI-Tool-Call. Jede Teilursache hat einen eigenen, an der Order-ID
 * verankerten idempotencyKey, daher vergibt ein- und dieselbe Order niemals
 * mehr als einmal XP, egal wie oft dieser Hook versehentlich erneut aufgerufen wird.
 */
export function onOrderDelivered(order: LocalOrder): void {
  const phoneHash = hashPhone(order.customerPhone);

  const priorDeliveredOrders = getAllOrders().filter(
    (o) => o.id !== order.id && o.status === 'delivered' && hashPhone(o.customerPhone) === phoneHash,
  );

  grant(phoneHash, 'order_placed', order.orderNumber, `order:${order.id}:delivered:order_placed`);
  if (priorDeliveredOrders.length === 0) {
    grant(phoneHash, 'first_order', order.orderNumber, `order:${order.id}:delivered:first_order`);
  }
  if (order.source === 'phone') {
    grant(phoneHash, 'voice_order', order.orderNumber, `order:${order.id}:delivered:voice_order`);
  }

  // Stempelkarte zählt erfüllte (zugestellte), nicht nur platzierte Bestellungen —
  // fachlich korrekter als der alte "order_placed bei Erstellung"-Trigger.
  const existing = localGamificationGet(phoneHash);
  localGamificationUpsert(phoneHash, {
    totalOrders: (existing?.totalOrders ?? 0) + 1,
    lastOrderAt: order.updatedAt,
  });
}

export type RedeemStampResult =
  | { success: true; stampsRedeemed: number; stampCard: ReturnType<typeof getStampsProgress> }
  | { success: false; error: string };

/**
 * Atomare Stempelkarten-Einlösung (Phase 7). Der idempotencyKey wird aus dem
 * AKTUELLEN stampsRedeemed-Stand abgeleitet — zwei (auch "parallele") Aufrufe,
 * die denselben Ausgangsstand sehen, erzeugen denselben Key, daher kann nur
 * einer davon tatsächlich einlösen; der zweite wird vom Ledger abgelehnt statt
 * die Karte doppelt zu leeren (kein TOCTOU-Fenster, da vollständig synchron).
 */
export function redeemStamp(phoneHash: string): RedeemStampResult {
  const local = localGamificationGet(phoneHash);
  if (!local) {
    logger.warn({ event: 'redemption_rejected', reason: 'unknown_account' }, 'Stamp redemption rejected');
    return { success: false, error: 'Konto nicht gefunden' };
  }

  const result = redeemStampCard({ totalOrders: local.totalOrders, stampsRedeemed: local.stampsRedeemed });
  if (!result) {
    logger.info({ event: 'redemption_rejected', reason: 'not_eligible' }, 'Stamp redemption rejected');
    return { success: false, error: 'Noch nicht genug Stempel gesammelt' };
  }

  const idempotencyKey = `stamp:${phoneHash}:redemption:${local.stampsRedeemed}`;
  const { applied } = appendIfNew({
    phoneHash,
    type: 'redemption',
    source: 'stamp_card',
    sourceReference: idempotencyKey,
    pointsDelta: 0,
    idempotencyKey,
  });
  if (!applied) {
    logger.warn({ event: 'duplicate_reward_attempt', idempotencyKey }, 'Concurrent stamp redemption rejected');
    return { success: false, error: 'Diese Einlösung wurde bereits verarbeitet' };
  }

  localGamificationUpsert(phoneHash, { stampsRedeemed: result.stampsRedeemed });
  logger.info({ event: 'redemption_success', phoneHash: logSummary(phoneHash), stampsRedeemed: result.stampsRedeemed }, 'Stamp card redeemed');
  return { success: true, stampsRedeemed: result.stampsRedeemed, stampCard: getStampsProgress(result) };
}

export type EasterEggResult =
  | { found: false }
  | { found: true; alreadyUnlocked: true; achievement: string }
  | { found: true; alreadyUnlocked: false; achievement: string; xpGranted: number; currentXp: number };

/**
 * Codeword-geprüfte Easter-Egg-Freischaltung. Die Server-Zuordnung
 * Codewort→Reward ist die einzige Autorität (nicht der Client) — unverändert
 * aus der Vorversion — jetzt zusätzlich über das Ledger idempotent und auditierbar.
 */
export function unlockEasterEgg(phoneHash: string, codeword: string): EasterEggResult {
  const normalized = codeword.toLowerCase().replace(/[\s\-_]/g, '');
  // Bugfix (gefunden während P0-4): EASTER_EGGS-Keys wie "usta_meister" enthalten
  // selbst Unterstriche, die hier ebenso normalisiert werden müssen — sonst kann
  // "ustameister".includes("usta_meister") nie wahr werden und 3 von 4 Eggs waren
  // nie erreichbar (vorbestehender Bug, unabhängig vom Trust-Boundary-Fix).
  const match = Object.entries(EASTER_EGGS).find(([key]) => normalized.includes(key.replace(/[\s\-_]/g, '')));
  if (!match) return { found: false };

  const [, reward] = match;
  const idempotencyKey = `egg:${phoneHash}:${reward.id}`;
  if (hasIdempotencyKey(idempotencyKey)) {
    return { found: true, alreadyUnlocked: true, achievement: reward.label };
  }

  const { applied } = appendIfNew({
    phoneHash,
    type: 'xp_grant',
    source: 'easter_egg',
    sourceReference: reward.id,
    pointsDelta: reward.xp,
    idempotencyKey,
  });
  if (!applied) {
    // Race: ein paralleler Request hat gerade erst denselben Egg freigeschaltet.
    return { found: true, alreadyUnlocked: true, achievement: reward.label };
  }

  const newXp = getBalance(phoneHash);
  const existing = localGamificationGet(phoneHash);
  const achievements = Array.from(new Set([...(existing?.unlockedAchievements ?? []), reward.id]));
  localGamificationUpsert(phoneHash, { currentXp: newXp, tierLevel: tierForXp(newXp).name, unlockedAchievements: achievements });
  logger.info({ event: 'reward_granted', reason: 'easter_egg', eggId: reward.id, phoneHash: logSummary(phoneHash), newXp }, 'Easter egg unlocked');

  return { found: true, alreadyUnlocked: false, achievement: reward.label, xpGranted: reward.xp, currentXp: newXp };
}
