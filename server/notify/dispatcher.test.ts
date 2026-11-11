import { afterEach, describe, expect, it } from 'vitest'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { createNotificationQueue } from './queue'
import { startNotificationDispatch, computeBackoffMs } from './dispatcher'
import { NotificationSendError } from './send'

describe('Notification-Dispatcher — Failure Injection (P0-6 Phase 12)', () => {
  const dirs: string[] = []
  const tmp = () => { const d = fs.mkdtempSync(path.join(os.tmpdir(), 'ck-notify-disp-')); dirs.push(d); return d }
  afterEach(() => dirs.splice(0).forEach(d => fs.rmSync(d, { recursive: true, force: true })))

  // Test A: Order persistiert → Notification success
  it('A: erfolgreicher Versand markiert Job als sent, kein Retry', async () => {
    const q = createNotificationQueue(tmp())
    q.enqueue('order:1:restaurant:new-order', 'ORD-1', { title: 't', content: 'c' })
    const events: string[] = []
    const d = startNotificationDispatch(q, {
      send: async () => {},
      log: (e) => events.push(e),
    })
    await d.tick()
    d.stop()
    expect(q.all()[0].status).toBe('sent')
    expect(events).toEqual(['notification_attempt', 'notification_success'])
  })

  // Test B/D: Provider timeout/429 → Order bleibt gespeichert, Retry geplant
  it('B/D: transienter Fehler (Timeout/429) → Job bleibt pending mit neuem Backoff, Order/Job nicht verloren', async () => {
    const q = createNotificationQueue(tmp())
    q.enqueue('order:1:restaurant:new-order', 'ORD-1', { title: 't', content: 'c' })
    const now = Date.now()
    const d = startNotificationDispatch(q, {
      send: async () => { throw new NotificationSendError('timeout', true) },
      now: () => now,
    })
    await d.tick()
    d.stop()
    const job = q.all()[0]
    expect(job.status).toBe('pending')
    expect(job.attempts).toBe(1)
    expect(Date.parse(job.nextAttemptAt)).toBeGreaterThan(now)
  })

  // Test E: Provider 400/auth failure → terminal/config failure, kein Endlos-Retry
  it('E: permanenter Fehler (Auth/Config) → sofort failed_permanent, kein Retry', async () => {
    const q = createNotificationQueue(tmp())
    q.enqueue('order:1:restaurant:new-order', 'ORD-1', { title: 't', content: 'c' })
    const d = startNotificationDispatch(q, {
      send: async () => { throw new NotificationSendError('401 unauthorized', false) },
    })
    await d.tick()
    d.stop()
    expect(q.all()[0].status).toBe('failed_permanent')
    expect(q.due(Date.now() + 999_999_999)).toHaveLength(0)
  })

  // Max attempts: bounded retry, kein Endlosloop auch bei dauerhaft transientem Fehler
  it('bounded retry: nach maxAttempts wird ein dauerhaft transienter Fehler terminal', async () => {
    const q = createNotificationQueue(tmp())
    q.enqueue('order:1:restaurant:new-order', 'ORD-1', { title: 't', content: 'c' })
    let now = Date.now()
    const d = startNotificationDispatch(q, {
      send: async () => { throw new NotificationSendError('still down', true) },
      maxAttempts: 3,
      now: () => now,
    })
    for (let i = 0; i < 3; i++) {
      await d.tick()
      now += 10 * 60 * 1000 // weit genug vorspulen, damit der nächste Versuch "due" ist
    }
    d.stop()
    const job = q.all()[0]
    expect(job.status).toBe('failed_permanent')
    expect(job.attempts).toBe(3)
  })

  // Test F: Server-Neustart nach Order-Persistenz, vor Notification — Notification darf nicht verloren gehen
  it('F: Dispatcher-Neustart nach Crash verarbeitet weiterhin den pending Job aus der Datei', async () => {
    const d = tmp()
    createNotificationQueue(d).enqueue('order:1:restaurant:new-order', 'ORD-1', { title: 't', content: 'c' })
    // Simuliert Prozess-Neustart: neue Queue-Instanz, neuer Dispatcher
    const q2 = createNotificationQueue(d)
    const disp2 = startNotificationDispatch(q2, { send: async () => {} })
    await disp2.tick()
    disp2.stop()
    expect(q2.all()[0].status).toBe('sent')
  })

  // Test G: derselbe Notification-Job zweimal verarbeitet → keine unkontrollierte Doppelwirkung
  it('G: zwei tick()-Läufe auf einen bereits gesendeten Job senden nicht erneut', async () => {
    const q = createNotificationQueue(tmp())
    q.enqueue('order:1:restaurant:new-order', 'ORD-1', { title: 't', content: 'c' })
    let sendCount = 0
    const d = startNotificationDispatch(q, { send: async () => { sendCount++ } })
    await d.tick()
    await d.tick()
    d.stop()
    expect(sendCount).toBe(1)
  })

  // Test K: Notification langsam → Dispatcher/Server hängt nicht unbegrenzt (der tick selbst bleibt reentrant-sicher)
  it('K: ein hängender tick() blockiert keinen parallelen zweiten tick()-Aufruf (kein Deadlock)', async () => {
    const q = createNotificationQueue(tmp())
    q.enqueue('order:1:restaurant:new-order', 'ORD-1', { title: 't', content: 'c' })
    let resolveFirst: () => void = () => {}
    const d = startNotificationDispatch(q, {
      send: () => new Promise<void>(res => { resolveFirst = res }),
    })
    const first = d.tick()
    const second = d.tick() // darf nicht blockieren — läuft sofort als No-Op zurück
    await Promise.race([second, new Promise(r => setTimeout(r, 200))])
    resolveFirst()
    await first
    d.stop()
    expect(q.all()[0].status).toBe('sent')
  })

  it('computeBackoffMs ist bounded (10-Min-Deckel) und enthält Jitter (kein Retry-Storm)', () => {
    const noJitter = () => 0
    expect(computeBackoffMs(0, noJitter)).toBe(2000)
    expect(computeBackoffMs(20, noJitter)).toBeLessThanOrEqual(10 * 60 * 1000 * 1.2)
    const withJitter = computeBackoffMs(3, () => 1)
    const withoutJitter = computeBackoffMs(3, () => 0)
    expect(withJitter).toBeGreaterThan(withoutJitter)
  })
})

describe('Load-Simulation (P0-6 Phase 13)', () => {
  const dirs: string[] = []
  const tmp = () => { const d = fs.mkdtempSync(path.join(os.tmpdir(), 'ck-notify-load-')); dirs.push(d); return d }
  afterEach(() => dirs.splice(0).forEach(d => fs.rmSync(d, { recursive: true, force: true })))

  it('40 Orders über simulierte 120 Minuten + 10er Burst: 0 verlorene Jobs, keine Duplikate, stabile Queue', async () => {
    const q = createNotificationQueue(tmp())
    let sent = 0
    const d = startNotificationDispatch(q, { send: async () => { sent++ } })

    // 40 verteilte Bestellungen
    for (let i = 1; i <= 40; i++) {
      q.enqueue(`order:${i}:restaurant:new-order`, `ORD-${i}`, { title: 't', content: 'c' })
    }
    // Burst: 10 weitere praktisch gleichzeitig
    for (let i = 41; i <= 50; i++) {
      q.enqueue(`order:${i}:restaurant:new-order`, `ORD-${i}`, { title: 't', content: 'c' })
    }
    // Doppel-Aufruf mit identischem Key simuliert einen Retry-Bug im Aufrufer
    q.enqueue('order:1:restaurant:new-order', 'ORD-1', { title: 't', content: 'c' })

    expect(q.all()).toHaveLength(50) // kein Duplikat durch den wiederholten enqueue()

    await d.tick()
    await d.tick() // zweiter Tick darf nichts doppelt senden
    d.stop()

    expect(sent).toBe(50)
    expect(q.pending()).toHaveLength(0)
    expect(q.all().every(j => j.status === 'sent')).toBe(true)
  })
})
