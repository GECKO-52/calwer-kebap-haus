import { describe, it, expect } from 'vitest'
import { appendIfNew, getBalance, getLedgerForHash, hasIdempotencyKey } from './loyalty-ledger'

function uniqueHash(): string {
  return 'h' + Math.random().toString(36).slice(2) + Date.now()
}

describe('loyalty-ledger — append-only, auditierbar (P0-4 Phase 4)', () => {
  it('appendIfNew hängt ein neues Event an und erhöht den Saldo', () => {
    const hash = uniqueHash()
    const { applied, event } = appendIfNew({
      phoneHash: hash, type: 'xp_grant', source: 'order_placed',
      sourceReference: 'order:1:delivered:order_placed', pointsDelta: 50,
      idempotencyKey: `order:1:delivered:order_placed:${hash}`,
    })
    expect(applied).toBe(true)
    expect(event.pointsDelta).toBe(50)
    expect(getBalance(hash)).toBe(50)
  })

  it('XP_BALANCE = SUM(valid ledger entries) — mehrere Events summieren sich korrekt', () => {
    const hash = uniqueHash()
    appendIfNew({ phoneHash: hash, type: 'xp_grant', source: 'order_placed', sourceReference: 'o1', pointsDelta: 50, idempotencyKey: `k1:${hash}` })
    appendIfNew({ phoneHash: hash, type: 'xp_grant', source: 'first_order', sourceReference: 'o1', pointsDelta: 100, idempotencyKey: `k2:${hash}` })
    appendIfNew({ phoneHash: hash, type: 'redemption', source: 'stamp_card', sourceReference: 'r1', pointsDelta: 0, idempotencyKey: `k3:${hash}` })
    expect(getBalance(hash)).toBe(150)
    expect(getLedgerForHash(hash)).toHaveLength(3)
  })
})

describe('loyalty-ledger — Idempotenz (P0-4 Phase 5: "exactly one reward")', () => {
  it('appendIfNew mit demselben idempotencyKey ist beim zweiten Mal ein No-Op', () => {
    const hash = uniqueHash()
    const key = `order:42:delivered:order_placed:${hash}`
    const first = appendIfNew({ phoneHash: hash, type: 'xp_grant', source: 'order_placed', sourceReference: 'order:42', pointsDelta: 50, idempotencyKey: key })
    const second = appendIfNew({ phoneHash: hash, type: 'xp_grant', source: 'order_placed', sourceReference: 'order:42', pointsDelta: 50, idempotencyKey: key })
    expect(first.applied).toBe(true)
    expect(second.applied).toBe(false)
    expect(getBalance(hash)).toBe(50) // NICHT 100
    expect(getLedgerForHash(hash)).toHaveLength(1)
  })

  it('10 "parallele" Aufrufe mit demselben Key erzeugen genau eine Belohnung', async () => {
    const hash = uniqueHash()
    const key = `order:7:delivered:order_placed:${hash}`
    const results = await Promise.all(
      Array.from({ length: 10 }, () =>
        Promise.resolve(appendIfNew({ phoneHash: hash, type: 'xp_grant', source: 'order_placed', sourceReference: 'order:7', pointsDelta: 50, idempotencyKey: key })),
      ),
    )
    const appliedCount = results.filter(r => r.applied).length
    expect(appliedCount).toBe(1)
    expect(getBalance(hash)).toBe(50)
  })

  it('hasIdempotencyKey erkennt bereits verwendete Keys ohne neuen Eintrag anzuhängen', () => {
    const hash = uniqueHash()
    const key = `egg:${hash}:egg_karadeniz`
    expect(hasIdempotencyKey(key)).toBe(false)
    appendIfNew({ phoneHash: hash, type: 'xp_grant', source: 'easter_egg', sourceReference: 'egg_karadeniz', pointsDelta: 150, idempotencyKey: key })
    expect(hasIdempotencyKey(key)).toBe(true)
    expect(getLedgerForHash(hash)).toHaveLength(1)
  })

  it('unterschiedliche phoneHashes mit gleichem sourceReference-Muster interferieren nicht (unterschiedliche Keys)', () => {
    const hashA = uniqueHash()
    const hashB = uniqueHash()
    appendIfNew({ phoneHash: hashA, type: 'xp_grant', source: 'order_placed', sourceReference: 'order:1', pointsDelta: 50, idempotencyKey: `order:1:delivered:order_placed:${hashA}` })
    appendIfNew({ phoneHash: hashB, type: 'xp_grant', source: 'order_placed', sourceReference: 'order:1', pointsDelta: 50, idempotencyKey: `order:1:delivered:order_placed:${hashB}` })
    expect(getBalance(hashA)).toBe(50)
    expect(getBalance(hashB)).toBe(50)
  })
})
