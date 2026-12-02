-- Voice-Agent-Verwaltung: mehrere parallele Usta-Agents mit eigenem Zweck
-- (Bestellung, Reklamation, Beratung). Die echte Gesprächslogik läuft bei
-- ElevenLabs, hier werden nur Metadaten + Conversation-Historie persistiert.

CREATE TABLE IF NOT EXISTS "voice_agents" (
  id SERIAL PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  purpose VARCHAR(80) NOT NULL
    CHECK (purpose IN ('bestellung', 'reklamation', 'beratung', 'allgemein', 'custom')),
  "elevenlabsAgentId" VARCHAR(64),
  "systemPrompt" TEXT,
  "voiceId" VARCHAR(64),
  "phoneNumber" VARCHAR(32),
  active BOOLEAN NOT NULL DEFAULT TRUE,
  "tenantId" INTEGER,
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_voice_agents_active ON "voice_agents" (active);
CREATE INDEX IF NOT EXISTS idx_voice_agents_tenant ON "voice_agents" ("tenantId");

CREATE TABLE IF NOT EXISTS "voice_conversations" (
  id SERIAL PRIMARY KEY,
  "agentId" INTEGER REFERENCES "voice_agents"(id) ON DELETE SET NULL,
  "elevenlabsConversationId" VARCHAR(120) NOT NULL UNIQUE,
  "customerPhone" VARCHAR(32),
  "startedAt" TIMESTAMPTZ NOT NULL,
  "endedAt" TIMESTAMPTZ,
  "durationSeconds" INTEGER,
  status VARCHAR(20) NOT NULL DEFAULT 'active'
    CHECK (status IN ('active', 'completed', 'failed', 'abandoned')),
  transcript JSONB,
  outcome VARCHAR(60),
  "orderCreated" BOOLEAN DEFAULT FALSE,
  "orderId" INTEGER,
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_voice_conv_agent ON "voice_conversations" ("agentId");
CREATE INDEX IF NOT EXISTS idx_voice_conv_started ON "voice_conversations" ("startedAt" DESC);
CREATE INDEX IF NOT EXISTS idx_voice_conv_status ON "voice_conversations" (status);

ALTER TABLE "voice_agents" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "voice_conversations" ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "anon_read_active_agents" ON "voice_agents";
CREATE POLICY "anon_read_active_agents" ON "voice_agents"
  FOR SELECT USING (active = TRUE);
DROP POLICY IF EXISTS "service_role_agents_all" ON "voice_agents";
CREATE POLICY "service_role_agents_all" ON "voice_agents"
  FOR ALL USING (true);

DROP POLICY IF EXISTS "service_role_conversations_all" ON "voice_conversations";
CREATE POLICY "service_role_conversations_all" ON "voice_conversations"
  FOR ALL USING (true);

DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'voice_agents'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE "voice_agents";
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'voice_conversations'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE "voice_conversations";
  END IF;
END $$;

-- Seed: bestehender Usta-Agent als Tenant-1-Default-Agent
INSERT INTO "voice_agents" (name, purpose, "elevenlabsAgentId", active)
VALUES ('Usta (Allgemein)', 'allgemein', 'm6IJOp9dy6wo8QBMrhwj', TRUE)
ON CONFLICT DO NOTHING;
