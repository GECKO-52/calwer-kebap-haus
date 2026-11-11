import { describe, it, expect, vi, afterEach } from 'vitest'
import { checkRequiredEnv } from './_core/env-check'

describe('checkRequiredEnv', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('does not exit when all required keys are set', () => {
    const exitSpy = vi.spyOn(process, 'exit').mockImplementation(() => undefined as never)

    checkRequiredEnv({
      VITE_SUPABASE_URL: 'https://test.supabase.co',
      VITE_SUPABASE_ANON_KEY: 'test-anon-key',
    })

    expect(exitSpy).not.toHaveBeenCalled()
  })

  it('calls process.exit(1) when VITE_SUPABASE_URL is missing', () => {
    const exitSpy = vi.spyOn(process, 'exit').mockImplementation(() => undefined as never)

    checkRequiredEnv({ VITE_SUPABASE_ANON_KEY: 'test-anon-key' })

    expect(exitSpy).toHaveBeenCalledWith(1)
  })

  it('calls process.exit(1) when VITE_SUPABASE_ANON_KEY is missing', () => {
    const exitSpy = vi.spyOn(process, 'exit').mockImplementation(() => undefined as never)

    checkRequiredEnv({ VITE_SUPABASE_URL: 'https://test.supabase.co' })

    expect(exitSpy).toHaveBeenCalledWith(1)
  })

  it('calls process.exit(1) when env is empty', () => {
    const exitSpy = vi.spyOn(process, 'exit').mockImplementation(() => undefined as never)

    checkRequiredEnv({})

    expect(exitSpy).toHaveBeenCalledWith(1)
  })
})

// P0-6 Phase 11: Production darf fehlende Notification-Konfiguration nicht
// stillschweigend als "deaktiviert" behandeln.
describe('checkRequiredEnv — Notification-Konfiguration (P0-6)', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  const baseSupabase = {
    VITE_SUPABASE_URL: 'https://test.supabase.co',
    VITE_SUPABASE_ANON_KEY: 'test-anon-key',
  }

  it('production + ORDER_SIDE_EFFECTS=on + fehlende Forge-Keys → exit(1)', () => {
    const exitSpy = vi.spyOn(process, 'exit').mockImplementation(() => undefined as never)

    checkRequiredEnv({ ...baseSupabase, NODE_ENV: 'production', ORDER_SIDE_EFFECTS: 'on' })

    expect(exitSpy).toHaveBeenCalledWith(1)
  })

  it('production + ORDER_SIDE_EFFECTS=on + gesetzte Forge-Keys → kein exit', () => {
    const exitSpy = vi.spyOn(process, 'exit').mockImplementation(() => undefined as never)

    checkRequiredEnv({
      ...baseSupabase,
      NODE_ENV: 'production',
      ORDER_SIDE_EFFECTS: 'on',
      BUILT_IN_FORGE_API_URL: 'https://forge.example.com',
      BUILT_IN_FORGE_API_KEY: 'secret',
    })

    expect(exitSpy).not.toHaveBeenCalled()
  })

  it('production + ORDER_SIDE_EFFECTS=off (bewusster Testbetrieb) → kein exit trotz fehlender Forge-Keys', () => {
    const exitSpy = vi.spyOn(process, 'exit').mockImplementation(() => undefined as never)

    checkRequiredEnv({ ...baseSupabase, NODE_ENV: 'production', ORDER_SIDE_EFFECTS: 'off' })

    expect(exitSpy).not.toHaveBeenCalled()
  })

  it('development + fehlende Forge-Keys → kein exit (Mock/Disabled-Modus statt Fail-Fast)', () => {
    const exitSpy = vi.spyOn(process, 'exit').mockImplementation(() => undefined as never)

    checkRequiredEnv({ ...baseSupabase, NODE_ENV: 'development' })

    expect(exitSpy).not.toHaveBeenCalled()
  })
})
