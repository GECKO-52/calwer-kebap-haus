import { motion } from 'framer-motion';
import { ArrowLeft, Bot, ShieldCheck, UserCog } from 'lucide-react';
import { Link } from 'wouter';

export default function KiTransparenz() {
  return (
    <div className="min-h-screen bg-background">
      <div className="container max-w-2xl py-12">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
        >
          <Link href="/">
            <a className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-primary mb-8 transition-colors">
              <ArrowLeft className="w-4 h-4" />
              Zurück zur Speisekarte
            </a>
          </Link>

          <div className="flex items-center gap-3 mb-2">
            <Bot className="w-8 h-8 text-primary" />
            <h1 className="text-3xl font-bold text-primary">KI-Transparenz</h1>
          </div>
          <p className="text-sm text-muted-foreground mb-8">
            Information gemäß Art. 50 EU-Verordnung 2024/1689 (EU AI Act)
          </p>

          <div className="space-y-6 text-sm text-muted-foreground leading-relaxed">
            <section className="rounded-lg border border-primary/30 bg-primary/5 p-4">
              <p className="text-foreground font-medium">
                Hinweis: Auf dieser Website kommunizieren Sie mit einem Künstliche-Intelligenz-System
                („Usta"), nicht mit einem menschlichen Mitarbeiter.
              </p>
            </section>

            <section>
              <h2 className="text-base font-semibold text-foreground mb-2">1. Was ist „Usta"?</h2>
              <p>
                „Usta" ist unser KI-gestützter Bestellassistent. Er nimmt Ihre Bestellung in Text-
                oder Sprachform entgegen, beantwortet Fragen zur Speisekarte und übergibt
                bestätigte Bestellungen an unser Küchen-/Kassensystem.
              </p>
            </section>

            <section>
              <h2 className="text-base font-semibold text-foreground mb-2">2. Eingesetzte Technologien</h2>
              <ul className="list-disc list-inside space-y-1">
                <li><strong>Text-Modell:</strong> Claude (Anthropic PBC, USA) — Verständnis, Dialog, Bestellextraktion</li>
                <li><strong>Sprach-Modell:</strong> ElevenLabs (USA) — Spracheingabe und Sprachausgabe</li>
                <li><strong>Validierung:</strong> Eigene Middleware prüft jede generierte Bestellung gegen unsere reale Produktdatenbank, um KI-Halluzinationen zu blockieren.</li>
              </ul>
            </section>

            <section>
              <h2 className="text-base font-semibold text-foreground mb-2">3. Risikoeinstufung (EU AI Act)</h2>
              <p>
                Der Assistent gilt als KI-System mit <strong>begrenztem Risiko</strong>
                (Limited Risk). Es findet keine biometrische Identifikation, kein Social
                Scoring und keine automatisierte Entscheidung mit rechtlicher Wirkung statt
                (Art. 22 DSGVO).
              </p>
            </section>

            <section>
              <h2 className="text-base font-semibold text-foreground mb-2 flex items-center gap-2">
                <ShieldCheck className="w-4 h-4" /> 4. Schutzmaßnahmen
              </h2>
              <ul className="list-disc list-inside space-y-1">
                <li>Halluzinations-Schutz: Bestellungen werden nur mit existierenden Produkten akzeptiert.</li>
                <li>Prompt-Injection-Schutz: System-Anweisungen sind isoliert.</li>
                <li>Rate-Limiting: Schutz vor missbräuchlicher Nutzung.</li>
                <li>Logging: Interaktionen werden anonymisiert protokolliert (30 Tage Aufbewahrung) zur Qualitätssicherung.</li>
                <li>Trennung von Betriebs- und Trainingsdaten: Ihre Eingaben werden nicht ohne Ihre ausdrückliche Einwilligung zum Modell-Training verwendet.</li>
              </ul>
            </section>

            <section>
              <h2 className="text-base font-semibold text-foreground mb-2 flex items-center gap-2">
                <UserCog className="w-4 h-4" /> 5. Wechsel zu einem Menschen
              </h2>
              <p>
                Sie können jederzeit zu einem menschlichen Mitarbeiter wechseln. Sagen oder
                schreiben Sie einfach „Mitarbeiter", „Mensch" oder rufen Sie uns direkt an
                unter <a href="tel:+497051927587" className="text-primary underline">+49 7051 927587</a>.
              </p>
            </section>

            <section>
              <h2 className="text-base font-semibold text-foreground mb-2">6. Ihre Rechte</h2>
              <p>
                Sie haben das Recht auf Information, Auskunft, Berichtigung und Löschung Ihrer
                Daten (siehe <Link href="/datenschutz"><a className="text-primary underline">Datenschutzerklärung</a></Link>).
                Bei Bedenken zur KI-Nutzung erreichen Sie uns unter
                <a href="mailto:datenschutz@calwer-kebap.de" className="text-primary underline ml-1">datenschutz@calwer-kebap.de</a>.
              </p>
            </section>

            <section>
              <h2 className="text-base font-semibold text-foreground mb-2">7. Zuständige Aufsicht</h2>
              <p>
                EU-AI-Act-Aufsicht (national in Vorbereitung) sowie der Landesbeauftragte für
                Datenschutz und Informationsfreiheit Baden-Württemberg.
              </p>
            </section>

            <p className="text-xs italic mt-8">Stand: April 2026 · Modell-Version: Claude Sonnet · Prompt-Version: usta-v1</p>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
