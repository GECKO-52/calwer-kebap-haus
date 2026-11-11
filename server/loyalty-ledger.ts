// Append-only, auditierbares Loyalty-Ledger (P0-4). Ersetzt den vorherigen Ansatz
// "currentXp direkt mutieren" — jede wertverändernde Aktion ist ein Event mit
// eindeutigem idempotencyKey. Der Saldo ist abgeleitet (SUM der Events), nie ein
// unabhängig mutierbarer Zähler, siehe Phase 11 "XP_BALANCE = SUM(valid ledger entries)".
import path from 'path';
import fs from 'fs';
import { resolveDataDir } from './_core/data-dir';

const DATA_DIR = resolveDataDir();
if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });

const LEDGER_FILE = path.join(DATA_DIR, 'loyalty_ledger.json');

export type LoyaltyEventType = 'xp_grant' | 'redemption';

export interface LoyaltyEvent {
  id: number;
  phoneHash: string;
  type: LoyaltyEventType;
  /** z.B. XP-Reason ('order_placed') oder 'stamp_card' */
  source: string;
  /** z.B. 'order:42:delivered:order_placed' oder 'stamp:<hash>:redemption:3' — menschenlesbare Ursache */
  sourceReference: string;
  pointsDelta: number;
  createdAt: string;
  /** Eindeutig pro Ursache — zweiter appendIfNew() mit demselben Key ist ein No-Op (Phase 5). */
  idempotencyKey: string;
}

function readAll(): LoyaltyEvent[] {
  try {
    if (!fs.existsSync(LEDGER_FILE)) return [];
    return JSON.parse(fs.readFileSync(LEDGER_FILE, 'utf8'));
  } catch {
    return [];
  }
}

function writeAll(events: LoyaltyEvent[]): void {
  fs.writeFileSync(LEDGER_FILE, JSON.stringify(events, null, 2));
}

/**
 * Hängt ein Event an, sofern dessen idempotencyKey noch nicht existiert.
 * Vollständig synchron (keine awaits) — innerhalb eines Node-Prozesses kann daher
 * keine zweite Anfrage zwischen Lesen und Schreiben interleaven; das ist die reale
 * Atomaritätsgarantie, nicht nur Zufall (gilt auch bei "parallelen" Promise.all-Aufrufen).
 */
export function appendIfNew(
  input: Omit<LoyaltyEvent, 'id' | 'createdAt'>,
): { applied: boolean; event: LoyaltyEvent } {
  const events = readAll();
  const existing = events.find(e => e.idempotencyKey === input.idempotencyKey);
  if (existing) return { applied: false, event: existing };

  const id = events.reduce((max, e) => Math.max(max, e.id), 0) + 1;
  const event: LoyaltyEvent = { ...input, id, createdAt: new Date().toISOString() };
  writeAll([...events, event]);
  return { applied: true, event };
}

/** XP_BALANCE = SUM(valid ledger entries) — niemals ein separat mutierbarer Zähler. */
export function getBalance(phoneHash: string): number {
  return readAll()
    .filter(e => e.phoneHash === phoneHash && e.type === 'xp_grant')
    .reduce((sum, e) => sum + e.pointsDelta, 0);
}

export function getLedgerForHash(phoneHash: string): LoyaltyEvent[] {
  return readAll().filter(e => e.phoneHash === phoneHash);
}

export function hasIdempotencyKey(idempotencyKey: string): boolean {
  return readAll().some(e => e.idempotencyKey === idempotencyKey);
}
