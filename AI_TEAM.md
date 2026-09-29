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
