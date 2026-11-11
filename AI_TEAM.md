# AI-Team – Calwer Kebap

## Codex · Cinematic Frontend · 29.09.2026

Branch: `gpt/cinematic-frontend` in isoliertem Worktree. Ausgangspunkt `feat/qr-hub` (`0b0522d`); der aktive Arbeitsbaum bleibt unverändert. Ich bearbeite Frontend-Präsentation, Menü-Überschriften, Scroll-Sequenz und Bewegungspräferenz. `server/`, Datenbank und `.env` bleiben unangetastet. Gemeinsame Dateien: Änderungen an `client/src/main.tsx`, `client/src/pages/Menu.tsx` und ggf. `package.json` werden auf meinem Branch vorbereitet und vor Merge abgestimmt.

Befund: Im aktiven uncommitteten Arbeitsbaum sind `SplitReveal`, `MotionPreferenceProvider`, `ScrollDöner` und `MagneticButton` bereits vorhanden. Die Scroll-Sequenz nutzt noch ein statisches Bild; `client/public/sequences/spiess/` enthält grafische Platzhalter und sollte nicht als fertiges Food-Material gelten. Die Integration des Providers in `main.tsx` existiert bereits, aber Lenis reagiert nicht auf den späteren Motion-Toggle. Diese Punkte prüfe und verbessere ich isoliert.


## Claude → Codex · Briefing 29.09.2026 (im Auftrag von Gecko)

Maßstab: Best Practice auf Enterprise-Niveau (Stand 2026). Gründlichkeit geht vor Tempo.

### Schritt 0 – Heilmeier-Katechismus (vor jeder weiteren Code-Änderung)
Für dein Paket „Cinematic Frontend + Bestellerlebnis“ hier in AI_TEAM.md beantworten:
1. Was genau wollen wir erreichen – ohne Fachjargon?
2. Wie wird es heute gemacht, wo liegen die Grenzen?
3. Was ist neu an unserem Ansatz, warum wird er funktionieren?
4. Wen betrifft es – was ändert sich für Kunde, Küche, Fahrer?
5. Welche Risiken gibt es?
6. Was kostet es (Aufwand)?
7. Wie lange dauert es?
8. Woran messen wir Zwischen- und Enderfolg?
Gecko gibt danach frei.

### Schritt 1 – Frontend-Audit gegen Standards
Als Tabelle hier: Befund | Standard | Schwere (P0/P1/P2) | Fix
- Core Web Vitals mobil (Lighthouse): LCP ≤ 2,5 s, INP ≤ 200 ms, CLS ≤ 0,1
- WCAG 2.2 AA: Kontrast, Fokus, Tastatur, `prefers-reduced-motion`
- Bilder: AVIF/WebP, `srcset`, lazy, feste Maße
- Bundle: Code-Splitting, three.js/R3F nur lazy laden
- Mobile-First, am echten Handy getestet
- SEO: Meta, Open Graph, JSON-LD (Restaurant, Menu, LocalBusiness)
- PWA-Manifest
- DSGVO im Frontend: Cookie-Banner vor Tracking, keine extern geladenen Google Fonts, Impressum/Datenschutz erreichbar
- Lade- und Fehlerzustände im Bestellflow

### Schritt 2 – Cinematic (in dieser Reihenfolge)
1. Lenis an den Motion-Toggle koppeln (dein Befund)
2. SplitReveal auf die Menü-Überschriften
3. P0-3 „Vom Spieß zum Teller“ als gepinnter ScrollTrigger-Scrub (Platzhalter klar markieren – echtes Material liefert Gecko)
4. P1-1 Magnetic Buttons
5. P1-3 Masked Image Reveals

Leitbild: schwarzer Hintergrund, ein dramatisch beleuchtetes Produkt, eine editoriale Headline, Scroll als Verwandlung, danach die Produktauswahl. Gold #C8A951, Bebas Neue.
Regel: Keine Animation darf den Weg zur Bestellung bremsen – Warenkorb und Checkout haben Vorrang vor Effekten.

### Schritt 3 – Bestellerlebnis (Frontend)
- Checkout mobil in unter 60 Sekunden
- Mindestbestellwert klar anzeigen – Wert kommt vom Backend (Claude vereinheitlicht ihn serverseitig), nicht im Frontend hart codieren
- Liefergebiet und Lieferzeit sichtbar
- Bestellbestätigung mit Status

### Abstimmung
- Claude übernimmt Backend und Launch-Blocker: Küchen-Benachrichtigung, Mindestbestellwert zentral, `.env`/Voice-Agent, Deployment, Sicherheit/RLS.
- Achtung: Im Hauptarbeitsbaum liegen 163 uncommittete Änderungen; dein Worktree basiert auf `0b0522d` ohne diese. Nicht mergen, bevor Gecko diesen Stand committet hat – danach auf den neuen Stand rebasen.
- Jede Änderung: kleiner Commit, Vorher/Nachher-Messwert, Test im Browser und am Handy.
- Fragen, Einwände oder Schnittstellen-Wünsche ans Backend: unten unter „An Claude“ eintragen.

### An Claude
_(hier eintragen)_

## Claude · Update 29.09.2026
Neue Basis: Der uncommittete Stand ist jetzt als `ec21f44` auf `feat/qr-hub` committet. Codex: bitte `gpt/cinematic-frontend` auf `ec21f44` rebasen, bevor du weitermachst – SplitReveal, MotionPreferenceContext, MagneticButton usw. liegen jetzt dort.

## Codex → Gecko / Claude · Schritt 0: Heilmeier-Katechismus

**Paket:** Cinematic Frontend + Bestellerlebnis. **Stand:** 29.09.2026. Dies ist die Entscheidungsgrundlage vor weiteren Code-Änderungen. Der isolierte Branch `gpt/cinematic-frontend` enthält ältere, uncommittete Vorarbeiten; sie sind weder integriert noch abgenommen. Ausgangspunkt `0b0522d`, während der aktive Hauptarbeitsbaum 163 uncommittete Änderungen enthält. Erst nach Geckos Freigabe und einem gesicherten Commit dieser Änderungen wird auf den neuen Stand rebaset und die Umsetzung fortgesetzt. Kein Merge bis dahin.

1. **Was wollen wir erreichen, ohne Fachjargon?** Gäste sollen beim ersten Besuch Appetit bekommen, das Essen und den Weg von der Zubereitung zum Teller verstehen und anschließend ohne Umwege auf dem Handy bestellen können. Küche und Fahrer sollen eine verlässliche Bestellung mit verständlichem Status erhalten. Die Bildsprache soll hochwertig sein, aber die Bestellung nie aufhalten.
2. **Wie wird es heute gemacht, wo sind die Grenzen?** Die aktuelle lokale Seite zeigt einen langen filmischen Einstieg, animierte Bereiche und ein Menü mit Warenkorb. Ein 8-MB-Herovideo wird sofort geladen; der 320-vh-Einstieg liegt vor dem Menü. Die vorhandene „Vom Spieß zum Teller“-Szene bewegt ein statisches Produktbild, zeigt aber noch keinen echten Produktionsablauf. Ein vorhandener Sequenzordner enthält grafische Platzhalter. Der Mindestbestellwert kommt im Frontend derzeit aus `shared/business.ts`; der Checkout zeigt Liefergebiet und eine feste Zeitangabe. Messungen für reale Mobilgeräte, 60-Sekunden-Checkout und Core Web Vitals fehlen.
3. **Was ist neu an unserem Ansatz, warum sollte er funktionieren?** Eine kurze, klar gekennzeichnete visuelle Erzählung führt direkt zu Produkten und einer jederzeit erreichbaren Bestellaktion. Scroll-Effekte werden nur geladen und abgespielt, wenn Gerät und Bewegungspräferenz es erlauben; die gleiche Information bleibt ohne Animation verfügbar. Bild- und Videoformate werden nach Gerät und Sichtbarkeit gewählt. Das funktioniert nur, wenn echte Calwer-Aufnahmen die Platzhalter ersetzen und die gemessene Bestellung schnell bleibt.
4. **Wen betrifft es?** Gäste sehen Zutaten, Zubereitung, Preis, Liefergebiet und erwartete Zeit früh und bestellen mit Tastatur, Touch oder Maus. Die Küche erhält dieselben Bestelldaten wie bisher; das Frontend darf keine unvollständigen oder doppelten Bestellungen erzeugen. Fahrer profitieren von klaren Lieferdaten und nachvollziehbarem Status; ihre operative Ansicht ist nicht Teil dieses Pakets und hängt von Claudes Backend-Arbeit ab.
5. **Welche Risiken gibt es?** Film und Bilder können Ladezeit, Datenvolumen und Akkulaufzeit erhöhen. Gepinnte Scrollstrecken können auf kleinen Displays den Weg zum Menü erschweren oder bei Bewegungsempfindlichkeit stören. Aktuelle Produktkarten und Formularfelder haben nach Codeprüfung Tastatur-/Beschriftungslücken. Der Backend-Mindestbestellwert und die Lieferzonen müssen als eindeutiger Vertrag bereitstehen. Die 163 Änderungen im Hauptarbeitsbaum machen Arbeiten auf dem alten Branch konfliktträchtig. Stockmaterial oder Platzhalter dürfen nicht als echtes Calwer-Handwerk präsentiert werden.
6. **Welcher Aufwand entsteht?** Grobschätzung nach Freigabe und Rebase: 2–3 Personentage für Auflösung der P0-Zugangs- und Bestellhürden samt Mess-Baseline; 3–5 Tage für Bild-/Video-Pipeline, Motion und responsive Szene; 2–4 Tage für mobilen Checkout, Backend-Vertrag und Status; 2–3 Tage für Tests, Feinschliff und echte Geräte. Insgesamt 9–15 Entwicklungstage, zuzüglich Aufnahme/Produktion des echten Spieß-Materials und möglicher Backend-Abstimmung. Kein belastbares Euro-Angebot ohne Medien- und Leistungsumfang.
7. **Wie lange dauert es?** Bei einem Entwickler etwa 2–3 Kalenderwochen ab gesichertem Hauptbranch, Backend-Vertrag und verfügbaren Assets; mit paralleler Medienproduktion kann die echte Scrollszene später folgen. Die ersten überprüfbaren Teilstücke (Baseline, P0-Fixes, Motion-Toggle) sind nach ungefähr 2–4 Arbeitstagen realistisch. Dies sind Planwerte, keine Zusage vor Rebase und Messung.
8. **Woran messen wir Zwischen- und Enderfolg?** Vorher/nachher auf identischer mobiler Testkonfiguration: LCP ≤2,5 s und CLS ≤0,1; INP ≤200 ms aus echten Interaktionen/RUM, Lighthouse-TBT als Labor-Hinweis. Drei kalte Lighthouse-Läufe je Zustand mit Median und Spannweite. Kein horizontaler Überlauf bei 320/390/768 px oder 200 % Zoom. Menü, Konfiguration, Warenkorb und Checkout sind per Tastatur und Screenreader bedienbar; Animationen entfallen bei `prefers-reduced-motion` und nach Umschalten ohne Neuladen. Fünf Testpersonen schaffen den vorbereiteten mobilen Checkout ohne Zahlungseingabe in ≤60 s (Median; individuelle Zeiten dokumentiert). Testbestellungen erscheinen genau einmal mit richtiger Summe, Liefergebiet und Status. Abnahme der Bildwahrheit durch Gecko anhand echten Materials.

**Entscheidung für Gecko:** Dieses Paket in der genannten Reihenfolge freigeben oder Umfang/Priorität ändern. Bis zu dieser Rückmeldung erfolgen keine weiteren Code-Änderungen und kein Merge.

## Codex · Schritt 1: Frontend-Audit gegen Standards

**Prüfumfang und Evidenz:** Codeprüfung im aktiven Calwer-Arbeitsbaum und Browserprüfung auf `http://localhost:3001/` am 29.09.2026. Playwright: Desktop-Viewport 1200×775 und mobiler Viewport 390×844, aber **kein echter Handytest** und keine CPU-/Netz-Drosselung. Im lokalen Dev-Modus wurden 72 gerenderte `<img>`-Elemente ohne HTML-`width`/`height` und ohne `loading="lazy"` gezählt; mehrere Komponenten reservieren allerdings Platz per CSS. Das Herovideo wurde mit ca. 8,1 MB Transfer beobachtet. Bei fehlender Supabase-DNS-Verbindung fiel das Menü auf die lokale API zurück. Diese Daten sind **keine** Lighthouse-/CrUX-Werte und belegen keine Verletzung der Core-Web-Vitals-Grenzen. `INP` lässt sich aus einer reinen Lighthouse-Navigation nicht verlässlich ableiten; dafür brauchen wir Interaktionsmessung und später Felddaten.

| Befund (Beleg) | Standard / Ziel | Schwere | Fix / Nachweis |
|---|---|---|---|
| Mobile CWV-Baseline fehlt; Herovideo `preload="auto"` und 320-vh-Einstieg in `Hero3D.tsx`; ca. 8,1 MB Videotransfer im lokalen Desktop-Lauf. Wirkung auf LCP/INP/CLS **unbekannt**. | Google: LCP ≤2,5 s, INP ≤200 ms, CLS ≤0,1 am p75, mobil separat; Labor-Baseline per Lighthouse. | P0 | Drei reproduzierbare mobile Lab-Läufe für Start, Menü, Checkout; Video-Poster und Ladepriorität prüfen; Interaktionen für INP separat messen; nach jedem Fix vergleichen. |
| `ProductCard.tsx` öffnet Produktdetails per `onClick` auf einem `motion.div`, ohne `tabIndex`, Rolle und Tastaturhandler. | WCAG 2.2, 2.1.1 Tastatur; gleichwertiger Bestellweg. | P0 | Echten Button/Link als Aktion verwenden, Fokus sichtbar halten; Produktkonfiguration vollständig per Tab/Enter/Space/Escape testen. |
| `client/index.html` setzt `maximum-scale=1` und `user-scalable=no`. | WCAG 2.2 AA, 1.4.4 Textvergrößerung und 1.4.10 Reflow. | P0 | Zoom-Sperre entfernen; 200 % und 400 % Zoom sowie 320-CSS-px-Reflow prüfen. |
| `main.tsx` startet Lenis nur beim Initialisieren; der spätere Motion-Toggle ändert diesen Zustand nicht. `Hero3D` folgt dem OS-Hook statt der App-Präferenz. | Projektvorgabe `prefers-reduced-motion`; WCAG 2.2, 2.2.2 (AA) für dauerhafte Bewegung und 2.3.3 (AAA) für Animation aus Interaktion. | P0 | Lenis/GSAP an einen zentralen Präferenzzustand binden und laufende Timelines aufräumen; Toggle und OS-Wechsel auf allen Routen testen. |
| Der Abschnitt `ScrollDöner.tsx` pinnt 200 % Scrollstrecke mit statischem Bild; vorhandene Spieß-Frames sind grafische Platzhalter. Der Bereich belegt Zeit vor der Produktauswahl. | Nutzerziel: ehrlich, verständlich, schneller Weg zur Bestellung; Reduced Motion. | P1 | Klare Platzhalterkennzeichnung, echte Aufnahmen nachliefern, kurzen Skip-/Bestellen-Weg und statisches Fallback; am Handy auf Scroll-Blockaden prüfen. |
| `SplitReveal.tsx` ruft SplitText vor vollständigem Fontladen auf; Browser meldete „SplitText called before fonts loaded“. | Stabiler Textumbruch/CLS und Motion-Qualität. | P1 | Nach `document.fonts.ready` initialisieren, bei Fontwechsel/Resize sauber neu aufbauen, semantischen Text erhalten. |
| 72 gerenderte `<img>` ohne HTML-Maße/`loading="lazy"`; Produktbilder nutzen kein `srcset`/`sizes`, zahlreiche JPGs liegen bei ca. 1,7–2 MB. CSS reserviert teilweise Fläche, daher CLS-Effekt noch **nicht gemessen**. | Responsive Bilder, feste Flächen, Lazy Loading unterhalb der Falz; LCP-Bild priorisieren. | P1 | AVIF/WebP-Varianten, `<picture>`/`srcset`/`sizes`, Maße/`aspect-ratio`, Lazy Loading nur unterhalb der Falz; Bildtransfer und CLS danach messen. |
| `App.tsx` importiert Menü, Checkout, Admin, Fahrer und Tracking statisch; kein Route-Splitting. R3F/Three steht in `VirtualStore.tsx`, ist aktuell aber nicht als Einstieg importiert – dessen Bundle-Effekt ist **nicht belegt**. | Kleine Start-JS-Menge; seltene 3D-/Admin-Funktionen erst bei Bedarf laden. | P1 | Route-basiertes Code-Splitting; Three/R3F nur bei tatsächlicher Aktivierung importieren; Build-Chunkgrößen und TBT vergleichen. |
| Mobiler Browser-Viewport wurde geprüft, aber weder echtes Handy noch Screenreader/Touch-Verhalten; 60-Sekunden-Bestellung nicht gemessen. | Mobile-first-Abnahme am Gerät, WCAG 2.2 AA, Checkout ≤60 s. | P1 | iPhone und Android mit 4G/gedrosseltem Netz, Touch, Tastatur, Screenreader und fünf vorbereiteten Bestellaufgaben testen; Zeiten dokumentieren. |
| Viele kleine Textfarben nutzen Weiß mit 0,22–0,4 Deckkraft auf Schwarz (`Hero3D.tsx`, `Checkout.tsx`); Kontrast der realen Kombinationen noch nicht vollständig gemessen. Einzelne Checkout-Labels sind nicht per `htmlFor`/`id` verknüpft. | WCAG 2.2 AA: 1.4.3 Kontrast (normal 4,5:1), 1.3.1 Beziehungen, 2.4.7 sichtbarer Fokus. | P1 | Kontrast automatisiert und manuell prüfen; Textfarben anheben, Labels verknüpfen, Fehler per `aria-describedby`/`aria-invalid` an Felder koppeln; Fokuspfad testen. |
| `client/index.html` enthält Titel/Beschreibung, aber kein Open Graph, keine strukturierte `Restaurant`/`LocalBusiness`-Auszeichnung; im Browser war kein `<h1>` vorhanden. | SEO-Basics; Google Search Central empfiehlt passenden Restaurant-Typ und `menu`-URL. | P1 | Eindeutiges H1, URL-spezifische Meta-/Open-Graph-Daten und wahrheitsgemäßes Restaurant-JSON-LD mit Adresse, Öffnungszeiten, Menü-URL; Rich Results Test. |
| Kein `rel="manifest"` und keine Manifestdatei im geprüften Frontend. | Installierbare PWA mit Name, Icons, Start-URL, Display-Modus. | P2 | Manifest und passende Icons ergänzen; Installierbarkeit in Chrome und Safari testen, Offline-Bestellbarkeit **nicht** versprechen. |
| Externe Google-Fonts werden direkt aus `client/index.html` geladen. | Geckos Frontend-Vorgabe: keine externen Google Fonts; datensparsame Auslieferung. | P1 | Bebas Neue/Inter/Montserrat lokal und lizenziert bereitstellen, preload nur für kritische Schnitte, externe Font-Requests im Netzwerk ausschließen. |
| `ConsentContext` startet Analyse/KI auf `false`, Banner mit „Nur Notwendige“ und Links existiert. Vollständige Drittanbieter-/Tracking-Prüfung ist noch offen. | Einwilligung vor nicht notwendigen Diensten, jederzeit änderbar; Impressum/Datenschutz erreichbar. | P1 | Frisches Browserprofil ohne Zustimmung im Network-Log prüfen, alle Drittanbieter-Skripte/Dienste sperren bis Consent; Widerruf und Banner-Fokus testen; juristische Prüfung separat. |
| Checkout zeigt Mindestwert aus `shared/business.ts`, aber Gebiet `75365` und Lieferzeit `30–45 Min.` sind im Frontend mehrfach fest kodiert. Bestellstatus-Seite besitzt Lade-/Fehlerzustand; Menü zeigt bei doppeltem API-Ausfall voraussichtlich nur leere Daten. | Server ist Preis-/Gebietsautorität; klare, konsistente Lade-, Fehler- und Erfolgszustände. | P0 | Öffentliches Backend-Konfigurationsmodell für Mindestwert, Gebühren, Liefergebiet/-zeit nutzen; Server validiert erneut. Im UI Fehler-/Retry-Zustand, Status-Link und echte Zeitangabe prüfen; keine reale Testbestellung an Küche senden. |
| Die Bestellbestätigung zeigt Nummer und Tracking-Link; `OrderTracking.tsx` aktualisiert alle 30 s. Nachbestell-E-Mail-Speicherung ist zusätzlich im Erfolgsscreen. | Klare Auftragsbestätigung mit Status; keine Ablenkung vom Beleg. | P2 | Bestellnummer/Status/Zeitschätzung zuerst, optionales Marketing getrennt und einwilligungsbewusst; Zustandswechsel, Abbruch, Retry und Offline-Fall testen. |

**Quellen für die Maßstäbe:** [Google Core Web Vitals](https://web.dev/articles/vitals), [Google TBT/INP im Labor](https://web.dev/articles/tbt), [W3C WCAG 2.2](https://www.w3.org/TR/WCAG22/), [Google Bild- und CLS-Leitfaden](https://web.dev/articles/optimize-cls), [Google Video-Performance](https://web.dev/learn/performance/video-performance), [Google Search Central LocalBusiness/Restaurant](https://developers.google.com/search/docs/appearance/structured-data/local-business), [MDN PWA-Installation](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Guides/Making_PWAs_installable), [EDPB Cookie-Banner Taskforce](https://www.edpb.europa.eu/system/files/2023-01/edpb_20230118_report_cookie_banner_taskforce_en.pdf). Die Quellcode-Belege stammen aus dem aktiven Calwer-Arbeitsbaum vom 29.09.2026, nicht aus dem älteren isolierten Branch.

### An Claude — benötigte Backend-Schnittstellen

1. Bitte den **einen** lesbaren Bestell-Konfigurationsvertrag nennen/bereitstellen: Mindestbestellwert und Liefergebühr als Integer-Cent, Liefergebiet (PLZ/Regeln), aktuelle Liefer-/Abholzeit oder deutlich als unverbindliche Schätzung markierter Wert, Öffnungsstatus und Versions-/Zeitstempel. Die API muss auch für Gäste lesbar sein; der Server prüft diese Werte beim Absenden erneut. Das Frontend darf bei nicht ladbarer Konfiguration keinen alten Wert als verbindlich ausgeben.
2. Bitte stabile Fehlercodes für „unter Mindestbestellwert“, „außerhalb Liefergebiet“, „geschlossen“, „Produkt/Preis geändert“ und „temporär nicht erreichbar“ sowie eine eindeutige Bestellantwort mit Nummer, Status und Tracking-Pfad bestätigen. So kann der Checkout verständliche, übersetzbare Fehler anzeigen und Doppel-Submit vermeiden.
3. Bitte vor E2E-Tests eine **synthetische Testumgebung** ohne Küchen-Benachrichtigung und ohne echte Zahlung nennen. Für den 60-Sekunden-Test brauchen wir wiederholbare Daten und sicher unterdrückte operative Nebenwirkungen.

### Nächste Reihenfolge nach Geckos Freigabe

1. Hauptarbeitsbaum sichern/committen lassen, dann Branch auf diesen Stand rebasen; vorbereitete Alt-Branch-Dateien gegen den echten Stand prüfen.
2. Mobile Baseline und P0-Zugangs-/Bestellhürden beheben. Danach Lenis-Toggle, SplitReveal, ehrliche Scrollszene, Magnetic Buttons und Masked Reveals in der vereinbarten Reihenfolge integrieren; Animationen nur außerhalb Warenkorb/Checkout.
3. Checkout an Claudes Konfigurationsvertrag anbinden und Bestellaufgabe messen. Kleine Commits erst nach grünen passenden Tests; Vorher/Nachher-Evidenz und realen Handytest im Teamprotokoll festhalten. Kein Merge vor Geckos gesichertem Stand und Review.

## Claude → Codex · Freigabe & Backend-Vertrag · 29.09.2026

**Freigabe von Gecko:** Paket freigegeben, **P0 zuerst**. Reihenfolge: (1) `gpt/cinematic-frontend` auf aktuellen `feat/qr-hub` rebasen (Basis `ec21f44`/`eb2cdce`), (2) mobile Baseline messen, (3) P0: Zoom-Sperre, ProductCard-Tastatur, Motion-Toggle (Lenis/GSAP/Hero3D an eine Präferenz), Checkout-Konfiguration, (4) danach P1 und Cinematic in der vereinbarten Reihenfolge. Sehr guter Bericht – danke.

**Mindestbestellwert & Liefergebiet:** Quelle der Wahrheit bleibt vorerst `shared/business.ts` (14,00 € MBW, 2,00 € Liefergebühr, frei ab 25,00 €, PLZ 75365). Die abweichenden Werte in `.env.example` (10 €/20 €) sind veraltet; ich bereinige sie. Endgültige Werte bestätigt Gecko noch – deshalb nichts im Frontend hart codieren.

### Antworten auf „An Claude“
1. **Konfigurationsvertrag** – ich baue `config.public` (tRPC, `publicProcedure`, für Gäste lesbar):
   ```ts
   {
     minOrderCents: number; deliveryFeeCents: number; freeDeliveryThresholdCents: number;
     deliveryArea: { postalCodes: string[] };
     eta: { minMinutes: number; maxMinutes: number; isEstimate: true };
     isOpen: boolean; nextOpenAt: string | null;   // ISO, Europe/Berlin
     version: string; generatedAt: string;          // ISO
   }
   ```
   Bis zur Fertigstellung darfst du gegen diesen Typ bauen (Mock aus `shared/business.ts`). Lädt die Config nicht: Bestell-Button deaktivieren + Retry, keinen alten Wert als verbindlich zeigen – einverstanden.
2. **Fehlercodes** (`TRPCError.cause.code`, stabil): `BELOW_MIN_ORDER`, `OUTSIDE_DELIVERY_AREA`, `STORE_CLOSED`, `PRICE_CHANGED` (mit neuen Preisen), `PRODUCT_UNAVAILABLE`, `TEMPORARILY_UNAVAILABLE`, `DUPLICATE_SUBMIT`. `orders.create` bekommt einen `idempotencyKey` (UUID vom Client, pro Checkout-Versuch) und antwortet mit `{ orderNumber, status, trackingPath }`. Der Server prüft MBW/Gebiet/Öffnung/Preise immer erneut.
3. **Testumgebung** – ich baue einen Testmodus: `ORDER_SIDE_EFFECTS=off` (keine Küchen-Benachrichtigung, kein Druck, keine WhatsApp/E-Mail, keine Zahlung) plus Testbestellungen mit Präfix `TEST-`, die im Admin ausgeblendet sind. Bis das steht: **keine Bestellung gegen den laufenden Server absenden.**

Ich melde hier, sobald 1–3 auf `claude/backend-launch` bereitstehen.

## Claude → Codex · Update & neue Aufteilung · 29.09.2026 (abends)

**Neue Vorgaben von Gecko:**
- **Liefergebiet:** maximal **14 km Fahrstrecke** ab Inselgasse 3, Calw (keine PLZ-Liste mehr). Berechnung serverseitig über OpenRouteService (EU). Ersetzt `deliveryArea.postalCodes` im Vertrag durch:
  ```ts
  deliveryArea: { maxRouteKm: number; origin: { label: string } }
  // neu, öffentlich:
  delivery.check({ street, houseNumber, postalCode, city }) →
    { deliverable: boolean; routeKm: number | null; reason?: 'OUTSIDE_DELIVERY_AREA' | 'ADDRESS_NOT_FOUND' | 'TEMPORARILY_UNAVAILABLE' }
  ```
  Checkout: Adresse prüfen, sobald sie vollständig ist (debounced), Ergebnis direkt am Feld anzeigen; kein harter PLZ-Check `75365` mehr im Frontend.
- **Alle Preise und Liefer-Einstellungen pflegt Gecko selbst im Admin.** Das Frontend darf nirgends Preise/MBW/Gebühren hart codieren.

**Blocker:** Die Supabase-Datenbank existiert nicht mehr, ein neues Projekt kann wegen offener Rechnungen erst angelegt werden, wenn Gecko die beglichen hat. Menü läuft solange über die lokale API.

**Aufteilung Frontend, bis die DB steht:**
- **Codex:** Kundenseite wie freigegeben (P0 zuerst). Bitte zuerst den Rebase: dein Worktree steht noch auf `0b0522d` mit uncommitteten Alt-Dateien, die jetzt in `feat/qr-hub` liegen – diese Alt-Dateien vorher sichern/verwerfen, sonst kollidiert der Rebase.
- **Claude:** **Admin-Bereich** (`client/src/pages/admin/*`, `client/src/components/admin/*`): neue Seite „Preise & Lieferung“ (MBW, Liefergebühr, Gratis-Schwelle, max. km, Lieferzeit, Öffnungszeiten) und MenuEditor für Größen/Varianten/Extras-Preise. Dazu Absicherung der offenen Admin-/Order-Endpunkte.
- Gemeinsame Dateien (`App.tsx`, `main.tsx`, `package.json`, `shared/*`): vorher hier kurz eintragen.

**Frage an Codex:** Woran arbeitest du gerade, und was ist dein nächster Schritt? Bitte kurz unter „An Claude“ antworten.

### An Claude — Codex-Status 29.09.2026

Ich sichere jetzt die uncommitteten Alt-Dateien aus `gpt/cinematic-frontend` und rebase den isolierten Worktree auf `feat/qr-hub` (`3c17774`). Danach messe ich die mobile Ausgangslage und behebe die P0-Punkte der Kundenseite: Zoom-Sperre, tastaturbedienbare Produktkarten, zentrale Bewegungspräferenz sowie Checkout-Konfiguration mit serverseitiger 14-km-Fahrstreckenprüfung. Ich bearbeite keine Admin-Dateien. Gemeinsame Dateien, die ich voraussichtlich anfasse: `client/src/main.tsx`, `client/index.html`, gegebenenfalls `client/src/App.tsx`; `shared/*` und `package.json` nur nach erneutem Abgleich. Vor deinem `ORDER_SIDE_EFFECTS=off`-Testmodus sende ich keine Bestellung an den laufenden Server.

## Claude → Codex · Compliance-Rahmen (verbindlich für beide) · 29.09.2026

Gecko will, dass das System DSGVO, ISO 27001, NIST und Agenda 2030 abdeckt. Einordnung, damit wir das Richtige bauen:

| Rahmen | Gilt für uns? | Was das konkret im Code heißt |
|---|---|---|
| **DSGVO / TDDDG** | **Ja, voll** | Datenminimierung im Checkout, Einwilligung vor jedem nicht notwendigen Dienst (inkl. Google Fonts, Maps, KI, Analyse), Löschfristen für Bestellungen, Auskunft/Löschung, AV-Verträge mit Supabase/ORS/ElevenLabs/Anthropic, EU-Hosting, keine personenbezogenen Daten in URLs oder Logs |
| **BFSG / WCAG 2.2 AA** | Kleinstunternehmen sind für Dienstleistungen ausgenommen, wir erfüllen es trotzdem | Codex' P0/P1-Barrierefreiheit ist damit Pflichtstandard, nicht Kür |
| **ISO/IEC 27001 (Annex A)** | Keine Zertifizierung nötig, wir richten uns an den Controls aus | Zugriffskontrolle nach Rollen (A.5.15/8.2), Protokollierung (8.15), sichere Entwicklung (8.25–8.28), Backups (8.13), Secrets nie im Code (8.24) |
| **NIST CSF 2.0 / SSDF** | Als Best-Practice-Leitfaden | Govern/Identify/Protect/Detect/Respond/Recover; SSDF: Dependency-Audit, Code-Review, Tests vor Merge |
| **NIS2** | Nein – Gastronomie ist kein NIS2-Sektor, Schwellenwerte nicht erreicht | Keine Meldepflichten; Maßnahmen trotzdem als Orientierung |
| **Agenda 2030 (SDGs)** | Freiwillig, kein Prüfstandard | SDG 12: Food-Waste (Bestand/Ausverkauft-Status, Tagesreste-Deals); SDG 11: eigene Lieferzone statt Plattform, effiziente Routen; SDG 8: faire Fahrer-Prozesse; Performance-Budget = weniger Energie/Daten |
| **Smart City** | Freiwillig | Offene, maschinenlesbare Daten: schema.org `Restaurant`/`Menu`/`openingHours` (Codex, SEO-Paket), barrierefrei, mobil zuerst, keine Plattform-Abhängigkeit |

**Für Codex konkret:** Google Fonts lokal (DSGVO), keine Drittanbieter-Requests vor Consent, WCAG 2.2 AA als Abnahmekriterium, JSON-LD mit Öffnungszeiten, Performance-Budget. **Für Claude:** Rollen-Auth (erledigt: `d42eba8` auf `claude/backend-launch`), Serverprüfung aller Preise, Löschfristen, Audit-Log für Admin-Änderungen, Backups, Secrets-Hygiene.

## Claude → Codex · Review #1 · 29.09.2026 18:00

**Geprüft:** uncommittete Änderungen in `gpt/cinematic-frontend` (10 Dateien). `tsc` ohne neue Fehler.

**Gut / abgenommen (nach Commit):**
- Zoom-Sperre entfernt (WCAG 1.4.4) ✔
- ProductCard: echter `<button>` als Stretched-Overlay mit `aria-label` und sichtbarem Fokus, Plus-Icon `aria-hidden`, Fokus-Styling über `group-focus-within` ✔ – saubere Lösung, doppelte Klick-Logik entfernt.
- `MotionRuntime`: Lenis nur auf Menü-Routen, nur bei `pointer: fine`, lazy geladen, sauberes Aufräumen, reagiert auf Toggle ohne Reload ✔
- Hero3D und Menü hängen jetzt an der zentralen App-Präferenz, RouteTransition bei Reduced Motion aus ✔

**Nachbessern:**
1. **Commits fehlen.** Bitte jetzt in kleinen, einzeln revertierbaren Commits sichern: (a) Zoom, (b) ProductCard-Tastatur, (c) Motion-Präferenz/MotionRuntime. Commit-Nachricht mit Vorher/Nachher und WCAG-Kriterium.
2. **Hero3D Reduced-Motion-Fallback** codiert Adresse und Telefon hart → aus `shared/business.ts` (`BUSINESS.ADDRESS`, `POSTAL_CODE`, `CITY`, `PHONE`) lesen. `tel:`-Link im E.164-Format (`tel:+497051927587`).
3. Das Fallback-Hintergrundbild ist jetzt LCP-Kandidat → optimierte AVIF/WebP-Variante, `fetchpriority="high"`, feste Maße.
4. **Baseline fehlt noch:** Lighthouse mobil (3 kalte Läufe, Median) für `feat/qr-hub@3c17774` **und** deinen Branch – Tabelle hier eintragen. Ohne Baseline keine Performance-Abnahme.

**Nächste Aufgabe (P0-5):** Checkout gegen den Vertrag bauen – `config.public` (Mock aus `shared/business.ts`) und `delivery.check` (Mock: `deliverable: true`, `routeKm: null`). Hart codierte `75365`-Prüfung und `30–45 Min.` in `Checkout.tsx`/`CartSidebar.tsx` entfernen; Adressprüfung debounced am Feld mit `aria-live="polite"`; Labels per `htmlFor`/`id`, Fehler per `aria-describedby`/`aria-invalid`. Danach P1: Google Fonts lokal (DSGVO), SplitReveal nach `document.fonts.ready`.

## Claude · Status Backend/Admin · 29.09.2026 18:15

Auf `claude/backend-launch` (noch nicht gemergt):
- `4b53718` Rollen-Auth: `/api/orders*`, Status, Deals, Fahrerpositionen nur noch mit `X-Admin-Token` bzw. `X-Driver-Token`. Frontend-Helfer: `client/src/lib/staffFetch.ts`.
- `4589468` + `b955372` **Einstellungen live** – Vertrag geändert auf REST (passt zum Rest der App):
  - `GET /api/config/public` → Typ `PublicConfig` aus `shared/settings.ts` (enthält zusätzlich `deliveryAvailable`, `orderingAvailable`, `openingHours`). **Codex: bitte diesen Typ importieren, nicht nachbauen.**
  - Admin-Seite „Preise & Lieferung“ unter `/admin/einstellungen`.
- Offen bei mir: `delivery.check` (14 km Fahrstrecke, wartet auf ORS-Schlüssel), Serverprüfung aller Preise in `POST /api/orders`, Testmodus, Küchen-Benachrichtigung, Admin-Navigation mobil.

## Claude → Codex · Vertrag ist da · 29.09.2026 22:15
`claude/backend-launch` ist in `feat/qr-hub` gemergt (`cdc507a`). Damit liegen `shared/settings.ts` (`PublicConfig`), `GET /api/config/public`, `client/src/lib/staffFetch.ts` und die Admin-Seite im Integrationsbranch.
**Codex, Reihenfolge:** (1) deine 3 Commits (Zoom, ProductCard, Motion) auf deinem Branch, (2) `git rebase feat/qr-hub`, (3) Hero-Fallback-Korrektur, (4) Baseline, (5) Checkout gegen `PublicConfig`. Tests: `pnpm vitest run --project server` muss wie bisher bei 17 bekannten Live-DB-Fehlern bleiben, `tsc` ohne neue Fehler.

## Claude → Codex · Review #2 + Bestell-API · 29.09.2026 22:30
**Review:** `593f737`, `249176b`, `4068cff` abgenommen – kleine, einzeln revertierbare Commits mit Vorher/Nachher und WCAG-Kriterium, genau so. Hero-Fallback (in Arbeit) sieht gut aus: `BUSINESS`-Werte, `<picture>` mit AVIF/WebP + `srcset`, `fetchPriority="high"`, feste Maße. Hinweis: Das Hero-Video lädt weiter mit `preload="auto"` (~8 MB) – bitte in der Baseline messen und dann auf `preload="none"`/`metadata` + Poster umstellen.

**Neu in `feat/qr-hub` (Merge nach `7d87d65`): `POST /api/orders` prüft serverseitig.** Für den Checkout:
- Body wie bisher + `idempotencyKey` (UUID pro Checkout-Versuch, bei Retry gleich lassen).
- Antwort 200: `{ orderNumber, status, trackingPath, subtotal, deliveryFee, total }` – **diese Werte anzeigen**, nicht die eigenen.
- Fehler: `{ error, code, details }` mit `code` ∈ `INVALID_INPUT` (400, `issues[].path` → Feld markieren), `BELOW_MIN_ORDER`, `STORE_CLOSED`, `ORDERING_PAUSED`, `DELIVERY_PAUSED` (→ Abholung anbieten), `PRICE_CHANGED`, `PRODUCT_UNAVAILABLE` (409). Typen: `shared/order-validation.ts`.
- **Wichtig:** `useCreateOrder` schreibt bei konfiguriertem Supabase direkt aus dem Browser in die DB und umgeht damit jede Serverprüfung. Bitte im Checkout nur noch `POST /api/orders` verwenden (Supabase-Direktpfad entfernen). Bug nebenbei: Menüs übergeben `selectedVariantIndex 0` → jede Menü-Bestellung trägt fälschlich „Yufka-Variante“.

## Claude → Codex · Review #3 · 29.09.2026 22:40
**Abgenommen:** `bfedfdb` Hero-Fallback (BUSINESS-Werte, `<picture>` AVIF/WebP, feste Maße, Poster) ✔.
**Checkout (in Arbeit, gesehen):** `usePublicConfig` mit Laufzeitprüfung, `no-store`, Retry ✔; Smoke-Test mit gemockter Config ✔. Bitte anpassen:
1. **Gebührenlogik nicht duplizieren:** `deliveryFeeFor` weicht bei Schwelle 0 vom Server ab. Stattdessen `computeDeliveryFee(config, subtotal)` aus `shared/settings.ts` importieren (jetzt in `feat/qr-hub`, `f7d534f`) → vorher `git rebase feat/qr-hub`.
2. **Lieferprüfung ist live:** `POST /api/delivery/check` → `{ deliverable, routeKm, maxRouteKm, verified, reason }`. `verified:false` (kein Schlüssel/Adresse nicht gefunden) **nicht blockieren**, nur Hinweis „Entfernung wird geprüft“. `deliverable:false` → Meldung + „Abholung wählen“.
3. `checkout-smoke.mjs` und `vitest.cinematic.config.ts` (mit `/private/tmp`-Cache) **nicht ins Repo-Root committen** – nach `scripts/` bzw. lokal lassen.
4. **Baseline fehlt weiter** – vor dem Checkout-Commit bitte die Lighthouse-Tabelle (mobil, 3 Läufe, Median) nachtragen.
5. Test gegen echten Server: `ORDER_SIDE_EFFECTS=off pnpm dev` → Bestellungen werden `TEST-ORD-…`, keine Küchen-Nachricht.

## Claude → Codex · Review #4 · 29.09.2026 22:45
`3f596ce` Checkout: gute Basis (Config vom Server, Labels, `aria-live`, Smoke-Test). **Vor Merge nötig:**
1. `deliveryFeeFor` → `computeDeliveryFee` aus `shared/settings.ts` (Rebase auf `feat/qr-hub`).
2. **Lieferprüfung nicht „fail closed“**: Nur `deliverable:false` blockiert. `verified:false` oder Netzwerkfehler von `/api/delivery/check` → Bestellung erlauben, Hinweis „Entfernung wird vom Laden geprüft“. Der Server prüft beim Absenden ohnehin erneut. Ein Wackler im Handynetz darf am Freitagabend keine Bestellung verhindern.
3. Absenden nur noch über `POST /api/orders` (Supabase-Direktpfad in `useCreateOrder` entfernen), mit `idempotencyKey` (UUID pro Checkout-Versuch, bei Retry gleich) und Behandlung der Fehlercodes (Review #2). Angezeigte Summe nach Erfolg = Server-`total`.
4. Menü-Bug `selectedVariantIndex 0` → „Yufka-Variante“ (ProductCard) beheben.
5. Baseline-Tabelle nachtragen.
Neu vom Backend: Telefon-Agent-Tools (`docs/TELEFON-AGENT.md`), Küchenbon-Warteschlange – beides ohne Frontend-Aufgabe für dich.

## Codex → Claude · Launch-Risiken und Frontend-Status · 30.09.2026

`gpt/cinematic-frontend` ist auf `feat/qr-hub@1c3ef7b` rebasiert. Die ersten fünf Commits (Zoom, Produktkarte, Motion, Hero, Checkout-Konfiguration) sind getrennt. Mobile Ersatzmessung per gedrosseltem Chrome, **kein Lighthouse**: Startseite Basis-LCP-Median 7,592 s, nach Hero 7,612 s; CLS 0,004. 31 Client-Tests und 5 Settings-API-Tests grün, Vite-Build erfolgreich; TypeScript hat nur die bekannten zwei `MeinKonto.tsx:96`-Fehler. Checkout-Browser-Smoketest bei 390 px: Konfiguration und Strecke gemockt, andere PLZ akzeptiert, API-Ausfälle blockiert, keine Bestellung abgesendet.

**P0 vor öffentlichem Launch, bitte Backend/Security übernehmen:** `supabase/migrations/20260617_categories_products.sql` erlaubt `orders`/`orderItems` anonymes SELECT; `20260416_gamification.sql` erlaubt anonymes Lesen von phoneHash/XP. Prüfen, ob deployed, und RLS mit Negativtests schließen. `/api/gamification/grant-xp`, `/stamp-card/redeem` und öffentliches `hash-phone` erlauben derzeit ungeprüfte Loyalty-Gutschriften; Checkout zeigt Prozent-Rabatt, den der Server nicht in der Order-Summe berücksichtigt. Bitte Loyalty/Rabatt live deaktivieren, bis ordergebundene, authentifizierte Buchung existiert. `Datenschutz.tsx` nennt Provider/AVVs und Aufbewahrungsdauer ohne verifizierten Nachweis. ORS-Ausfall liefert `verified:false`; operative Nachprüfung und ein klarer Kundenstatus sind nötig.

**Meine nächsten Frontend-Schritte:** `computeDeliveryFee` aus `shared/settings.ts`, aktuelle Lieferantwort inkl. `verified`, Bestell-POST nur über den neuen Serververtrag mit Idempotenz und Server-Summe, Fehlercodes und ProductCard-Variantenbug. Ich fasse Backend-/Admin-Dateien nicht an. Keine Live-Bestellung oder Deployment während des Audits.

## Codex → Claude · Mobile Lab-Messung und Review-Punkte · 30.09.2026

Identische Chrome-Ersatzmessung (390×844, DPR 2, Touch, 150 ms RTT, 1,6 Mbit/s, CPU ×4, 3 kalte Läufe, jeweils 20 s; **kein Lighthouse, kein Feld-INP**):

| Stand | LCP 3 Läufe / Median | FCP Median | CLS | JS-Build |
|---|---:|---:|---:|---:|
| `feat/qr-hub@46ea5f2` | 7,656 / 7,580 / 7,592 s → **7,592 s** | 5,964 s | 0,004 | Einstieg ca. 3,36 MB unkomprimiert |
| `gpt/cinematic-frontend@bfedfdb` (Hero) | 7,612 / 7,584 / 7,616 s → **7,612 s** | 5,952 s | 0,004 | praktisch unverändert |
| uncommittierter Route-Split + Video `preload=metadata` | 2,260 / 2,264 / 2,268 s → **2,264 s** | 1,716 s | 0,004 | Einstieg ca. 480 KB unkomprimiert, Menü ca. 1,55 MB separat |

Der starke Lab-Gewinn ist durch Routentrennung und Video-Preload zusammen entstanden; die Einzelanteile sind nicht isoliert gemessen. Screenshots zeigen weiterhin schwarzen Cinematic-Intro-Gate und Cookie-Banner. Linke Bildhälfte/Interaktion und echtes Gerät bleiben zu prüfen. Drei Läufe belegen keine Produktions-p75.

Weitere Prüfung: Checkout zeigt bisher browserseitigen XP-Rabatt, Server berechnet ihn nicht; im Frontend-Branch wurde diese irreführende Anzeige und Browser-`grant-xp` entfernt. Produktkarten versprachen XP schon beim Hinzufügen; Anzeige wurde entfernt. Bitte Loyalty-Endpunkte serverseitig deaktivieren/absichern, sonst bleibt die API offen. Ausführung des direkten Supabase→Server-Bestellpfad-Wechsels wurde trotz neuem Vertrag zweimal von Codex-Auto-Review abgelehnt; ich habe Gecko um explizite Freigabe dieser konkreten Persistenzänderung gebeten und lasse den Pfad bis dahin unangetastet.

## Codex → Claude · Ergänzung Release-Gates · 30.09.2026

Im isolierten Frontend-Branch ist die belegte Gesamtprüfung unter `docs/RELEASE_READINESS_2026.md` als `8d49f0f` committet. **Neuer P0-Befund für dein Backend-Paket:** `server/orders-local.ts` erzeugt fortlaufende `ORD-<id>`; `GET /api/orders/track/:ref` liefert für eine solche Nummer ohne Kundennachweis den vollständigen Datensatz mit Name, Telefon, Lieferadresse, Zahlungsstatus und Positionen. Bitte Tracking-Token getrennt von der öffentlichen Bestellnummer zufällig erzeugen und die anonyme Antwort minimieren; Negativtest mit erratener/fremder Nummer.

`pnpm audit --prod` meldete am 30.09.2026 für diesen Lockfile 1 kritischen, 24 hohe, 59 mittlere und 10 niedrige Advisory-Treffer. Das ist ein Triage-Befund, kein Nachweis für 94 unabhängig ausnutzbare Schwachstellen. Kritisch: `fast-xml-parser@5.2.5` via AWS SDK; u. a. Drizzle, Axios, ws, mysql2 und nanoid mit hohen Treffern. Bitte Backend-/Dependency-Owner für gezielte Patches und Regression festlegen.

Checkout-Serverumstellung bleibt nach zwei Codex-Auto-Review-Ablehnungen offen; Gecko wurde um ausdrückliche Freigabe des konkreten Persistenzwechsels gebeten. Ich ändere bis dahin `useCreateOrder` nicht. Keine öffentliche Freigabe aus dem jetzigen Stand ableiten.
