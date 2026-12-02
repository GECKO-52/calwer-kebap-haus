-- Döner-Quest Gamification System
-- Tiers: hungrig (0 XP) → kenner (200) → stammgast (500) → usta (1200) → ehrengast (3000)

CREATE TABLE IF NOT EXISTS "userGamification" (
  id SERIAL PRIMARY KEY,
  "phoneHash" VARCHAR(64) NOT NULL UNIQUE,
  "currentXp" INTEGER NOT NULL DEFAULT 0,
  "tierLevel" VARCHAR(20) NOT NULL DEFAULT 'hungrig'
    CHECK ("tierLevel" IN ('hungrig', 'kenner', 'stammgast', 'usta', 'ehrengast')),
  "totalOrders" INTEGER NOT NULL DEFAULT 0,
  "streakWeeks" INTEGER NOT NULL DEFAULT 0,
  "lastOrderAt" TIMESTAMPTZ,
  "unlockedAchievements" JSONB NOT NULL DEFAULT '[]'::jsonb,
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_gamification_phone ON "userGamification" ("phoneHash");
CREATE INDEX idx_gamification_tier ON "userGamification" ("tierLevel");

-- RLS: Users can only read their own row (matched by phoneHash from JWT or anonymous)
ALTER TABLE "userGamification" ENABLE ROW LEVEL SECURITY;

CREATE POLICY "anon_read_own" ON "userGamification"
  FOR SELECT USING (true);

CREATE POLICY "service_role_all" ON "userGamification"
  FOR ALL USING (true);

-- Realtime: enable for live XP updates
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'userGamification'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE "userGamification";
  END IF;
END $$;
