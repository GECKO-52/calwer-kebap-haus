import { motion } from 'framer-motion';
import { ArrowLeft } from 'lucide-react';
import { Link } from 'wouter';

export default function Impressum() {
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

          <h1 className="text-3xl font-bold mb-8 text-primary">Impressum</h1>

          <div className="space-y-6 text-sm text-muted-foreground leading-relaxed">
            <section>
              <h2 className="text-base font-semibold text-foreground mb-2">Angaben gemäß § 5 TMG</h2>
              <p>Calwer Kebap Deluxe</p>
              <p>Inselgasse 3</p>
              <p>75365 Calw</p>
            </section>

            <section>
              <h2 className="text-base font-semibold text-foreground mb-2">Kontakt</h2>
              <p>Telefon: +49 7051 927587</p>
            </section>

            <section>
              <h2 className="text-base font-semibold text-foreground mb-2">Haftungsausschluss</h2>
              <h3 className="font-medium text-foreground/80 mt-3 mb-1">Haftung für Inhalte</h3>
              <p>
                Die Inhalte dieser Seite wurden mit größter Sorgfalt erstellt. Für die Richtigkeit,
                Vollständigkeit und Aktualität der Inhalte können wir jedoch keine Gewähr übernehmen.
                Als Diensteanbieter sind wir gemäß § 7 Abs.1 TMG für eigene Inhalte auf diesen Seiten
                nach den allgemeinen Gesetzen verantwortlich.
              </p>
              <h3 className="font-medium text-foreground/80 mt-3 mb-1">Haftung für Links</h3>
              <p>
                Unser Angebot enthält Links zu externen Websites Dritter, auf deren Inhalte wir keinen
                Einfluss haben. Deshalb können wir für diese fremden Inhalte auch keine Gewähr übernehmen.
                Für die Inhalte der verlinkten Seiten ist stets der jeweilige Anbieter oder Betreiber
                verantwortlich.
              </p>
            </section>

            <section>
              <h2 className="text-base font-semibold text-foreground mb-2">Urheberrecht</h2>
              <p>
                Die durch die Seitenbetreiber erstellten Inhalte und Werke auf diesen Seiten unterliegen
                dem deutschen Urheberrecht. Die Vervielfältigung, Bearbeitung, Verbreitung und jede Art
                der Verwertung außerhalb der Grenzen des Urheberrechtes bedürfen der schriftlichen
                Zustimmung des jeweiligen Autors bzw. Erstellers.
              </p>
            </section>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
