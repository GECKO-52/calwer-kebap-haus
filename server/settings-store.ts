import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { DEFAULT_SETTINGS, ShopSettingsSchema, type ShopSettings } from '../shared/settings';

/**
 * Lokaler Speicher für Laden-Einstellungen (bis Supabase wieder steht).
 * - atomar: erst temporäre Datei, dann rename → nie halb geschriebene JSON
 * - validiert beim Lesen UND Schreiben; kaputte Datei → sichere Defaults + Log
 * - Audit-Log (JSONL, append-only): wer hat wann was geändert (ISO 27001 A.8.15)
 */
export interface SettingsStore {
  get(): { settings: ShopSettings; version: string; updatedAt: string | null };
  update(next: unknown, actor: string): { settings: ShopSettings; version: string };
}

const versionOf = (s: ShopSettings) =>
  createHash('sha256').update(JSON.stringify(s)).digest('hex').slice(0, 12);

export function createFileSettingsStore(dir = path.join(process.cwd(), 'data')): SettingsStore {
  const file = path.join(dir, 'settings.json');
  const audit = path.join(dir, 'settings-audit.jsonl');
  fs.mkdirSync(dir, { recursive: true });

  function read(): { settings: ShopSettings; updatedAt: string | null } {
    try {
      if (!fs.existsSync(file)) return { settings: DEFAULT_SETTINGS, updatedAt: null };
      const raw = JSON.parse(fs.readFileSync(file, 'utf8'));
      const parsed = ShopSettingsSchema.safeParse(raw.settings);
      if (!parsed.success) throw new Error('settings.json ungültig: ' + parsed.error.message);
      return { settings: parsed.data, updatedAt: raw.updatedAt ?? null };
    } catch (err) {
      console.error('[settings] Datei unlesbar, nutze Defaults', err);
      return { settings: DEFAULT_SETTINGS, updatedAt: null };
    }
  }

  return {
    get() {
      const { settings, updatedAt } = read();
      return { settings, version: versionOf(settings), updatedAt };
    },
    update(next, actor) {
      const parsed = ShopSettingsSchema.parse(next); // wirft ZodError bei ungültigen Werten
      const before = read().settings;
      const updatedAt = new Date().toISOString();
      const tmp = `${file}.${process.pid}.tmp`;
      fs.writeFileSync(tmp, JSON.stringify({ settings: parsed, updatedAt }, null, 2), { mode: 0o600 });
      fs.renameSync(tmp, file);

      const changes = Object.keys(parsed).filter(
        k => JSON.stringify((before as Record<string, unknown>)[k]) !== JSON.stringify((parsed as Record<string, unknown>)[k]),
      );
      if (changes.length) {
        const entry = {
          at: updatedAt,
          actor,
          changes: Object.fromEntries(
            changes.map(k => [k, { from: (before as Record<string, unknown>)[k], to: (parsed as Record<string, unknown>)[k] }]),
          ),
        };
        fs.appendFileSync(audit, JSON.stringify(entry) + '\n', { mode: 0o600 });
      }
      return { settings: parsed, version: versionOf(parsed) };
    },
  };
}
