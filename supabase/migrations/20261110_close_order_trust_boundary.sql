-- P0-2: Order Trust Boundary schließen (2026-11-10).
--
-- Befund (verifiziert im Code, siehe BUILD-PLAN-P0-P1-2026-11.md):
--   supabase-setup.sql und supabase/migrations/20260617_categories_products.sql
--   legen für "orders"/"orderItems" Policies mit USING(true)/WITH CHECK(true) an.
--   Damit kann JEDER mit dem öffentlichen VITE_SUPABASE_ANON_KEY beliebige
--   Bestellungen anlegen (Preis/Rabatt frei wählbar) und ALLE Bestellungen
--   aller Kunden lesen (Name, Telefon, Adresse, Zahlstatus). Gleiches Muster
--   bei "userGamification" (anon_read_own, de facto USING(true)).
--
-- Fix: deny-by-default für anon/authenticated. Einziger Schreib-/Lesezugriff
-- ist service_role (serverseitig, Service-Role-Key nie im Client-Bundle).
-- Der öffentliche Bestellpfad läuft ausschließlich über POST /api/orders
-- (server-validiert) bzw. die PII-freien Scan-Endpunkte für den Fahrer-QR-Flow.
--
-- Hinweis: Dieses Projekt (ufakcslseaeqmvtpnrqe) ist Stand 2026-11-10 in
-- Supabase pausiert. Diese Migration kann erst nach Freischaltung per
-- `supabase db push` angewendet werden — siehe Evidence Matrix.

-- --- orders / orderItems: alte, permissive Policies entfernen -------------
DROP POLICY IF EXISTS "Bestellungen können erstellt werden" ON orders;
DROP POLICY IF EXISTS "Bestellpositionen können erstellt werden" ON "orderItems";
DROP POLICY IF EXISTS orders_insert ON orders;
DROP POLICY IF EXISTS orders_read ON orders;
DROP POLICY IF EXISTS orderitems_insert ON "orderItems";
DROP POLICY IF EXISTS orderitems_read ON "orderItems";

-- Deny-by-default sicherstellen (idempotent, falls RLS nicht schon aktiv ist).
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE "orderItems" ENABLE ROW LEVEL SECURITY;

-- Einziger verbleibender Zugriff: service_role (serverseitig).
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'orders' AND policyname = 'orders_service_all') THEN
    CREATE POLICY orders_service_all ON orders FOR ALL USING (auth.role() = 'service_role') WITH CHECK (auth.role() = 'service_role');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'orderItems' AND policyname = 'orderitems_service_all') THEN
    CREATE POLICY orderitems_service_all ON "orderItems" FOR ALL USING (auth.role() = 'service_role') WITH CHECK (auth.role() = 'service_role');
  END IF;
END $$;

-- --- userGamification: irreführende "anon_read_own"-Policy entfernen ------
-- Policy hieß "anon_read_own", war aber USING(true) — las JEDEN Datensatz,
-- nicht nur den eigenen. Es existiert aktuell keine belastbare Kunden-Identität
-- (kein Supabase-Auth-Login für Gäste), daher keine Ersatz-"eigene Zeile"-Policy,
-- sondern vollständige Sperre für anon. Lesen nur noch über
-- GET /api/gamification/status/:phoneHash (service_role, serverseitig).
DROP POLICY IF EXISTS "anon_read_own" ON "userGamification";

-- Bug gefunden bei der Migrations-Review (G1): 20260416_gamification.sql legt bereits
-- eine Policy namens "service_role_all" an — aber als `FOR ALL USING (true)` OHNE
-- Rollen-Check. Ohne dieses DROP würde der IF-NOT-EXISTS-Guard unten nur den NAMEN
-- prüfen, die falsche (für jede Rolle gültige) Alt-Policy stehen lassen und den
-- eigentlichen Fix stillschweigend überspringen.
DROP POLICY IF EXISTS "service_role_all" ON "userGamification";

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'userGamification' AND policyname = 'service_role_all') THEN
    CREATE POLICY "service_role_all" ON "userGamification" FOR ALL USING (auth.role() = 'service_role') WITH CHECK (auth.role() = 'service_role');
  END IF;
END $$;
