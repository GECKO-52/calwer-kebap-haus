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

// ── XP Grants (strict enum — KI can't invent reasons) ──
export const XP_REASONS = {
  order_placed: 50,
  first_order: 100,
  streak_week: 30,
  new_item_tried: 20,
  voice_order: 25,
  easter_egg_found: 150,
  referral: 75,
} as const;

export type XpReason = keyof typeof XP_REASONS;

export const grantXpSchema = z.object({
  phoneHash: z.string().length(64),
  reason: z.enum(Object.keys(XP_REASONS) as [XpReason, ...XpReason[]]),
  metadata: z.record(z.string(), z.unknown()).optional(),
});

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

// ── Anti-Gaming: Rate-Limits (Policy-as-Code) ──
const COOLDOWNS: Record<XpReason, { maxPerWindow: number; windowMs: number }> = {
  order_placed: { maxPerWindow: 1, windowMs: 60 * 60 * 1000 },       // 1x pro Stunde
  first_order: { maxPerWindow: 1, windowMs: 365 * 24 * 60 * 60 * 1000 }, // 1x lifetime
  streak_week: { maxPerWindow: 1, windowMs: 7 * 24 * 60 * 60 * 1000 },   // 1x pro Woche
  new_item_tried: { maxPerWindow: 5, windowMs: 24 * 60 * 60 * 1000 },   // 5x pro Tag
  voice_order: { maxPerWindow: 3, windowMs: 24 * 60 * 60 * 1000 },      // 3x pro Tag
  easter_egg_found: { maxPerWindow: 4, windowMs: 365 * 24 * 60 * 60 * 1000 }, // max 4 Easter Eggs
  referral: { maxPerWindow: 3, windowMs: 30 * 24 * 60 * 60 * 1000 },    // 3x pro Monat
};

// In-memory sliding window (resets on server restart — acceptable for rate limiting)
const grantLog = new Map<string, number[]>();

export function checkRateLimit(phoneHash: string, reason: XpReason): { allowed: boolean; retryAfterMs?: number } {
  const key = `${phoneHash}:${reason}`;
  const rule = COOLDOWNS[reason];
  const now = Date.now();
  const cutoff = now - rule.windowMs;

  const entries = (grantLog.get(key) ?? []).filter((t) => t > cutoff);
  if (entries.length >= rule.maxPerWindow) {
    const oldest = entries[0];
    return { allowed: false, retryAfterMs: oldest + rule.windowMs - now };
  }

  entries.push(now);
  grantLog.set(key, entries);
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
