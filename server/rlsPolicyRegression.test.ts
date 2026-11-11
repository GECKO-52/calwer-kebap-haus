import { describe, it, expect } from 'vitest'
import fs from 'fs'
import path from 'path'

// P0-2 Regressionstest (statisch, da das Supabase-Projekt aktuell pausiert ist
// und sich keine echte RLS-Prüfung gegen eine Live-DB fahren lässt — siehe
// Evidence Matrix). Simuliert die Migrationen in Dateireihenfolge (Dateinamen
// sind datumspräfixiert = chronologisch) und prüft, welche Policies auf den
// drei betroffenen Tabellen am Ende noch aktiv wären.
//
// Dieser Test schlägt fehl, wenn jemand künftig wieder eine
// USING(true)/WITH CHECK(true)-Policy auf orders/orderItems/userGamification
// einführt, ohne die bestehende Deny-by-default-Migration zu respektieren.

const MIGRATIONS_DIR = path.resolve(import.meta.dirname, '..', 'supabase', 'migrations')
const WATCHED_TABLES = ['orders', 'orderItems', 'userGamification']

interface Policy { table: string; name: string; body: string }

function simulateActivePolicies(): Map<string, Policy> {
  const files = fs.readdirSync(MIGRATIONS_DIR).filter(f => f.endsWith('.sql')).sort()
  const active = new Map<string, Policy>()

  const dropRe = /DROP POLICY(?:\s+IF EXISTS)?\s+"?([^"\n]+?)"?\s+ON\s+"?(\w+)"?/gi
  const createRe = /CREATE POLICY\s+"?([^"\n]+?)"?\s+ON\s+"?(\w+)"?\s+([\s\S]*?);/gi

  for (const file of files) {
    const sql = fs.readFileSync(path.join(MIGRATIONS_DIR, file), 'utf8')

    for (const m of sql.matchAll(dropRe)) {
      const [, name, table] = m
      active.delete(`${table}::${name}`)
    }
    for (const m of sql.matchAll(createRe)) {
      const [, name, table, body] = m
      active.set(`${table}::${name}`, { table, name, body })
    }
  }
  return active
}

describe('RLS policy regression — orders/orderItems/userGamification (P0-2, 2026-11-10)', () => {
  it('keine aktive Policy mit USING(true) oder WITH CHECK(true) auf den geschützten Tabellen', () => {
    const active = simulateActivePolicies()
    const offenders: string[] = []
    for (const [key, policy] of active) {
      if (!WATCHED_TABLES.includes(policy.table)) continue
      if (/USING\s*\(\s*true\s*\)/i.test(policy.body) || /WITH CHECK\s*\(\s*true\s*\)/i.test(policy.body)) {
        offenders.push(`${key} :: ${policy.body.trim()}`)
      }
    }
    expect(offenders).toEqual([])
  })

  it('jede verbleibende Policy auf den geschützten Tabellen ist service_role-only', () => {
    const active = simulateActivePolicies()
    for (const [key, policy] of active) {
      if (!WATCHED_TABLES.includes(policy.table)) continue
      expect(policy.body, `${key} muss auf service_role beschränkt sein`).toMatch(/auth\.role\(\)\s*=\s*'service_role'/)
    }
  })

  it('die Fix-Migration vom 2026-11-10 existiert', () => {
    const files = fs.readdirSync(MIGRATIONS_DIR).filter(f => f.endsWith('.sql'))
    expect(files).toContain('20261110_close_order_trust_boundary.sql')
  })
})
