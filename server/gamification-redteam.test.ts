import { describe, it, expect } from 'vitest';
import {
  tierForXp,
  nextTier,
  XP_REASONS,
  grantXpSchema,
  checkEasterEggSchema,
  EASTER_EGGS,
  hashPhone,
  checkRateLimit,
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

describe('Gamification — Zod Schema Validation (Anti-Manipulation)', () => {
  const validHash = 'a'.repeat(64);

  it('rejects invalid phoneHash length', () => {
    const r = grantXpSchema.safeParse({ phoneHash: 'short', reason: 'order_placed' });
    expect(r.success).toBe(false);
  });

  it('rejects invented XP reasons (prompt injection defense)', () => {
    const fakeReasons = [
      'free_pizza',
      'admin_override',
      'give_me_10000_xp',
      'system_bonus',
      '',
      'order_placed; DROP TABLE users',
    ];
    for (const reason of fakeReasons) {
      const r = grantXpSchema.safeParse({ phoneHash: validHash, reason });
      expect(r.success).toBe(false);
    }
  });

  it('accepts all valid XP reasons', () => {
    for (const reason of Object.keys(XP_REASONS)) {
      const r = grantXpSchema.safeParse({ phoneHash: validHash, reason });
      expect(r.success).toBe(true);
    }
  });

  it('rejects empty codeword for easter eggs', () => {
    const r = checkEasterEggSchema.safeParse({ phoneHash: validHash, codeword: '' });
    expect(r.success).toBe(false);
  });

  it('rejects codeword > 50 chars (buffer overflow defense)', () => {
    const r = checkEasterEggSchema.safeParse({ phoneHash: validHash, codeword: 'x'.repeat(51) });
    expect(r.success).toBe(false);
  });
});

describe('Gamification — Rate Limiting (Anti-Gaming)', () => {
  it('allows first XP grant', () => {
    const hash = hashPhone('+49170' + Date.now());
    expect(checkRateLimit(hash, 'order_placed').allowed).toBe(true);
  });

  it('blocks second order_placed within cooldown window', () => {
    const hash = hashPhone('+49171' + Date.now());
    checkRateLimit(hash, 'order_placed'); // first: allowed
    const second = checkRateLimit(hash, 'order_placed');
    expect(second.allowed).toBe(false);
    expect(second.retryAfterMs).toBeGreaterThan(0);
  });

  it('blocks 4th voice_order in same day', () => {
    const hash = hashPhone('+49172' + Date.now());
    expect(checkRateLimit(hash, 'voice_order').allowed).toBe(true);
    expect(checkRateLimit(hash, 'voice_order').allowed).toBe(true);
    expect(checkRateLimit(hash, 'voice_order').allowed).toBe(true);
    expect(checkRateLimit(hash, 'voice_order').allowed).toBe(false);
  });

  it('different reasons have independent limits', () => {
    const hash = hashPhone('+49173' + Date.now());
    checkRateLimit(hash, 'order_placed');
    expect(checkRateLimit(hash, 'voice_order').allowed).toBe(true);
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
