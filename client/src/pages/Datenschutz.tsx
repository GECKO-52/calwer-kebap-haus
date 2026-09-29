import { motion } from 'framer-motion';
import { ArrowLeft } from 'lucide-react';
import { Link } from 'wouter';

export default function Datenschutz() {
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

          <h1 className="text-3xl font-bold mb-8 text-primary">Datenschutzerklärung</h1>

          <div className="space-y-6 text-sm text-muted-foreground leading-relaxed">
            <section>
              <h2 className="text-base font-semibold text-foreground mb-2">1. Datenschutz auf einen Blick</h2>
              <h3 className="font-medium text-foreground/80 mt-3 mb-1">Allgemeine Hinweise</h3>
              <p>
                Die folgenden Hinweise geben einen einfachen Überblick darüber, was mit Ihren
                personenbezogenen Daten passiert, wenn Sie diese Website besuchen. Personenbezogene
                Daten sind alle Daten, mit denen Sie persönlich identifiziert werden können.
              </p>
            </section>

            <section>
              <h2 className="text-base font-semibold text-foreground mb-2">2. Verantwortliche Stelle</h2>
              <p>Verantwortlich für die Datenverarbeitung auf dieser Website:</p>
              <p className="mt-2">Calwer Kebap Deluxe</p>
              <p>Inselgasse 3</p>
              <p>75365 Calw</p>
              <p>Telefon: +49 7051 927587</p>
            </section>

            <section>
              <h2 className="text-base font-semibold text-foreground mb-2">3. Erhobene Daten bei Bestellungen</h2>
              <p>
                Wenn Sie eine Bestellung aufgeben, erheben wir folgende Daten, die zur
                Bestellabwicklung erforderlich sind:
              </p>
              <ul className="list-disc list-inside mt-2 space-y-1">
                <li>Name</li>
                <li>Telefonnummer</li>
                <li>E-Mail-Adresse (optional)</li>
                <li>Lieferadresse (Straße, Hausnummer, PLZ, Stadt)</li>
                <li>Bestelldetails und Zahlungsmethode</li>
              </ul>
              <p className="mt-3">
                Diese Daten werden ausschließlich zur Bearbeitung Ihrer Bestellung verwendet und
                nicht an Dritte weitergegeben, außer dies ist zur Bestellabwicklung erforderlich.
              </p>
            </section>

            <section>
              <h2 className="text-base font-semibold text-foreground mb-2">4. Speicherung und Löschung</h2>
              <p>
                Ihre Bestelldaten werden in unserer Datenbank gespeichert und nach gesetzlichen
                Aufbewahrungsfristen (10 Jahre gemäß § 147 AO) gelöscht. Eine frühere Löschung
                ist auf Anfrage möglich, soweit keine gesetzlichen Aufbewahrungspflichten entgegenstehen.
              </p>
            </section>

            <section>
              <h2 className="text-base font-semibold text-foreground mb-2">5. Cookies und lokaler Speicher</h2>
              <p>
                Diese Website verwendet den lokalen Speicher (localStorage) Ihres Browsers, um
                Ihren Warenkorb zu speichern. Nicht-essenzielle Skripte (Analyse, KI-Sprachassistent)
                werden erst nach Ihrer ausdrücklichen Einwilligung über unser Consent-Banner geladen
                (§ 25 TTDSG, Art. 6 Abs. 1 lit. a DSGVO).
              </p>
            </section>

            <section>
              <h2 className="text-base font-semibold text-foreground mb-2">5a. KI-gestützter Bestellassistent „Usta"</h2>
              <p>
                Auf dieser Website setzen wir einen KI-gestützten Sprach- und Text-Assistenten ein,
                um Bestellungen entgegenzunehmen und Fragen zu beantworten. Rechtsgrundlage ist
                Art. 6 Abs. 1 lit. b DSGVO (Vertragsanbahnung) bzw. lit. a DSGVO (Einwilligung)
                bei Sprachaufzeichnung. Verarbeitet werden Ihre Eingaben (Text/Sprache) sowie
                Bestelldaten. Es erfolgt keine automatisierte Entscheidung mit rechtlicher Wirkung
                (Art. 22 DSGVO). Sie können jederzeit zu einem menschlichen Mitarbeiter wechseln.
                Wir kennzeichnen den Assistenten gemäß Art. 50 EU AI Act sichtbar als KI.
                Details: <Link href="/ki-transparenz"><a className="text-primary underline">KI-Transparenz</a></Link>.
              </p>
            </section>

            <section>
              <h2 className="text-base font-semibold text-foreground mb-2">5b. Empfänger und Drittlandübermittlung</h2>
              <p>Wir setzen folgende Auftragsverarbeiter ein (Art. 28 DSGVO):</p>
              <ul className="list-disc list-inside mt-2 space-y-1">
                <li><strong>Supabase Inc.</strong> — Datenbank/Hosting, Region EU (Frankfurt). AVV abgeschlossen.</li>
                <li><strong>Anthropic PBC (USA)</strong> — Textverarbeitung KI-Assistent (Claude). Drittland-Übermittlung auf Basis EU-Standardvertragsklauseln und EU-US Data Privacy Framework.</li>
                <li><strong>ElevenLabs Inc. (USA)</strong> — Sprach-Synthese/-Erkennung. Drittland-Übermittlung auf Basis EU-SCC und DPF. Aktivierung nur nach Einwilligung.</li>
                <li><strong>Stripe Payments Europe Ltd.</strong> (sofern Online-Zahlung) — Zahlungsabwicklung, Region EU (Irland).</li>
                <li><strong>Vercel Inc. (USA)</strong> — Hosting/CDN. SCC + DPF.</li>
              </ul>
              <p className="mt-3">
                Eine Liste der eingesetzten Subunternehmer und der Auftragsverarbeitungsverträge
                stellen wir Ihnen auf Anfrage zur Verfügung.
              </p>
            </section>

            <section>
              <h2 className="text-base font-semibold text-foreground mb-2">6. Ihre Rechte</h2>
              <p>Sie haben jederzeit das Recht auf:</p>
              <ul className="list-disc list-inside mt-2 space-y-1">
                <li>Auskunft über Ihre gespeicherten Daten (Art. 15 DSGVO)</li>
                <li>Berichtigung unrichtiger Daten (Art. 16 DSGVO)</li>
                <li>Löschung Ihrer Daten (Art. 17 DSGVO)</li>
                <li>Einschränkung der Verarbeitung (Art. 18 DSGVO)</li>
              </ul>
              <p className="mt-3">
                Zur Ausübung Ihrer Rechte wenden Sie sich bitte per Telefon oder per E-Mail an
                <a href="mailto:datenschutz@calwer-kebap.de" className="text-primary underline">datenschutz@calwer-kebap.de</a>.
                Eine Auskunft erteilen wir innerhalb eines Monats (Art. 12 Abs. 3 DSGVO).
              </p>
            </section>

            <section>
              <h2 className="text-base font-semibold text-foreground mb-2">7. Beschwerderecht</h2>
              <p>
                Sie haben das Recht, sich bei der zuständigen Aufsichtsbehörde zu beschweren.
                Die zuständige Aufsichtsbehörde für Baden-Württemberg ist der Landesbeauftragte
                für den Datenschutz und die Informationsfreiheit Baden-Württemberg.
              </p>
            </section>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
