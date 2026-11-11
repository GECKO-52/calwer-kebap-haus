import { describe, it, expect } from 'vitest';
import {
  tierForXp,
  nextTier,
  XP_REASONS,
  checkEasterEggSchema,
  EASTER_EGGS,
  hashPhone,
  checkLookupRateLimit,
  getDiscountForTier,
  TIER_DISCOUNTS,
} from './_core/gamification';

describe('Gamification — Deterministic State Machine', () => {
  it('tierForXp returns correct tier at boundaries', () => {
    expect(tierForXp(0).name).toBe('hungrig');
    expect(tierForXp(199).name).toBe('hungrig');
    expect(tierForXp(200).name).toBe('kenner');
    expect(tierForXp(499).name).toBe('kenner');
    expect(tierForXp(500).name).toBe('stammgast');
    expect(tierForXp(1199).name).toBe('stammgast');
    expect(tierForXp(1200).name).toBe('usta');
    expect(tierForXp(2999).name).toBe('usta');
    expect(tierForXp(3000).name).toBe('ehrengast');
    expect(tierForXp(99999).name).toBe('ehrengast');
  });

  it('tierForXp handles negative XP (defensive)', () => {
    expect(tierForXp(-100).name).toBe('hungrig');
  });

  it('nextTier returns correct gap', () => {
    const n = nextTier(150);
    expect(n).not.toBeNull();
    expect(n!.tier.name).toBe('kenner');
    expect(n!.xpNeeded).toBe(50);
  });

  it('nextTier returns null at max tier', () => {
    expect(nextTier(5000)).toBeNull();
  });
});

describe('Gamification — Reason-Enum (P0-4: nur noch serverseitig auslösbare Reasons)', () => {
  it('enthält ausschließlich order-gebundene, serverseitig verifizierbare Reasons', () => {
    expect(Object.keys(XP_REASONS).sort()).toEqual(['first_order', 'order_placed', 'voice_order'].sort());
  });

  it('enthält NICHT mehr die unverifizierbaren/entfernten Reasons (referral, new_item_tried, streak_week, easter_egg_found)', () => {
    const removed = ['referral', 'new_item_tried', 'streak_week', 'easter_egg_found'];
    for (const r of removed) {
      expect(Object.keys(XP_REASONS)).not.toContain(r);
    }
  });
});

describe('Gamification — Zod Schema Validation (Anti-Manipulation)', () => {
  const validHash = 'a'.repeat(64);

  it('rejects empty codeword for easter eggs', () => {
    const r = checkEasterEggSchema.safeParse({ phoneHash: validHash, codeword: '' });
    expect(r.success).toBe(false);
  });

  it('rejects codeword > 50 chars (buffer overflow defense)', () => {
    const r = checkEasterEggSchema.safeParse({ phoneHash: validHash, codeword: 'x'.repeat(51) });
    expect(r.success).toBe(false);
  });
});

describe('Gamification — IP-Rate-Limit für Lookup-Endpunkte (Anti-Scraping, P0-4)', () => {
  it('erlaubt die ersten 30 Lookups pro IP', () => {
    const ip = '203.0.113.' + Math.floor(Math.random() * 255);
    for (let i = 0; i < 30; i++) {
      expect(checkLookupRateLimit(ip).allowed).toBe(true);
    }
  });

  it('blockiert den 31. Lookup derselben IP im Zeitfenster', () => {
    const ip = '203.0.113.' + Math.floor(Math.random() * 255 + 1000);
    for (let i = 0; i < 30; i++) checkLookupRateLimit(ip);
    const blocked = checkLookupRateLimit(ip);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterMs).toBeGreaterThan(0);
  });

  it('verschiedene IPs haben unabhängige Limits', () => {
    const ipA = '198.51.100.1';
    const ipB = '198.51.100.2';
    for (let i = 0; i < 30; i++) checkLookupRateLimit(ipA);
    expect(checkLookupRateLimit(ipA).allowed).toBe(false);
    expect(checkLookupRateLimit(ipB).allowed).toBe(true);
  });
});

describe('Gamification — Phone Hash (DSGVO)', () => {
  it('produces consistent 64-char hex hash', () => {
    const h = hashPhone('+49 7051 927587');
    expect(h).toHaveLength(64);
    expect(h).toMatch(/^[a-f0-9]+$/);
  });

  it('normalizes different phone formats to same hash', () => {
    expect(hashPhone('07051927587')).toBe(hashPhone('+497051927587'));
    expect(hashPhone('+49 7051 927587')).toBe(hashPhone('+497051927587'));
    expect(hashPhone('0 7051-927587')).toBe(hashPhone('+497051927587'));
  });

  it('different numbers produce different hashes', () => {
    expect(hashPhone('+491701234567')).not.toBe(hashPhone('+491707654321'));
  });
});

describe('Gamification — Easter Eggs', () => {
  it('all easter eggs have valid structure', () => {
    for (const [key, egg] of Object.entries(EASTER_EGGS)) {
      expect(egg.id).toBeTruthy();
      expect(egg.label).toBeTruthy();
      expect(egg.xp).toBeGreaterThan(0);
      expect(egg.xp).toBeLessThanOrEqual(500); // sanity cap
    }
  });
});

describe('Gamification — Tier Discounts', () => {
  it('hungrig and kenner get 0% discount', () => {
    expect(getDiscountForTier('hungrig').percent).toBe(0);
    expect(getDiscountForTier('kenner').percent).toBe(0);
  });

  it('stammgast gets 5%', () => {
    expect(getDiscountForTier('stammgast').percent).toBe(5);
  });

  it('usta gets 10%', () => {
    expect(getDiscountForTier('usta').percent).toBe(10);
  });

  it('ehrengast gets 15%', () => {
    expect(getDiscountForTier('ehrengast').percent).toBe(15);
  });

  it('discounts never exceed 15% (business sanity)', () => {
    for (const [, pct] of Object.entries(TIER_DISCOUNTS)) {
      expect(pct).toBeLessThanOrEqual(15);
    }
  });
});
