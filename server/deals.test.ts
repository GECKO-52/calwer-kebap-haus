import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import fs from 'fs'
import path from 'path'
import {
  localDealsGetAll,
  localDealsCreate,
  localDealsUpdate,
  localDealsDelete,
  localDealsGetById,
} from './deals-local'
import type { Deal } from '../shared/deals'
import { resolveDataDir } from './_core/data-dir'

const DATA_DIR = resolveDataDir()
const DEALS_FILE = path.join(DATA_DIR, 'deals.json')

const testDeal: Deal = {
  id: 'test-deal-1',
  title: 'Döner + Cola',
  description: 'Sparmenü',
  discountType: 'fixed_price',
  discountValue: 750,
  productIds: [1, 5],
  active: true,
  sortOrder: 0,
}

describe('deals-local CRUD', () => {
  let backup: string | null = null

  beforeEach(() => {
    try {
      backup = fs.existsSync(DEALS_FILE) ? fs.readFileSync(DEALS_FILE, 'utf8') : null
    } catch { backup = null }
    if (fs.existsSync(DEALS_FILE)) fs.unlinkSync(DEALS_FILE)
  })

  afterEach(() => {
    if (backup !== null) fs.writeFileSync(DEALS_FILE, backup)
    else if (fs.existsSync(DEALS_FILE)) fs.unlinkSync(DEALS_FILE)
  })

  it('getAll gibt leeres Array wenn keine Deals', () => {
    expect(localDealsGetAll()).toEqual([])
  })

  it('create + getAll roundtrip', () => {
    localDealsCreate(testDeal)
    const all = localDealsGetAll()
    expect(all).toHaveLength(1)
    expect(all[0].id).toBe('test-deal-1')
    expect(all[0].title).toBe('Döner + Cola')
  })

  it('getById findet erstellten Deal', () => {
    localDealsCreate(testDeal)
    const found = localDealsGetById('test-deal-1')
    expect(found).not.toBeNull()
    expect(found!.title).toBe('Döner + Cola')
  })

  it('update ändert Felder', () => {
    localDealsCreate(testDeal)
    const updated = localDealsUpdate('test-deal-1', { title: 'Mega-Menü', active: false })
    expect(updated).not.toBeNull()
    expect(updated!.title).toBe('Mega-Menü')
    expect(updated!.active).toBe(false)
    expect(updated!.discountValue).toBe(750)
  })

  it('update gibt null für unbekannte ID', () => {
    expect(localDealsUpdate('nope', { title: 'x' })).toBeNull()
  })

  it('delete entfernt Deal', () => {
    localDealsCreate(testDeal)
    expect(localDealsDelete('test-deal-1')).toBe(true)
    expect(localDealsGetAll()).toHaveLength(0)
  })

  it('delete gibt false für unbekannte ID', () => {
    expect(localDealsDelete('nope')).toBe(false)
  })

  it('sortiert nach sortOrder', () => {
    localDealsCreate({ ...testDeal, id: 'b', sortOrder: 2 })
    localDealsCreate({ ...testDeal, id: 'a', sortOrder: 1 })
    const all = localDealsGetAll()
    expect(all[0].id).toBe('a')
    expect(all[1].id).toBe('b')
  })
})
