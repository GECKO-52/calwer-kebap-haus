-- QR-Hub: universelle QR-Slugs mit Scan-Tracking
-- Deckt Marketing-QR (Flyer, Karton, Plakat, Social) + optionalen Tisch-Modus ab.
-- Atomic counter via UPDATE ... SET scansTotal = scansTotal + 1 (race-frei).

CREATE TABLE IF NOT EXISTS "qr_codes" (
  id SERIAL PRIMARY KEY,
  slug VARCHAR(16) NOT NULL UNIQUE,
  "tenantId" INTEGER,
  type VARCHAR(16) NOT NULL
    CHECK (type IN ('table', 'flyer', 'poster', 'karton', 'social', 'custom')),
  "targetPath" TEXT NOT NULL DEFAULT '/',
  "scansTotal" INTEGER NOT NULL DEFAULT 0,
  "lastScanAt" TIMESTAMPTZ,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  "tableId" INTEGER,
  label VARCHAR(120),
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_qr_slug_active ON "qr_codes" (slug) WHERE active;
CREATE INDEX IF NOT EXISTS idx_qr_tenant ON "qr_codes" ("tenantId");
CREATE INDEX IF NOT EXISTS idx_qr_type ON "qr_codes" (type);

ALTER TABLE "qr_codes" ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "anon_read_active" ON "qr_codes";
CREATE POLICY "anon_read_active" ON "qr_codes"
  FOR SELECT USING (active = TRUE);

DROP POLICY IF EXISTS "service_role_all" ON "qr_codes";
CREATE POLICY "service_role_all" ON "qr_codes"
  FOR ALL USING (true);

DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'qr_codes'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE "qr_codes";
  END IF;
END $$;
