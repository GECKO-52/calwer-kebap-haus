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
