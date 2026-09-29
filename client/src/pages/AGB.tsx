import { motion } from 'framer-motion';
import { ArrowLeft } from 'lucide-react';
import { Link } from 'wouter';

export default function AGB() {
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

          <h1 className="text-3xl font-bold mb-8 text-primary">Allgemeine Geschäftsbedingungen</h1>

          <div className="space-y-6 text-sm text-muted-foreground leading-relaxed">
            <section>
              <h2 className="text-base font-semibold text-foreground mb-2">§ 1 Geltungsbereich</h2>
              <p>
                Diese Allgemeinen Geschäftsbedingungen gelten für alle Bestellungen, die Sie über
                die Website calwer-kebap.de oder den KI-Bestellassistenten „Usta" beim
                Calwer Kebap Deluxe, Inselgasse 3, 75365 Calw aufgeben.
              </p>
            </section>

            <section>
              <h2 className="text-base font-semibold text-foreground mb-2">§ 2 Vertragsschluss</h2>
              <p>
                Die Darstellung der Speisen auf der Website stellt kein bindendes Angebot dar.
                Mit dem Absenden der Bestellung geben Sie ein verbindliches Angebot ab. Der
                Vertrag kommt durch unsere Auftragsbestätigung (per Anzeige im Bestellstatus,
                E-Mail oder Telefon) zustande.
              </p>
            </section>

            <section>
              <h2 className="text-base font-semibold text-foreground mb-2">§ 3 Preise und Zahlung</h2>
              <p>
                Alle Preise verstehen sich in Euro inkl. gesetzlicher Mehrwertsteuer. Die
                Zahlung erfolgt nach Wahl bar bei Lieferung/Abholung oder online über den
                Zahlungsdienstleister Stripe (Kreditkarte, Apple Pay, Google Pay, Klarna).
              </p>
            </section>

            <section>
              <h2 className="text-base font-semibold text-foreground mb-2">§ 4 Lieferung und Abholung</h2>
              <p>
                Die Lieferung erfolgt im Liefergebiet rund um Calw zu den auf der Website
                angegebenen Öffnungszeiten. Mindestbestellwert und Liefergebühr werden vor
                Vertragsschluss im Warenkorb angezeigt. Lieferzeiten sind unverbindliche
                Schätzungen.
              </p>
            </section>

            <section>
              <h2 className="text-base font-semibold text-foreground mb-2">§ 5 Widerrufsrecht — Ausschluss</h2>
              <p>
                Das Widerrufsrecht für Verbraucher besteht <strong>nicht</strong> bei der Lieferung
                von Waren, die schnell verderben können oder deren Verfallsdatum schnell
                überschritten würde (§ 312g Abs. 2 Nr. 2 BGB). Hierzu zählen insbesondere
                zubereitete Speisen und frische Getränke. Ein Widerruf ist nach Zubereitung
                der Bestellung daher nicht mehr möglich.
              </p>
            </section>

            <section>
              <h2 className="text-base font-semibold text-foreground mb-2">§ 6 Gewährleistung</h2>
              <p>
                Es gelten die gesetzlichen Gewährleistungsrechte. Mängel sind unverzüglich nach
                Lieferung zu rügen. Bei berechtigter Mängelrüge erstatten wir den Kaufpreis
                oder liefern Ersatz nach Wahl des Kunden.
              </p>
            </section>

            <section>
              <h2 className="text-base font-semibold text-foreground mb-2">§ 7 Allergene und Zusatzstoffe</h2>
              <p>
                Hinweise zu Allergenen und Zusatzstoffen finden Sie in der Speisekarte oder
                erhalten Sie auf Nachfrage. Der KI-Assistent kann bei Allergie-Anfragen Auskunft
                geben, ersetzt jedoch keine ärztliche Beratung. Bei schwerwiegenden Allergien
                empfehlen wir telefonische Rückfrage.
              </p>
            </section>

            <section>
              <h2 className="text-base font-semibold text-foreground mb-2">§ 8 Streitbeilegung</h2>
              <p>
                Die EU-Kommission stellt eine Online-Streitbeilegungsplattform (OS-Plattform)
                bereit: <a href="https://ec.europa.eu/consumers/odr" className="text-primary underline" target="_blank" rel="noopener noreferrer">https://ec.europa.eu/consumers/odr</a>.
                Wir sind nicht verpflichtet und nicht bereit, an einem Streitbeilegungsverfahren
                vor einer Verbraucherschlichtungsstelle teilzunehmen.
              </p>
            </section>

            <section>
              <h2 className="text-base font-semibold text-foreground mb-2">§ 9 Schlussbestimmungen</h2>
              <p>
                Es gilt das Recht der Bundesrepublik Deutschland unter Ausschluss des
                UN-Kaufrechts. Sollten einzelne Bestimmungen unwirksam sein, bleibt die
                Wirksamkeit der übrigen Bestimmungen unberührt.
              </p>
            </section>

            <p className="text-xs italic mt-8">Stand: April 2026</p>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
