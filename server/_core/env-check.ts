import pino from "pino";

const logger = pino({ level: "error" });

const REQUIRED_ENV: Record<string, string> = {
  VITE_SUPABASE_URL: "Supabase → Settings → API → Project URL",
  VITE_SUPABASE_ANON_KEY: "Supabase → Settings → API → anon key",
};

export function checkRequiredEnv(env: NodeJS.ProcessEnv = process.env): void {
  const missing = Object.entries(REQUIRED_ENV)
    .filter(([k]) => !env[k])
    .map(([k, hint]) => `  ${k}  →  ${hint}`);
  if (missing.length) {
    logger.fatal(`\n\n🔴 Pflicht-Umgebungsvariablen fehlen:\n${missing.join("\n")}\n\nKopiere .env.example nach .env und fülle alle Werte aus.\n`);
    process.exit(1);
  }
}
