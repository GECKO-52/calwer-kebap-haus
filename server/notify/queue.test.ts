import { afterEach, describe, expect, it } from 'vitest'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { createNotificationQueue } from './queue'

describe('Notification-Outbox (P0-6)', () => {
  const dirs: string[] = []
  const tmp = () => { const d = fs.mkdtempSync(path.join(os.tmpdir(), 'ck-notify-')); dirs.push(d); return d }
  afterEach(() => dirs.splice(0).forEach(d => fs.rmSync(d, { recursive: true, force: true })))

  it('enqueue persistiert sofort auf Disk (Test F: überlebt Neustart)', () => {
    const d = tmp()
    createNotificationQueue(d).enqueue('order:1:restaurant:new-order', 'ORD-1', { title: 't', content: 'c' })
    const q2 = createNotificationQueue(d)
    expect(q2.pending()).toHaveLength(1)
    expect(q2.pending()[0].orderNumber).toBe('ORD-1')
  })

  it('zweiter enqueue() mit demselben idempotencyKey erzeugt keinen zweiten Job (Test G)', () => {
    const q = createNotificationQueue(tmp())
    const a = q.enqueue('order:1:restaurant:new-order', 'ORD-1', { title: 't', content: 'c' })
    const b = q.enqueue('order:1:restaurant:new-order', 'ORD-1', { title: 't2', content: 'c2' })
    expect(b.id).toBe(a.id)
    expect(q.all()).toHaveLength(1)
  })

  it('due() liefert nur Jobs, deren Backoff-Fenster abgelaufen ist', () => {
    const q = createNotificationQueue(tmp())
    const job = q.enqueue('order:1:restaurant:new-order', 'ORD-1', { title: 't', content: 'c' })
    q.markRetry(job.id, 'timeout', new Date(Date.now() + 60_000).toISOString())
    expect(q.due(Date.now())).toHaveLength(0)
    expect(q.due(Date.now() + 61_000)).toHaveLength(1)
  })

  it('markSent setzt status + sentAt, markFailedPermanent ist terminal sichtbar', () => {
    const q = createNotificationQueue(tmp())
    const a = q.enqueue('order:1:restaurant:new-order', 'ORD-1', { title: 't', content: 'c' })
    const b = q.enqueue('order:2:restaurant:new-order', 'ORD-2', { title: 't', content: 'c' })
    q.markSent(a.id)
    q.markFailedPermanent(b.id, 'auth failure')
    const all = q.all()
    expect(all.find(j => j.id === a.id)?.status).toBe('sent')
    expect(all.find(j => j.id === b.id)?.status).toBe('failed_permanent')
    expect(q.pending()).toHaveLength(0)
  })

  it('admin retry() setzt einen failed_permanent Job zurück auf pending', () => {
    const q = createNotificationQueue(tmp())
    const a = q.enqueue('order:1:restaurant:new-order', 'ORD-1', { title: 't', content: 'c' })
    q.markFailedPermanent(a.id, 'auth failure')
    q.retry(a.id)
    expect(q.pending().map(j => j.id)).toEqual([a.id])
  })

  it('DSGVO-Retention: gesendete Jobs werden nach 24h entfernt, pending/failed_permanent bleiben', () => {
    const d = tmp()
    const q = createNotificationQueue(d)
    const sent = q.enqueue('order:1:restaurant:new-order', 'ORD-1', { title: 't', content: 'c' })
    const pending = q.enqueue('order:2:restaurant:new-order', 'ORD-2', { title: 't', content: 'c' })
    q.markSent(sent.id)
    // simulate old sentAt by rewriting file directly
    const file = path.join(d, 'notification-jobs.json')
    const jobs = JSON.parse(fs.readFileSync(file, 'utf8'))
    jobs.find((j: any) => j.id === sent.id).sentAt = new Date(Date.now() - 25 * 60 * 60 * 1000).toISOString()
    fs.writeFileSync(file, JSON.stringify(jobs))

    // any write() call re-applies the retention filter
    q.markRetry(pending.id, 'x', new Date().toISOString())
    const remaining = q.all()
    expect(remaining.find(j => j.id === sent.id)).toBeUndefined()
    expect(remaining.find(j => j.id === pending.id)).toBeDefined()
  })
})
