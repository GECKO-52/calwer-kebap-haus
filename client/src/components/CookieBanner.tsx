import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Cookie, Shield, Sparkles, ChevronDown } from 'lucide-react';
import { Link } from 'wouter';
import { useConsent } from '@/contexts/ConsentContext';

export default function CookieBanner() {
  const { consent, isBannerOpen, acceptAll, rejectAll, update } = useConsent();
  const [showDetails, setShowDetails] = useState(false);
  const [analytics, setAnalytics] = useState(consent.analytics);
  const [ai, setAi] = useState(consent.ai);

  if (!isBannerOpen) return null;

  const saveSelection = () => update({ analytics, ai });

  return (
    <AnimatePresence>
      <motion.div
        role="dialog"
        aria-labelledby="consent-title"
        aria-describedby="consent-desc"
        aria-modal="true"
        initial={{ y: 100, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 100, opacity: 0 }}
        transition={{ type: 'spring', damping: 20 }}
        className="fixed bottom-0 left-0 right-0 z-[9999] border-t border-border bg-background/95 p-4 shadow-2xl backdrop-blur md:bottom-4 md:left-4 md:right-4 md:max-w-2xl md:rounded-lg md:border"
      >
        <div className="flex items-start gap-3">
          <Cookie className="mt-1 h-6 w-6 shrink-0 text-primary" aria-hidden="true" />
          <div className="flex-1">
            <h2 id="consent-title" className="font-semibold">
              Datenschutz & Cookies
            </h2>
            <p id="consent-desc" className="mt-1 text-sm text-muted-foreground">
              Wir nutzen nur technisch notwendige Daten, um die Seite zu betreiben. Für Analyse
              und unseren KI-Sprachassistenten Usta brauchen wir deine Einwilligung (Art. 6 Abs. 1
              lit. a DSGVO, § 25 TTDSG). Du kannst deine Auswahl jederzeit im{' '}
              <Link href="/datenschutz" className="underline">
                Datenschutz
              </Link>{' '}
              ändern.
            </p>

            <AnimatePresence initial={false}>
              {showDetails && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className="mt-3 space-y-3 overflow-hidden"
                >
                  <div className="flex items-center justify-between rounded-md border p-3">
                    <div className="flex items-start gap-2">
                      <Shield className="mt-0.5 h-4 w-4 text-muted-foreground" aria-hidden="true" />
                      <div>
                        <div className="text-sm font-medium">Notwendig</div>
                        <div className="text-xs text-muted-foreground">
                          Warenkorb, Session, Sicherheit. Nicht abwählbar.
                        </div>
                      </div>
                    </div>
                    <Switch checked disabled aria-label="Notwendige Cookies (immer aktiv)" />
                  </div>

                  <div className="flex items-center justify-between rounded-md border p-3">
                    <div className="flex items-start gap-2">
                      <Sparkles className="mt-0.5 h-4 w-4 text-muted-foreground" aria-hidden="true" />
                      <div>
                        <div className="text-sm font-medium">Analyse</div>
                        <div className="text-xs text-muted-foreground">
                          Umami — anonymisierte Zugriffsstatistik ohne Cookies Dritter.
                        </div>
                      </div>
                    </div>
                    <Switch
                      checked={analytics}
                      onCheckedChange={setAnalytics}
                      aria-label="Analyse-Cookies aktivieren"
                    />
                  </div>

                  <div className="flex items-center justify-between rounded-md border p-3">
                    <div className="flex items-start gap-2">
                      <Sparkles className="mt-0.5 h-4 w-4 text-muted-foreground" aria-hidden="true" />
                      <div>
                        <div className="text-sm font-medium">KI-Assistent „Usta"</div>
                        <div className="text-xs text-muted-foreground">
                          Claude (Anthropic) + ElevenLabs Voice. Drittland USA, SCC + DPF.{' '}
                          <Link href="/ki-transparenz" className="underline">
                            Details
                          </Link>
                        </div>
                      </div>
                    </div>
                    <Switch checked={ai} onCheckedChange={setAi} aria-label="KI-Assistent aktivieren" />
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <div className="mt-4 flex flex-wrap items-center gap-2">
              <Button onClick={acceptAll} size="sm">
                Alle akzeptieren
              </Button>
              <Button onClick={rejectAll} variant="outline" size="sm">
                Nur Notwendige
              </Button>
              {showDetails ? (
                <Button onClick={saveSelection} variant="secondary" size="sm">
                  Auswahl speichern
                </Button>
              ) : (
                <Button
                  onClick={() => setShowDetails(true)}
                  variant="ghost"
                  size="sm"
                  aria-expanded={showDetails}
                >
                  <ChevronDown className="mr-1 h-4 w-4" aria-hidden="true" />
                  Einstellungen
                </Button>
              )}
              <Link href="/datenschutz" className="ml-auto text-xs underline text-muted-foreground">
                Datenschutz
              </Link>
              <Link href="/impressum" className="text-xs underline text-muted-foreground">
                Impressum
              </Link>
            </div>
          </div>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
