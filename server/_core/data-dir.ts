import path from 'node:path';

// Test-Isolation (G1 Gate): Vitest setzt CALWER_DATA_DIR pro Testdatei auf ein frisches
// Temp-Verzeichnis (server/vitest.setup.server.ts), damit parallele Testdateien nicht
// denselben data/*.json-Store auf der Platte teilen. Produktion setzt diese Variable nie
// und bekommt exakt den bisherigen Pfad.
export function resolveDataDir(): string {
  const override = process.env.CALWER_DATA_DIR;
  return override ? path.resolve(override) : path.join(process.cwd(), 'data');
}
