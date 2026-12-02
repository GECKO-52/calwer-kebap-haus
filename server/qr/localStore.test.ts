import { describe, it, expect, vi } from 'vitest'
import { resolveQrSlug } from './resolve'
import { createLocalQrStore, withLocalQrFallback } from './localStore'
import { localQrCreate } from '../qr-local'
import type { QrStore } from './resolve'

/**
 * PA-0 Admin Control Center (2026-11-15)
 *
 * Root Cause: der öffentliche /q/:slug-Redirect (worauf echte gedruckte Flyer/
 * Pizzakartons zeigen) war ausschließlich an Supabase gebunden — ohne den lokalen
 * JSON-Fallback, den die Admin-QR-Routen (server/admin/qr.route.ts) für denselben
 * Fall längst haben. Live reproduziert: GET /q/<echter-slug> → 500, während Admin
 * dank seines eigenen Fallbacks weiterhin alle QR-Codes korrekt anzeigte.
 *
 * Diese Tests beweisen: ein Scan löst weiterhin korrekt auf, wenn die primäre
 * (Supabase-)Quelle fehlschlägt — über denselben lokalen JSON-Store, den Admin
 * bereits für Lesen/Schreiben verwendet.
 */

describe('createLocalQrStore — löst echte, lokal persistierte QR-Codes auf', () => {
  it('findBySlug findet eine lokal angelegte Order und recordScan erhöht scansTotal', async () => {
    const created = localQrCreate({ type: 'flyer', targetPath: '/?src=test', label: 'Test-Flyer' })
    const store = createLocalQrStore()

    const found = await store.findBySlug(created.slug)
    expect(found).toMatchObject({ slug: created.slug, type: 'flyer', targetPath: '/?src=test', active: true })

    await store.recordScan(created.slug, new Date())
    const again = await store.findBySlug(created.slug)
    expect(again?.scansTotal).toBe(created.scansTotal + 1)
  })

  it('unbekannter Slug liefert null, kein Crash', async () => {
    const store = createLocalQrStore()
    expect(await store.findBySlug('does-not-exist')).toBeNull()
  })
})

describe('withLocalQrFallback — RED (Bug-Zustand) → GREEN (Fix)', () => {
  function failingPrimary(): QrStore {
    return {
      findBySlug: vi.fn().mockRejectedValue(new TypeError('fetch failed')),
      recordScan: vi.fn().mockRejectedValue(new TypeError('fetch failed')),
    }
  }

  it('RED: eine fehlschlagende primäre Quelle allein würde den Scan kaputt machen (resolveQrSlug wirft)', async () => {
    const created = localQrCreate({ type: 'karton', targetPath: '/' })
    await expect(resolveQrSlug(created.slug, failingPrimary(), new Date())).rejects.toThrow('fetch failed')
  })

  it('GREEN: mit withLocalQrFallback löst derselbe Scan trotzdem korrekt auf', async () => {
    const created = localQrCreate({ type: 'karton', targetPath: '/' })
    const store = withLocalQrFallback(failingPrimary())
    const result = await resolveQrSlug(created.slug, store, new Date())
    expect(result).toEqual({ found: true, tenantId: null, type: 'karton', targetPath: '/' })
  })

  it('GREEN: recordScan fällt bei primärem Fehler ebenfalls auf lokal zurück, kein Wurf nach außen', async () => {
    const created = localQrCreate({ type: 'flyer', targetPath: '/' })
    const store = withLocalQrFallback(failingPrimary())
    await expect(store.recordScan(created.slug, new Date())).resolves.toBeUndefined()
    const local = createLocalQrStore()
    const after = await local.findBySlug(created.slug)
    expect(after?.scansTotal).toBe(created.scansTotal + 1)
  })

  it('eine erfolgreiche primäre Quelle wird weiterhin bevorzugt (kein unnötiger Fallback)', async () => {
    const primary: QrStore = {
      findBySlug: vi.fn().mockResolvedValue({
        slug: 'primary-slug', tenantId: null, type: 'poster', targetPath: '/primary', scansTotal: 99, lastScanAt: null, active: true,
      }),
      recordScan: vi.fn().mockResolvedValue(undefined),
    }
    const store = withLocalQrFallback(primary)
    const result = await resolveQrSlug('primary-slug', store, new Date())
    expect(result).toEqual({ found: true, tenantId: null, type: 'poster', targetPath: '/primary' })
    expect(primary.findBySlug).toHaveBeenCalledWith('primary-slug')
  })
})
