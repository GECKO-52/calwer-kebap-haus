-- Fund 02.12.2026 (Live-Verifikation gegen das neu aktivierte Projekt
-- ufakcslseaeqmvtpnrqe, per anon-Key direkt getestet): Trotz erfolgreich
-- durchgelaufener 20261110_close_order_trust_boundary.sql blieben orders/
-- orderItems komplett offen — die reale DB hatte abweichend benannte,
-- historisch gewachsene Policies ("Admin kann alle Bestellungen lesen",
-- "orders updatable by anon", "orderItems insertable/readable by anon"),
-- die von keinem DROP POLICY IF EXISTS der bisherigen Migrationen erfasst
-- wurden (Namen passten nicht). Per anon-Key live reproduziert: SELECT gab
-- volle PII zurück, INSERT auf orders gelang mit HTTP 201.
--
-- Zusätzlicher Fund: "orders_service_all"/"orderitems_service_all" selbst
-- waren fehlerhaft — USING prüfte auth.role() = 'service_role', WITH CHECK
-- stand aber auf `true`. Bei INSERT wertet Postgres für ALL-Policies nur
-- WITH CHECK aus, nicht USING — die Rollenprüfung griff bei INSERT also
-- nie. Das war die tatsächliche Lücke hinter dem erfolgreichen anon-Insert.

DROP POLICY IF EXISTS "Admin kann alle Bestellungen lesen" ON orders;
DROP POLICY IF EXISTS "orders updatable by anon" ON orders;
DROP POLICY IF EXISTS "orderItems insertable by anon" ON "orderItems";
DROP POLICY IF EXISTS "orderItems readable by anon" ON "orderItems";

DROP POLICY IF EXISTS orders_service_all ON orders;
CREATE POLICY orders_service_all ON orders
  FOR ALL
  USING (auth.role() = 'service_role')
  WITH CHECK (auth.role() = 'service_role');

DROP POLICY IF EXISTS orderitems_service_all ON "orderItems";
CREATE POLICY orderitems_service_all ON "orderItems"
  FOR ALL
  USING (auth.role() = 'service_role')
  WITH CHECK (auth.role() = 'service_role');
