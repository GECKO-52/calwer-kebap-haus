import pino from "pino";

const logger = pino({ level: "warn" });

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

  // P0-6 Phase 11: Produktion darf Notification-Ausfall niemals stillschweigend
  // als "deaktiviert" interpretieren. ORDER_SIDE_EFFECTS=on in production OHNE
  // Notification-Zugangsdaten bedeutet: JEDE Bestellung würde einen permanent
  // fehlschlagenden Notification-Job erzeugen, ohne dass das vor dem Start
  // auffällt — also fail-fast statt das erst im Betrieb zu entdecken.
  const isProduction = env.NODE_ENV === "production";
  const sideEffectsOn = env.ORDER_SIDE_EFFECTS !== "off";
  if (isProduction && sideEffectsOn && (!env.BUILT_IN_FORGE_API_URL || !env.BUILT_IN_FORGE_API_KEY)) {
    logger.fatal(
      "\n\n🔴 Produktion mit ORDER_SIDE_EFFECTS=on, aber Notification-Service nicht konfiguriert:\n" +
      "  BUILT_IN_FORGE_API_URL / BUILT_IN_FORGE_API_KEY fehlen.\n" +
      "  Der Push-Alarm an den Betreiber würde bei jeder Bestellung dauerhaft fehlschlagen\n" +
      "  (Küchendrucker ist ein separater Kanal und davon unabhängig; Admin-Dashboard-Poll bliebe als einziger Fallback).\n" +
      "  → Zugangsdaten setzen, oder ORDER_SIDE_EFFECTS=off für bewussten Testbetrieb.\n",
    );
    process.exit(1);
  }
  if (!isProduction && sideEffectsOn && (!env.BUILT_IN_FORGE_API_URL || !env.BUILT_IN_FORGE_API_KEY)) {
    logger.warn(
      "🟡 Notification-Service nicht konfiguriert (BUILT_IN_FORGE_API_URL/KEY) — " +
      "Notification-Jobs werden in Dev als failed_permanent sichtbar, aber nicht blockierend (Mock/Disabled-Modus).",
    );
  }
}
