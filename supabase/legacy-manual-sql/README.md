# Legacy Manual SQL — Archiv, keine aktive Migrationsquelle

Diese 14 Dateien lagen bis zum 02.12.2026 lose im Repo-Root (Dez. 2025 – Juni 2026).
Sie wurden vermutlich manuell über den Supabase SQL Editor ausgeführt — ob und
wann genau, ist nicht mehr rekonstruierbar. Keine von ihnen ist Teil der
versionierten Migrationskette in `supabase/migrations/`.

**Nicht blind erneut ausführen.** Mehrere Dateien überschneiden sich inhaltlich
(z. B. `supabase-setup.sql` / `supabase-setup-fixed.sql` / `supabase-setup-complete.sql`,
oder die verschiedenen `fix-*`/`update-*`-Varianten für Bilder und Preise) und
könnten gegen den heutigen, live gepflegten Datenbestand (Produkte/Preise/Bilder,
seit über die Admin-UI verwaltet) veraltete Werte zurückschreiben.

Grund für die Archivierung: `BUILD-PLAN-P0-P1-2026-11.md` (G0.3) stellte fest,
dass die reale RLS-Policy-Lage unklar war, solange lose SQL-Dateien im Root
neben der echten Migrationskette existierten. Dieses Verzeichnis macht die
Trennung sichtbar, statt die Dateien (mit unbekanntem Anwendungsstatus) in
`supabase/migrations/` einzureihen, wo sie fälschlich als Teil der aktiven
Kette erscheinen würden.

Einzige aktive Quelle für Schema/RLS: `supabase/migrations/`.
