// G1 Test-Isolation Gate: läuft pro Testdatei (Vitest isoliert Module standardmäßig
// pro Datei), VOR dem ersten Import von orders-local.ts/loyalty-ledger.ts/etc. Jede
// Testdatei bekommt dadurch ihr eigenes, frisches data/-Verzeichnis statt des echten
// Projekt-data/-Ordners — keine Race Conditions mehr zwischen parallelen Testdateien,
// unabhängig von Reihenfolge, Wiederholungszahl oder Vitest-Parallelität. Siehe
// server/_core/data-dir.ts (Produktion ist unverändert: dort ist CALWER_DATA_DIR nie
// gesetzt).
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterAll } from 'vitest';

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'calwer-test-data-'));
process.env.CALWER_DATA_DIR = dir;

afterAll(() => {
  fs.rmSync(dir, { recursive: true, force: true });
});
