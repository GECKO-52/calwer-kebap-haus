-- Atomare Scan-Zählung für QR-Hub.
-- Warum Funktion: PostgREST/supabase-js kennt kein "UPDATE col = col + 1".
-- Ohne Atomic-Increment würde bei parallelen Scans einer verloren gehen
-- (klassisches read-modify-write race).
-- SECURITY DEFINER: Funktion läuft mit Owner-Rechten, respektiert aber
-- active=TRUE-Filter — ein inaktiver Slug erhöht niemals seinen Counter.

CREATE OR REPLACE FUNCTION record_qr_scan(slug_arg TEXT, at_arg TIMESTAMPTZ)
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  new_count INTEGER;
BEGIN
  UPDATE "qr_codes"
     SET "scansTotal" = "scansTotal" + 1,
         "lastScanAt" = at_arg,
         "updatedAt"  = NOW()
   WHERE slug = slug_arg AND active = TRUE
  RETURNING "scansTotal" INTO new_count;
  RETURN new_count;  -- NULL wenn kein Match (unknown oder inactive)
END;
$$;

GRANT EXECUTE ON FUNCTION record_qr_scan(TEXT, TIMESTAMPTZ) TO anon, authenticated, service_role;
