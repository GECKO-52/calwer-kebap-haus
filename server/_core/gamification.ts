import { z } from "zod";
import crypto from "crypto";

// ── Tier Thresholds (deterministic state machine, no hallucination) ──
export const TIERS = [
  { name: "hungrig", minXp: 0, label: "Hungriger Gast" },
  { name: "kenner", minXp: 200, label: "Döner-Kenner" },
  { name: "stammgast", minXp: 500, label: "Stammgast" },
  { name: "usta", minXp: 1200, label: "Usta" },
  { name: "ehrengast", minXp: 3000, label: "Usta-Ehrengast" },
] as const;

export type TierName = (typeof TIERS)[number]["name"];

export function tierForXp(xp: number): (typeof TIERS)[number] {
  for (let i = TIERS.length - 1; i >= 0; i--) {
    if (xp >= TIERS[i].minXp) return TIERS[i];
  }
  return TIERS[0];
}

export function nextTier(currentXp: number): { tier: (typeof TIERS)[number]; xpNeeded: number } | null {
  const current = tierForXp(currentXp);
  const idx = TIERS.findIndex((t) => t.name === current.name);
  if (idx >= TIERS.length - 1) return null;
  const next = TIERS[idx + 1];
  return { tier: next, xpNeeded: next.minXp - currentXp };
}

// ── XP Grants (P0-4, 2026-11-10): AUSSCHLIESSLICH serverseitig ausgelöst ──
// Kein Client/AI-Agent kann mehr "grant-xp" mit einem selbstgewählten reason
// aufrufen (der alte, öffentliche POST /api/gamification/grant-xp-Endpunkt ist
// entfernt). Diese drei Reasons werden nur noch von server/loyalty.ts beim
// Übergang einer Bestellung zu status='delivered' vergeben — nie vom Client
// behauptet. `referral`, `new_item_tried`, `streak_week` wurden entfernt: sie
// hatten keinen einzigen legitimen Aufrufer im Code (nur über den jetzt
// entfernten offenen Endpunkt erreichbar) und ließen sich ohne neue
// Business-Logik (Bestellhistorie-Auswertung) nicht serverseitig verifizieren —
// vor-Implementieren wäre Scope-Erweiterung gewesen, siehe Evidence Matrix.
// `easter_egg_found` ist ebenfalls entfernt: Eastereggs haben ihre eigenen,
// pro-Egg festen XP-Werte in EASTER_EGGS und laufen über den eigenen,
// codeword-geprüften Endpunkt — ein zweiter Zugang über diesen generischen
// Reason hätte die Codewort-Prüfung umgangen (war ein bestätigter Fund).
export const XP_REASONS = {
  order_placed: 50,
  first_order: 100,
  voice_order: 25,
} as const;

export type XpReason = keyof typeof XP_REASONS;

// ── Easter Eggs (code-word → achievement ID) ──
export const EASTER_EGGS: Record<string, { id: string; label: string; xp: number }> = {
  karadeniz: { id: "egg_karadeniz", label: "Karadeniz-Geheimnis", xp: 150 },
  usta_meister: { id: "egg_usta_meister", label: "Usta-Meister entdeckt", xp: 150 },
  döner_liebe: { id: "egg_doener_liebe", label: "Wahre Döner-Liebe", xp: 100 },
  geheim_menu: { id: "egg_geheim_menu", label: "Geheimes Menü freigeschaltet", xp: 200 },
};

export const checkEasterEggSchema = z.object({
  phoneHash: z.string().length(64),
  codeword: z.string().min(1).max(50),
});

// ── Hash phone number (pseudonymized, DSGVO-konform) ──
export function hashPhone(phone: string): string {
  const normalized = phone.replace(/[\s\-\(\)]/g, "").replace(/^0/, "+49");
  return crypto.createHash("sha256").update(normalized + (process.env.GAMIFICATION_SALT ?? "calwer2026")).digest("hex");
}

// ── Anti-Scraping: IP-Rate-Limit für die öffentlichen Lookup-Endpunkte ──
// (hash-phone/status/discount). Ersetzt den vorherigen reason-basierten
// checkRateLimit, der mit dem entfernten grant-xp-Endpunkt wegfällt — XP-Vergabe
// ist jetzt durch Idempotency-Keys im Loyalty-Ledger geschützt, nicht durch
// Zeitfenster. Dieser Limiter schützt stattdessen davor, dass jemand über
// hash-phone/status in großem Stil fremde Telefonnummern durchprobiert (P0-4,
// Phase 3/9) — verhindert KEINE gezielte Einzelabfrage einer bekannten Nummer,
// das erfordert echte Kundenauthentifizierung (siehe Evidence Matrix, Restrisiko).
const LOOKUP_LIMIT = { maxPerWindow: 30, windowMs: 10 * 60 * 1000 }; // 30 / 10 Min pro IP
const lookupLog = new Map<string, number[]>();

export function checkLookupRateLimit(ip: string): { allowed: boolean; retryAfterMs?: number } {
  const now = Date.now();
  const cutoff = now - LOOKUP_LIMIT.windowMs;
  const entries = (lookupLog.get(ip) ?? []).filter((t) => t > cutoff);
  if (entries.length >= LOOKUP_LIMIT.maxPerWindow) {
    return { allowed: false, retryAfterMs: entries[0] + LOOKUP_LIMIT.windowMs - now };
  }
  entries.push(now);
  lookupLog.set(ip, entries);
  return { allowed: true };
}

// ── Tier-based Zero-Click Discounts ──
export const TIER_DISCOUNTS: Record<TierName, number> = {
  hungrig: 0,
  kenner: 0,
  stammgast: 5,  // 5%
  usta: 10,      // 10%
  ehrengast: 15, // 15%
};

export function getDiscountForTier(tierName: TierName): { percent: number; label: string } {
  const percent = TIER_DISCOUNTS[tierName] ?? 0;
  if (percent === 0) return { percent: 0, label: "" };
  const tier = TIERS.find((t) => t.name === tierName);
  return { percent, label: `${tier?.label ?? tierName}-Rabatt (${percent}%)` };
}
