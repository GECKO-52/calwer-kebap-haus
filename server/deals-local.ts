import path from 'path'
import fs from 'fs'
import type { Deal } from '../shared/deals'
import { resolveDataDir } from './_core/data-dir'

const DATA_DIR = resolveDataDir()
if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true })

const DEALS_FILE = path.join(DATA_DIR, 'deals.json')

function readDeals(): Deal[] {
  try {
    if (!fs.existsSync(DEALS_FILE)) return []
    return JSON.parse(fs.readFileSync(DEALS_FILE, 'utf8'))
  } catch {
    return []
  }
}

function writeDeals(deals: Deal[]): void {
  fs.writeFileSync(DEALS_FILE, JSON.stringify(deals, null, 2))
}

export function localDealsGetAll(): Deal[] {
  return readDeals().sort((a, b) => a.sortOrder - b.sortOrder)
}

export function localDealsGetById(id: string): Deal | null {
  return readDeals().find(d => d.id === id) ?? null
}

export function localDealsCreate(deal: Deal): Deal {
  const deals = readDeals()
  deals.push(deal)
  writeDeals(deals)
  return deal
}

export function localDealsUpdate(id: string, update: Partial<Omit<Deal, 'id'>>): Deal | null {
  const deals = readDeals()
  const idx = deals.findIndex(d => d.id === id)
  if (idx === -1) return null
  deals[idx] = { ...deals[idx], ...update }
  writeDeals(deals)
  return deals[idx]
}

export function localDealsDelete(id: string): boolean {
  const deals = readDeals()
  const filtered = deals.filter(d => d.id !== id)
  if (filtered.length === deals.length) return false
  writeDeals(filtered)
  return true
}
