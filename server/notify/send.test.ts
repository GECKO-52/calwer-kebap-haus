import { afterEach, describe, expect, it, vi } from 'vitest'

describe('sendOwnerNotification — Fehlerklassifikation (P0-6 Phase 5/6)', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    vi.resetModules()
  })

  async function loadWithEnv(env: Record<string, string>) {
    vi.resetModules()
    vi.doMock('../_core/env', () => ({ ENV: { forgeApiUrl: env.url ?? '', forgeApiKey: env.key ?? '' } }))
    return await import('./send')
  }

  it('fehlende Konfiguration → permanent (nicht retry-fähig)', async () => {
    const { sendOwnerNotification, NotificationSendError } = await loadWithEnv({ url: '', key: '' })
    await expect(sendOwnerNotification({ title: 't', content: 'c' })).rejects.toMatchObject({
      transient: false,
    })
    await expect(sendOwnerNotification({ title: 't', content: 'c' })).rejects.toBeInstanceOf(NotificationSendError)
  })

  it('HTTP 500 → transient', async () => {
    const { sendOwnerNotification } = await loadWithEnv({ url: 'https://forge.example.com', key: 'k' })
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 500, statusText: 'Internal', text: async () => 'oops' }))
    await expect(sendOwnerNotification({ title: 't', content: 'c' })).rejects.toMatchObject({ transient: true })
  })

  it('HTTP 429 → transient', async () => {
    const { sendOwnerNotification } = await loadWithEnv({ url: 'https://forge.example.com', key: 'k' })
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 429, statusText: 'Too Many', text: async () => '' }))
    await expect(sendOwnerNotification({ title: 't', content: 'c' })).rejects.toMatchObject({ transient: true })
  })

  it('HTTP 400/401 (Auth/Validierung) → permanent', async () => {
    const { sendOwnerNotification } = await loadWithEnv({ url: 'https://forge.example.com', key: 'k' })
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 401, statusText: 'Unauthorized', text: async () => '' }))
    await expect(sendOwnerNotification({ title: 't', content: 'c' })).rejects.toMatchObject({ transient: false })
  })

  it('Netzwerkfehler/Timeout (AbortError) → transient', async () => {
    const { sendOwnerNotification } = await loadWithEnv({ url: 'https://forge.example.com', key: 'k' })
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new DOMException('aborted', 'AbortError')))
    await expect(sendOwnerNotification({ title: 't', content: 'c' })).rejects.toMatchObject({ transient: true })
  })

  it('Erfolg (200) löst nicht aus', async () => {
    const { sendOwnerNotification } = await loadWithEnv({ url: 'https://forge.example.com', key: 'k' })
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, status: 200 }))
    await expect(sendOwnerNotification({ title: 't', content: 'c' })).resolves.toBeUndefined()
  })

  it('reicht ein AbortSignal mit Timeout an fetch weiter (Phase 6: kein unbegrenztes Hängen)', async () => {
    const { sendOwnerNotification } = await loadWithEnv({ url: 'https://forge.example.com', key: 'k' })
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, status: 200 })
    vi.stubGlobal('fetch', fetchMock)
    await sendOwnerNotification({ title: 't', content: 'c' }, 2500)
    const callOpts = fetchMock.mock.calls[0][1]
    expect(callOpts.signal).toBeInstanceOf(AbortSignal)
  })
})
