# MASTERPLAN — Calwer Kebap Haus
Vom heutigen Stand (~70 %) zum finalen, bulletproofen, cinematischen Bestellsystem
**Stand: 4. September 2026**

Basis: [STATUS-UND-PLAN-2026-06.md](STATUS-UND-PLAN-2026-06.md) · [ROADMAP.md](ROADMAP.md) · Cinematic-PRD · Sprint-Status Sprint 1–3

---

## 0. Was wir wirklich wollen (Heilmeier-Katechismus)

| # | Heilmeier-Frage | Antwort |
|---|---|---|
| 1 | Was versuchst du zu erreichen? | Gäste bestellen direkt bei uns statt über Lieferando — schneller, schöner und mit Usta als Stimme des Ladens. Kein Prozent Provision, volle Kontrolle über Kunde und Daten. |
| 2 | Wie wird es heute gemacht, wo sind die Grenzen? | Lieferando/Telefon. 13–30 % Provision, keine Kundendaten, generische Optik, kein Loyalty, keine Stimme. |
| 3 | Was ist neu, warum glaubst du, dass es funktioniert? | Eigene App + KI-Assistent (Text/Voice) + Fahrer-App + Gamification + cinematischer Markenauftritt. 70 % bereits gebaut und live-getestet. |
| 4 | Wen interessiert das? Was ändert sich? | Gäste (< 60 s Bestellen, Punkte, Usta), Küche (sofort + korrekt), Fahrer (Navigation, QR), Gecko (Marge, Daten, kebap.deluxe SaaS). |
| 5 | Risiken? | (a) Bestellungen gehen verloren. (b) Zahlungsfläche ohne Härtung. (c) Hosting passt nicht. (d) Effekte fressen Conversion. (e) Solo-Entwickler: Zeit und Fokus. |
| 6 | Was kostet es? | Hosting ~10–30 €/Mon., Stripe 1,5 % + 0,25 €, APIs nach Verbrauch. Zeit: Phase 1–2 ≈ 50–70 h, Cinematic ≈ 20–30 h, Produktreife ≈ 20 h. |
| 7 | Wie lange? | 8–10 Wochen bei ~10 h/Woche. Qualität vor Tempo. |
| 8 | Zwischen- und Endprüfungen? | Jede Phase endet mit Go/No-Go-Tor. Endprüfung = Pre-Mortem + Freitagabend-Simulation + Pentest, dann 2-wöchiger Soft-Launch. |

**Der eine Satz:**
> Am Freitagabend um 19:30 kommen 40 Bestellungen in zwei Stunden rein — jede erreicht die Küche, jede wird bezahlt, jeder Fahrer findet die Tür, und die Seite sieht dabei aus wie ein Kurzfilm.

---

## 1. Simulationen — wo und wofür

| Methode | Wo | Was sie leistet |
|---|---|---|
| Heilmeier-Mini (3 Fragen) | Tor vor jeder Phase | Verhindert, dass wir Dinge bauen, die keiner braucht |
| FMEA | Phase 2 + Phase 4 | Priorisiert Fehlerquellen objektiv |
| Pre-Mortem | Phase 6 | „Es ist Dezember, der Launch ist gescheitert — warum?" |
| Freitagabend-Simulation | Phase 6 | 40 Bestellungen in 120 Min., Poisson-Verteilung |
| Chaos-Test | Phase 6 | Drucker aus, WLAN weg, Stripe-Webhook verzögert |
| Monte Carlo (leicht) | Phase 0 | Aufwandsschätzung min/wahrscheinlich/max |
| Sensitivitätsanalyse | Phase 7 | Effekt → Δ LCP/INP auf Mid-Range-Android |

---

## 2. Grundregeln für alle Phasen

- **Arbeitsverzeichnis:** `/Users/gecko365/calwer kebap /` (HOME, mit Leerzeichen). Desktop-Kopie nie anfassen.
- **Ein Branch pro Phase**, gemergt nur nach bestandenem Tor.
- **Definition of Done:** Code + TypeCheck grün + Akzeptanzkriterium manuell geprüft + Eintrag in todo.md.
- **Bulletproof First:** Keine Zahlungsfläche live vor Phase 5 und 6.
- **Nichts Cinematisches vor Phase 7** (außer Sprint 3 abschließen).
- **Fertig-Meldung:** Was gebaut · Was getestet · Was offen · Nächstes Tor.

---

## 3. Phase für Phase

### PHASE 0 · Fundament fixieren (½ Tag)
**Status: ABGESCHLOSSEN**

- [x] 0.1 MASTERPLAN.md ins Repo
- [x] 0.2 Monte-Carlo-Schätzung entfällt (direkt in Phase-Dauer dokumentiert)
- [x] 0.3 .env.example vollständig (inkl. PRINTER_IP, BREVO, Stripe)
- [x] 0.4 Konfigurationsquelle: shared/business.ts — überall importiert, kein Hardcoding

**Tor 0 → 1:** MASTERPLAN im Repo ✅ · .env.example vollständig · Konfigurationsquelle entschieden

---

### PHASE 1 · Sprint 3 abschließen (1–2 Tage)
**Status: ~95 % fertig**

- [x] SplitReveal-Komponente erstellt (useEffect, kein @gsap/react)
- [x] MotionPreferenceContext + Provider in main.tsx
- [x] SplitReveal auf "Unsere Speisekarte" (CinematicSections) + "Nicht Fast Food. Echtes Essen."
- [x] 1.1 SplitReveal auf Menu h2 "Unsere Speisekarte" + h3 "Best of Month"
- [x] 1.2 Lenis bei Reduced-Motion nicht starten (main.tsx)
- [x] 1.3 In-Page-Motion-Toggle im Menu-Footer
- [x] 1.4 TypeCheck 0 Fehler ✅
- [ ] 1.5 Handytest über ngrok (iPhone + Android, Reveals + Reduced-Motion)

**Tor 1 → 2:** TypeCheck grün · Reduced-Motion funktioniert nachweislich · Bundle-Baseline dokumentiert

---

### PHASE 2 · Blocker-Sprint (2–3 Tage)
**Status: ABGESCHLOSSEN (außer 2.5 Handytest)**

FMEA (Skala 1–10, RPZ = W × A × E, höchste zuerst):

| Fehlerart | W | A | E | RPZ | Rang | Status |
|---|---|---|---|---|---|---|
| Bestellbenachrichtigung nicht verdrahtet | 10 | 10 | 8 | 800 | 1 | ✅ bereits verdrahtet |
| .env unvollständig → APIs fallen still aus | 10 | 8 | 6 | 480 | 2 | ✅ Startup-Check + Tests |
| Mindestbestellwert widersprüchlich | 7 | 7 | 4 | 196 | 3 | ✅ shared/business.ts überall |
| Voice-Agent-ID falsch | 8 | 5 | 3 | 120 | 4 | ⏳ Hakki muss Agent-ID prüfen |

Schritte:
- [x] 2.1 Bestellbenachrichtigung verdrahtet (beide Pfade: tRPC + REST)
- [x] 2.2 Startup-Check: exit(1) bei fehlenden Keys; 4 Tests grün
- [x] 2.3 Mindestbestellwert: shared/business.ts = einzige Quelle
- [ ] 2.4 Voice-Agent-ID: Hakki muss ElevenLabs Dashboard prüfen
- [ ] 2.5 E2E-Regressionsdurchlauf auf echten Geräten (Handytest)

**Tor 2 → 3:** Alle 4 RPZ-Punkte < 50 · E2E auf Handy bestanden

---

### PHASE 3 · Hosting-ADR + Staging (1 Tag)
**Status: Config fertig, Deploy wartet auf Railway-Account**

Optionen:
| Option | Frontend | Express | Realtime | Aufwand | Kosten/Mon. |
|---|---|---|---|---|---|
| A · Vercel + Railway/Fly | Vercel | eigener Server | Supabase Realtime | mittel | ~10–20 € |
| B · Alles Vercel | Vercel | umgebaut | nur Supabase | hoch | ~0–20 € |
| C · VPS (Hetzner) + Caddy | VPS | VPS | alles | niedrig, Wartung | ~5–10 € |

- [x] 3.1 ADR geschrieben (docs/adr/001-hosting.md) — Entscheidung: Vercel + Railway
- [x] 3.1b vercel.json + railway.json + Procfile + /api/health Endpoint
- [ ] 3.2 Railway-Account anlegen + Express-Service deployen
- [ ] 3.3 Vercel-Projekt verknüpfen + HTTPS
- [ ] 3.4 Testbestellung über Mobilfunk

**Tor 3 → 4:** ADR gemergt · Staging erreichbar · Testbestellung bestanden

---

### PHASE 4 · Go-Live-Features (1–2 Wochen)

- [ ] 4.1 Stripe Payment Intents + Apple/Google Pay (Testmodus)
- [ ] 4.2 Bestellstatus-Maschine: pending → confirmed → preparing → out_for_delivery → delivered
- [ ] 4.3 Realtime-Status für Gäste (RLS: nur eigene Order)
- [ ] 4.4 Benachrichtigungs-Fallback-Kette (Realtime → Polling → E-Mail/SMS)
- [ ] 4.5 FMEA Zahlung (doppelte Zahlung, Webhook-Timing, Karte abgelehnt, Abbruch)

**Tor 4 → 5:** Stripe-Testmodus E2E bestanden · Realtime synchron · Fallback getestet

---

### PHASE 5 · Security & Compliance (2–3 Wochen)

- [ ] 5.1 Auth (Supabase Auth), Gast-Checkout primär, Admin/Fahrer mit Rollen
- [ ] 5.2 RLS-Vollaudit (docs/security/rls-matrix.md)
- [ ] 5.3 Input-Validierung (zod), Server berechnet Preise
- [ ] 5.4 Rate-Limiting auf allen kritischen Endpunkten
- [ ] 5.5 Security-Header (CSP, HSTS)
- [ ] 5.6 Fehlerbehandlung (keine Stacktraces nach außen)
- [ ] 5.7 DSGVO-Werkzeuge (Export, Löschung, Fristen, VVT)
- [ ] 5.8 Backup-Restore bestanden

**Tor 5 → 6:** RLS vollständig · Header-Scan Note A · Restore bestanden

---

### PHASE 6 · Bulletproof-Gate (1 Woche)

- [ ] 6.1 Pre-Mortem (schriftlich, 10 Gründe warum der Launch scheitert)
- [ ] 6.2 Freitagabend-Simulation: 40 Bestellungen in 120 Min., Poisson, k6
- [ ] 6.3 Chaos-Test (Drucker aus, WLAN weg, Stripe verzögert, Fahrer offline)
- [ ] 6.4 Pentest (OWASP Top 10)
- [ ] 6.5 Pre-Mortem-Punkte abarbeiten

**Tor 6 → 7 (Bulletproof-Tor):** Simulation 3/3 · Chaos-Tabelle grün · Pentest ohne kritisch/hoch · **Stripe Live schalten**

---

### PHASE 7 · Cinematic Signature (1–2 Wochen)

- [ ] 7.1 Fotomaterial „Vom Spieß zum Teller" (4 Stationen, schwarzes Tuch, Stativ)
- [ ] 7.2 PinnedScrub-Komponente (ScrollTrigger pin + scrub, ImageBitmap Canvas, Crossfade-Fallback)
- [ ] 7.3 Sortengrid nach dem Scrub (Döner/Dürüm/Lahmacun/Teller + Gold-CTA)
- [ ] 7.4 Loyalty-Modul auf Startseite
- [ ] 7.5 Magnetic Buttons (pointer:fine, Delta 0.15, Reduced-Motion aus)
- [ ] 7.6 Masked Image Reveals + Parallax
- [ ] 7.7 Sensitivitätsanalyse (Lighthouse Mobile vor/nach jedem Effekt)

**Tor 7 → 8:** LCP ≤ 2,5 s · INP ≤ 200 ms · CLS ≤ 0,1 · Scrub flüssig auf Android

---

### PHASE 8 · Produktreife (1 Woche)

- [ ] 8.1 PWA Manifest + Service Worker (App-Shell, kein Bestell-Cache)
- [ ] 8.2 i18n DE/TR/EN (react-i18next)
- [ ] 8.3 Voice-Testprotokoll (20 Sätze × 3 Sprachen)
- [ ] 8.4 Toten Code entfernen (knip/ts-prune)
- [ ] 8.5 Fahrer-Onboarding (1-seitige Anleitung, Durchlauf mit allen Fahrern)

**Tor 8 → 9:** PWA installierbar · 3 Sprachen · Voice ≥ 90 % korrekt · Fahrer haben Durchlauf gemacht

---

### PHASE 9 · Soft-Launch → Launch → Rückschau (2 Wochen + 1 Tag)

- [ ] 9.1 Soft-Launch (14 Tage, Familie + Stammkunden, Lieferando parallel)
- [ ] 9.2 Go/No-Go: ≥ 30 Bestellungen · 0 verloren · 0 ungelöste Zahlungsfehler
- [ ] 9.3 Launch: Aufkleber, Flyer, Instagram-Reel
- [ ] 9.4 Post-Mortem → kebap.deluxe

---

## 4. Gesamtübersicht

| Phase | Inhalt | Dauer (wahrsch.) | Tor |
|---|---|---|---|
| 0 | Fundament, .env.example, Konfigquelle | ½ Tag | Dokumente im Repo |
| 1 | Sprint 3 abschließen | 1–2 Tage | TypeCheck grün, Reduced-Motion |
| 2 | Blocker-Sprint (4 rote Punkte) | 2–3 Tage | E2E auf Handy |
| 3 | Hosting-ADR + Staging | 1 Tag | Testbestellung über Mobilfunk |
| 4 | Stripe (Test), Realtime, Benachrichtigung | 1–2 Wo. | Fallback-Kette getestet |
| 5 | Security S0–S5, DSGVO, Backups | 2–3 Wo. | Restore bestanden |
| 6 | Bulletproof-Gate | 1 Wo. | **Stripe Live** |
| 7 | Cinematic Signature | 1–2 Wo. | CWV grün auf Mobil |
| 8 | PWA, i18n, Voice, Cleanup | 1 Wo. | Fahrer-Durchlauf |
| 9 | Soft-Launch → Launch | 2 Wo. | Go/No-Go |

**Summe wahrscheinlich: ~9–10 Wochen bei ~10 h/Woche**

---

## 5. Nächster konkreter Schritt

**Heute (Phase 0):** MASTERPLAN.md ins Repo ✅ · .env.example vollständig · Konfigurationsquelle entscheiden

**Diese Woche (Phase 1):** Sprint 3 zu Ende · Tor 1 melden (Was gebaut · Was getestet · Was offen · Nächstes Tor)

**Danach Phase 2:** Blocker-Sprint mit FMEA-Tabelle, Zeile 1: Bestellbenachrichtigung verdrahten.
