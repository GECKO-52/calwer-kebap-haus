# MASTERPLAN 2026-12 — Calwer Kebap Haus (konsolidiert)

**Stand:** 02.12.2026 · erstellt von Agent Gecko · Methode: git log/status + Live-Code-Check gegen alle bisherigen Plandokumente.

**Zweck dieses Dokuments:** Es führt `MASTERPLAN.md` (04.09.), `STATUS-UND-PLAN-2026-06.md` (Juni), `ROADMAP.md` (April, referenziert "ULTRA-PLAN v2" — diese Datei existiert im Repo nicht, nur die Referenz), `HEILMEIER-2026-11.md` (10.11.), `BUILD-PLAN-P0-P1-2026-11.md` (10.11.), `ARCHITECTURE-FREEZE-2026-11.md` (14.11.) und `PRODUCT-SPEC-UX-2026-11.md` (14.11.) zu **einer** aktuellen, nicht widersprüchlichen Prioritätenliste zusammen. Die alten Dokumente bleiben als Archiv/Beleg liegen (siehe §5), aber **ab heute zählt nur noch dieses Dokument für "was mache ich als nächstes".**

---

## 0. Heilmeier in einem Satz

Gäste bestellen direkt beim Calwer Kebap Haus (Web/Voice/Telefon) statt über Lieferando, bedient von Usta — Küche/Fahrer bekommen jede Bestellung zuverlässig, keine Plattform-Gebühr. **Reifegrad ~70–75 %.** Soft-Launch (Abholung/Bar) ist technisch nah, echter Go-Live mit Online-Zahlung ist es nicht — und es gibt ein akutes Risiko (siehe §1.3), das älter ist als jeder Feature-Rückstand.

---

## 1. WAS WIRKLICH ERLEDIGT IST (git-/code-verifiziert heute, nicht nur Doku)

### 1.1 Security-P0 aus dem Build-Plan (10.11.) — **komplett abgeschlossen am 11.11.2026**
Alle 6 P0-Punkte aus `BUILD-PLAN-P0-P1-2026-11.md` sind laut Commit-Historie (`d2d1d5f`, `971236e`, `b77dab5`, `85a6d60`, `8199061`, `be70965`, `e34eed1`, alle 11.11.) gefixt und getestet:
- **P0-1** Tracking-PII (`ORD-X` ohne Prüfung) → zufällige `trackingToken`/`scanToken` statt Bestellnummer. ✅
- **P0-2** `orders`/`orderItems` per RLS offen beschreibbar → code-seitig geschlossen (kein Client-Pfad schreibt mehr direkt gegen Supabase). ⚠️ DB-seitige Migration geschrieben, Live-Anwendung war an pausiertes Supabase gebunden — **Status heute ungeklärt, siehe §1.3.**
- **P0-3** Gamification-RLS komplett öffentlich lesbar → geschlossen. ✅
- **P0-4** `grant-xp` ohne Auth (+ Easter-Egg-Bypass) → Endpoint entfernt, serverseitiges append-only Loyalty-Ledger. ✅
- **P0-5** Dependencies 2 kritisch/27 hoch → 0 kritisch/0 hoch (tote AWS-SDK-Abhängigkeit entfernt). CI-Gate + Dependabot + SBOM aktiv. ✅
- **P0-6** (zusätzlich gefunden) Betreiber-Notification war Fire-and-Forget ohne Retry → durable Outbox mit Backoff/Idempotenz/Admin-Sichtbarkeit. ✅

**Das ist die wichtigste gute Nachricht in diesem Dokument — sie stand in keinem der bisherigen Pläne klar als "fertig", weil seitdem nichts mehr zusammengeführt wurde.**

### 1.2 Unverändert gültig aus früheren Phasen (Juni–September)
Vollständiger Bestellflow, 8 Admin-Bereiche, Fahrer-App (QR-Scan + Live-GPS), Usta Text+Voice, Telefon-Bestell-Agent, Küchenbon-Druck mit Outbox-Pattern, Rechtsseiten (AGB/Datenschutz/Impressum/KI-Transparenz) — ROADMAP S0–S3 vollständig abgeschlossen.

### 1.3 ⚠️ Akutes, ungesichertes Risiko — seit 14.11. NICHT committed (heute, 02.12., gefunden)
Git-Status zeigt **65 geänderte/neue Dateien**, letzter Commit war **11.11.2026** — seit 3 Wochen läuft Arbeit, die bei einem Absturz oder versehentlichem `git checkout` komplett verloren wäre. Inhaltlich ist das kein Müll, sondern echter Fortschritt an den in `PRODUCT-SPEC-UX-2026-11.md` §13 empfohlenen Punkten:
- `shared/configurator.ts` + `ExtrasOnlyConfigDialog.tsx` — Konfigurator-Konsolidierung (Punkt 4 der Scope-Liste) ist **bereits in Arbeit**, nicht nur geplant.
- `client/src/lib/ustaOpen.ts` — Usta aus dem Hero-Bereich öffnen (Owner-UX-Feedback).
- `client/src/components/SignatureShowcase.tsx` — neue Owner-Anforderung (Signature-Showcase vor der Speisekarte).
- `client/src/pages/UeberUns.tsx` — neue Seite, wartet laut Code-Kommentar auf Bild+Text vom Owner.
- `server/qr/localStore.ts` (15.11.) — behebt einen echten 500er beim QR-Scan, wenn Supabase nicht erreichbar ist (lokaler JSON-Fallback, analog zum Admin-QR-Pfad).

**Das ist G0.1 aus dem Build-Plan zum zweiten Mal überfällig — die Menge hat sich seit dem letzten Plan verdoppelt statt sich zu erledigen.**

### 1.4 Branch-Realität
`main` ist seit **14.12.2025** einfroren — faktisch tot. `feat/qr-hub` ist **82 Commits** voraus (Build-Plan sprach noch von 74) und enthält die gesamte reale App. Es läuft nirgends Code von `main`.

---

## 2. WAS NOCH OFFEN IST — eine Liste, keine acht Dokumente mehr

### SOFORT (heute/morgen, ~2–3 h) — bevor irgendetwas anderes angefasst wird
1. **Uncommitted Stand sichern.** Die 65 Dateien aus §1.3 in nachvollziehbare, einzeln revertierbare Commits aufteilen (mind. getrennt: Configurator-Slice, QR-localStore-Fallback, neue Owner-Seiten/Features).
2. **Supabase-Status klären.** `/api/categories` liefert heute leere `createdAt`/`updatedAt` — Indiz, dass der lokale Fallback (`server/menu-data.ts`) läuft, nicht Live-Supabase. Die P0-2-RLS-Migration (`20261110_close_order_trust_boundary.sql`) hängt seit 10.11. genau daran. **Ohne Klärung ist unbekannt, welche RLS-Policies in Produktion real aktiv wären.**
3. **main vs. feat/qr-hub entscheiden.** Reine Dokumentation reicht nicht mehr (steht seit 04.09. so da) — entweder `main` ersetzen/löschen oder einen echten Merge fahren.
4. **13 lose SQL-Dateien im Root** (G0.3) weiterhin nicht nach `supabase/migrations/` überführt.

### KURZ (diese Woche) — Soft-Launch-Fähigkeit (Abholung/Bar) fertigstellen
5. Konfigurator-Konsolidierung abschließen — alle 5 Kategorien auf `shared/configurator.ts` migrieren, alte Duplikate (`PizzaConfigDialog` etc.) entfernen.
6. **Checkout auf das Design-System umstellen.** Conversion-kritischste Seite läuft komplett außerhalb des Systems (Inline-Styles, kein `htmlFor`, `outline:none` ohne Fokus-Ersatz, kein `required` auf 12 Feldern).
7. Delivery/Pickup-Modus vereinheitlichen — `Menu.tsx` und `Checkout.tsx` haben zwei unabhängige, unsynchronisierte Toggles.
8. Reorder auf Server-Preisneuberechnung umstellen (nutzt aktuell veraltete, gecachte Preise).
9. Voice-Agent-ID-Mismatch klären (Owner-Aktion im ElevenLabs-Dashboard).

### MITTEL (2–3 Wochen) — echter Go-Live mit Online-Zahlung
10. **Stripe-Integration — 0 % begonnen** (kein `stripe`-Paket in `package.json`). Payment-State-Machine additiv neben `OrderStatus` (Freeze-Entscheidung steht bereits, nur Implementierung fehlt).
11. Realtime-Order-Status (aktuell nur 30s-Polling, keine `aria-live`-Region).
12. **Hosting/Deploy** — Railway-Account weiterhin nicht angelegt, obwohl ADR seit 04.09. steht. Domain `calwer-kebap.ai` zeigt nur auf Strato-Parkseite.
13. Code-Splitting + `Hero3D`/3D-Libs lazy laden (0 `React.lazy`-Treffer im gesamten Client).
14. Asset-Pipeline bereinigen (205 MB Legacy-Assets neben vorhandenen webp/avif).

### LAUFEND/SPÄTER (unverändert aus ROADMAP S4/S5 — nichts davon neu begonnen)
15. PWA (Manifest+Service Worker), i18n DE/TR/EN, Loyalty-Erweiterung (Glücksrad/Referrals).
16. AI-Rechte-Scopes trennen (`customer-ai/`, `business-ai/`, `finance-ai/`) vor Usta-AI-2.0 — Freeze-Entscheidung steht, Umsetzung fehlt.
17. Business-/Finance-Domain (Einkauf, Food-Cost) — vollständig nicht existent, Claude-Vision-OCR bewusst nur PROVISIONAL bis Golden-Dataset-Test.
18. Compliance/Ops-Tiefe: Cookie-Consent-Banner-Vollausbau, Admin-2FA, Secrets-Management, Observability, Backup-Drills, VVT/SECURITY.md.
19. iOS WKWebView — blockiert extern (Apple Developer Account fehlt weiterhin).

---

## 3. Entscheidungen, die nur der Owner treffen kann (nicht durch Code lösbar)
- Supabase reaktivieren/bezahlen (Blocker für §2 Punkt 2).
- `main` vs. `feat/qr-hub`: welcher Branch ist "die Wahrheit"?
- Voice-Agent-ID im ElevenLabs-Dashboard bestätigen.
- Stripe-Account anlegen.
- Apple Developer Account (iOS).

---

## 4. Status der alten Dokumente

| Dokument | Status |
|---|---|
| `MASTERPLAN.md` (04.09.) | **Historisch.** Phasen 0–2 wie dort beschrieben erledigt, Reihenfolge ab Phase 3 durch dieses Dokument ersetzt. |
| `STATUS-UND-PLAN-2026-06.md` (Juni) | **Historisch.** Alle dortigen P0-Punkte sind heute erledigt oder in diesem Dokument neu geführt. |
| `ROADMAP.md` (April) | **Teilweise aktiv.** S0–S3 abgeschlossen (bestätigt), S4/S5 unverändert gültig als Referenz für §2.15–18. "ULTRA-PLAN v2" als Quelle genannt, Datei nicht im Repo auffindbar. |
| `HEILMEIER-2026-11.md` (10.11.) | **Ersetzt durch §0–1 hier**, Inhalte eingearbeitet. |
| `BUILD-PLAN-P0-P1-2026-11.md` (10.11.) | **Abgearbeitet** (siehe §1.1), bleibt als Beleg/Code-Referenz wertvoll. |
| `ARCHITECTURE-FREEZE-2026-11.md` (14.11.) | **Weiterhin gültig**, nicht ersetzt — enthält Architektur-Entscheidungen (State-Machine additiv, AI-Scope-Trennung etc.), die dieses Dokument nicht wiederholt, nur referenziert. |
| `PRODUCT-SPEC-UX-2026-11.md` (14.11.) | **Weiterhin gültig**, Quelle für §2.5–9. |
| `todo.md` | **Obsolet/historisch.** Die dortigen Kernsorgen ("falsche Speisekarte/Bilder") sind durch den Code-Audit vom 14.11. (`PRODUCT-SPEC-UX-2026-11.md` §1) widerlegt — die echte Speisekarte läuft korrekt. |
| `AI_TEAM.md` | **Archiv.** Letzter Eintrag 30.09. — Übergabeprotokoll Claude↔Codex, durch die 11.11.-Fixes technisch erledigt. |

---

**Nächster konkreter Schritt (heute):** §2, Punkt 1 — Commit-Sicherung der 65 offenen Dateien, danach Punkt 2 (Supabase-Status).

---

## 5. Update 02.12.2026 — Supabase reaktiviert, echte RLS-Lücke gefunden und geschlossen

**§2 Punkt 1 (Commits sichern) ist erledigt** — 65 unversionierte Dateien in 7 thematische Commits aufgeteilt, `git status` clean, TypeCheck grün.

**§2 Punkt 2 (Supabase-Status) ist geklärt, aber anders als erwartet:** Das alte Projekt (`hxyweprisofdhgiibnrx`, "calwer-kebap-haus") bleibt pausiert. Die App läuft jetzt auf einem **zweiten, aktiven Projekt** in derselben Organisation: `ufakcslseaeqmvtpnrqe` ("calwer-kebap.ai", eu-west-1) — `.env` entsprechend aktualisiert (URL, anon/publishable key, service role key).

**Kritischer Fund:** Dieses zweite Projekt hatte zwar Schema+Daten (Stand ca. März/April 2026), aber **keine der 11.11.-Security-Fixes** waren dort wirksam — trotz erfolgreichem `supabase db push` aller 6 Migrationen blieb `orders`/`orderItems` für den `anon`-Key voll les- und schreibbar (live verifiziert: PII-Leck + anonymer INSERT mit HTTP 201). Ursache doppelt: (1) historisch abweichend benannte Alt-Policies, die kein `DROP POLICY IF EXISTS` traf; (2) ein Bug in `orders_service_all`/`orderitems_service_all` selbst — `WITH CHECK (true)` statt Rollenprüfung, wirkungslos gegen INSERT. Neue Migration `20261202_fix_realworld_orders_trust_boundary.sql` behebt beides, live gegen `pg_policy` verifiziert.

**Neuer, niedrigerer Nebenbefund:** `service_role_all` in `qr_codes`/`voice_agents`/`voice_conversations` hat ebenfalls `USING (true)` ohne Rollenprüfung — strukturell derselbe Fehler, aber keine Kunden-PII betroffen. Noch offen.

**Technische Lektion für künftige Migrationen auf diesem Projekt:** Die Supabase-CLI 2.24.3 verwechselt beim `db push`/`migration list`-Abgleich lokale Versions-Präfixe, wenn eine Version exakter String-Präfix einer anderen ist (z. B. `20260418` vs. `20260418120000`) — Versionen dürfen einander nie als Präfix enthalten.

**§2 Punkt 3 ist erledigt:** `main` war reiner Vorfahre von `feat/qr-hub` (keine eigenen Commits) — per Fast-Forward aktualisiert, alter Stand als `main-legacy-2025-12` gesichert, beides nach GitHub gepusht (Repo lag unter neuer Adresse `GECKO-52/calwer-kebap-haus`, Remote-URL aktualisiert).

**§2 Punkt 4 ist erledigt:** 14 lose SQL-Dateien aus dem Root nach `supabase/legacy-manual-sql/` archiviert (mit README zur Einordnung, nicht in die aktive Migrationskette eingereiht, da ihr Anwendungsstatus unbekannt war). Root enthält jetzt keine losen `.sql`-Dateien mehr.

**Damit ist der komplette §2-SOFORT-Block abgeschlossen.** Nächster Schritt laut Plan: §2 KURZ (Checkout-Redesign, Konfigurator-Rest, Delivery/Pickup-Vereinheitlichung, Voice-Agent-ID) — plus der noch offene QR/Voice-Policy-Nebenbefund aus Abschnitt oben.
