import path from 'path'
import fs from 'fs'
import { resolveDataDir } from './_core/data-dir'

const DATA_DIR = resolveDataDir()
if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true })

const GAMIFICATION_FILE = path.join(DATA_DIR, 'gamification.json')

export interface LocalGamificationRecord {
  phoneHash: string
  currentXp: number
  tierLevel: string
  totalOrders: number
  stampsRedeemed: number
  streakWeeks: number
  lastOrderAt: string | null
  unlockedAchievements: string[]
  createdAt: string
  updatedAt: string
}

function readAll(): LocalGamificationRecord[] {
  try {
    if (!fs.existsSync(GAMIFICATION_FILE)) return []
    return JSON.parse(fs.readFileSync(GAMIFICATION_FILE, 'utf8'))
  } catch {
    return []
  }
}

function writeAll(records: LocalGamificationRecord[]): void {
  fs.writeFileSync(GAMIFICATION_FILE, JSON.stringify(records, null, 2))
}

export function localGamificationGet(phoneHash: string): LocalGamificationRecord | null {
  return readAll().find(r => r.phoneHash === phoneHash) ?? null
}

export function localGamificationUpsert(
  phoneHash: string,
  update: Partial<Omit<LocalGamificationRecord, 'phoneHash' | 'createdAt'>>,
): LocalGamificationRecord {
  const records = readAll()
  const now = new Date().toISOString()
  const idx = records.findIndex(r => r.phoneHash === phoneHash)

  if (idx >= 0) {
    records[idx] = { ...records[idx], ...update, updatedAt: now }
    writeAll(records)
    return records[idx]
  }

  const fresh: LocalGamificationRecord = {
    phoneHash,
    currentXp: 0,
    tierLevel: 'hungrig',
    totalOrders: 0,
    stampsRedeemed: 0,
    streakWeeks: 0,
    lastOrderAt: null,
    unlockedAchievements: [],
    createdAt: now,
    updatedAt: now,
    ...update,
  }
  records.push(fresh)
  writeAll(records)
  return fresh
}
