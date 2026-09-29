# Calwer Kebap — Status & Vollständiger Plan (Juni 2026)

> Code-verifizierte IST-Analyse (Backend + Frontend + Daten/Infra), erstellt von Agent Gecko.
> Echter Projektpfad: `/Users/gecko365/calwer kebap /` (Home, mit Leerzeichen). NICHT der Desktop-Ordner.

## Reifegrad: ~70 % — Soft-Launch-fähig (Abholung/Bar), aber NICHT Go-Live-fertig

Die App ist für ein Kebap-Restaurant erstaunlich weit: vollständiger Bestell-Flow, KI-Sprachassistent, Admin-Backoffice, Fahrer-App. Was einen echten Go-Live blockiert: **Bestell-Benachrichtigung ist nicht sauber verdrahtet**, **keine Online-Zahlung**, und die **Compliance/Ops-Schicht** ist erst angefangen.

---

## 1. WAS DIE APP KANN (funktioniert, code-verifiziert)

### Kunde
- Speisekarte aus Supabase (Kategorien, Produkt-Grid, Bilder)
- Produkt-Konfiguratoren: Pizza (Größe + 20 Extras), Döner, Calzone/Pide, Salat (Pflicht-Dressing), Menü-Wizard (mehrstufig)
- Warenkorb (CartSidebar): Mengen, Extras, „letzte Bestellung wiederholen"
- Checkout: Lieferung/Abholung, Validierung, Wunschzeit, Mindestbestellwert, Tier-Rabatt, Widerrufs-Hinweis, Bestellnummer
- **KI-Assistent „Usta" (Text + Voice)** — `UnifiedAssistant.tsx`, ElevenLabs WebRTC (`@elevenlabs/react`), Text-Chat über Claude Haiku. clientTools: `get_menu`, `add_to_cart`, `get/remove/update/clear_cart`, `checkout`, Gamification. EU-AI-Act-Disclosure vor Voice-Start.
- Gamification „Döner-Quest" (XP/Tiers, serverseitig cheat-geschützt)
- Cookie-Consent (eigener Banner, DSGVO/TTDSG), Rechts-Seiten (Impressum/Datenschutz/AGB/KI-Transparenz) vollständig

### Admin (`/admin`, Token-geschützt) — 8 Bereiche
Übersicht (Live-Feed) · Bestellungen (Status-Maschine) · Menü-Editor (CRUD) · QR-Codes (Generierung + Tracking) · Voice-Agents (CRUD) · Fahrer (Leaflet-Live-Karte + GPS) · Analytics (Heatmap) · Wallet (Platzhalter)

### Fahrer (`/fahrer`)
Scan-Button, Tagesstatistik, Touren-Liste, In-App-QR-Scanner (`@zxing/browser`, Rückkamera)

### Backend / Infra
- Express-REST-Server (Entrypoint `server/_core/index.ts`)
- Supabase = primäre DB (Catalog, Orders, QR, Gamification, Voice-Agents, Storage `product-images`)
- Universal-QR-Hub (`/q/:slug` → Redirect), QR-Bildgenerierung
- Security-Baseline: helmet (CSP), cors-Allowlist, rate-limit (10/min auf /api/chat), pino mit PII-Redaktion, timing-safe Admin-Token
- KI-Guardrails (Prompt-Injection-Block, Katalog-Validierung, EU-AI-Act-Handoff), 28 Test-Dateien / ~190 Fälle (stark bei Preis-Logik + Anti-Cheat)
- Supabase Edge Function `notify-order` (Brevo-Mail) — existiert
- iOS: WKWebView-Wrapper (SwiftUI, Mikrofon/Kamera-Auto-Grant für Voice), deploy-blockiert (kein Signing-Team)

---

## 2. WAS FEHLT / LÜCKEN (priorisiert)

### 🔴 P0 — Launch-kritisch (Bugs & Verdrahtung, schnell behebbar)
1. **Bestell-Benachrichtigung nicht verdrahtet:** Der aktive REST-Pfad `POST /api/orders` ruft `notifyOwner` NICHT auf. Risiko: Bestellung kommt rein, Restaurant erfährt nichts. → Notify (Mail via Brevo-Edge-Function ODER WhatsApp) an den aktiven Order-Pfad hängen.
2. **Widersprüchliche Geschäftswerte:** Mindestbestellwert/Liefergebühr unterschiedlich an 3 Stellen — CartSidebar (10€/2€), Checkout (15€/kostenlos), Voice-Prompt (15€/1€). → eine Single Source of Truth.
3. **Voice-Agent-ID-Mismatch:** App nutzt `VITE_ELEVENLABS_AGENT_ID` (`m6IJOp9...`) — NICHT der heute konfigurierte „Hasan Usta" (`agent_7601kv37wb0eftk8hrqcaabmf3sk`). → entscheiden welcher gilt, ID angleichen, Tools im ElevenLabs-Dashboard deklarieren.
4. **Dev-Server läuft aus FALSCHEM Ordner** (Desktop-Duplikat, Stand April) statt Home. → alten Server stoppen, aus Home starten, Desktop-Duplikat archivieren.
5. **`.env` unvollständig:** nur leere Platzhalter. Vor Go-Live: SUPABASE-Keys, ANTHROPIC_API_KEY, ADMIN_API_TOKEN, JWT_SECRET, GAMIFICATION_SALT, CORS_ORIGINS, Brevo-Key + RESTAURANT_EMAIL setzen.

### 🟠 P1 — Go-Live-Features
6. **Payment komplett fehlt** — kein Stripe/PayPal/Webhook; `paymentStatus` immer „pending". PayPal im UI deaktiviert. → Stripe Checkout (PCI-SAQ-A) + Webhook `/api/stripe/webhook` mit Signaturprüfung + Bestätigungsmail.
7. **Realtime-Order-Status** — nur Polling, kein Supabase Realtime. → Live-Status `angenommen→Küche→Fahrer→geliefert`, Kunden-Tracking-Seite `/order/:id`.
8. **Hosting-Strategie unklar** — `vercel.json` passt nicht zum langlebigen Express-Server. → Backend auf Railway/Render/Fly (oder Server-Refactor), Frontend Vercel.

### 🟡 P2 — Produkt-Reife
9. **PWA fehlt** (kein manifest.json, kein Service Worker) → installierbar + Offline-Menü-Cache
10. **i18n fehlt** (nur DE) → DE/TR/EN (i18next)
11. **Voice end-to-end verifizieren** — clientTools existieren, aber Dashboard-Agent muss sie deklarieren; Bestellung per Sprache durchtesten
12. **Admin Wallet** = Platzhalter; **Analytics-Conversion** offen
13. **Hardcodierte ngrok-URL** im Fahrer-Scanner → durch echte Domain/Tunnel ersetzen
14. **Toter Code aufräumen:** tRPC-Stack (3 Router-Varianten, nirgends gemountet), `VoiceAgent.tsx`/`AIChatBox.tsx`/`OrderChatbot.tsx`/`Home.tsx`/`VirtualStore.tsx` (nicht im Live-Flow), doppeltes DB-Schema (Drizzle/MySQL verwaist vs. Supabase/Postgres produktiv), ~15 lose `supabase-*.sql`/`fix-*.sql` im Root
15. **Hero3D ist kein echtes 3D** (nur Bild); echtes Three.js (`VirtualStore`) ungenutzt — entweder einbinden oder Deps entfernen

### 🟢 P3 — Hardening / Compliance / Ops (ROADMAP S2/S3/S5)
- Admin hinter Passkey/2FA (aktuell nur Shared-Token); JWT-TTL 1J→15min+Refresh (im OAuth-Pfad); Secrets-Management (Doppler/1Password); Gitleaks-Hook
- Recht-Rest: Footer-Links auf alle 4 Seiten, AVV signiert (Anthropic/ElevenLabs/Supabase/Vercel), `datenschutz@calwer-kebap.de`, AI-Audio-Disclosure beim First-Connect, KI-Badge
- Ops: Lighthouse/axe/ZAP in CI (Heilmeier-Gate, alle ungemessen), Observability (Pino→Axiom/Loki), Backup/PITR + Restore-Drill, SBOM/osv-scanner/Dependabot, Compliance-Docs (VVT, SECURITY.md, Runbook)

### 🔵 P4 — iOS (extern blockiert)
- WKWebView-Wrapper fertig, wartet auf **Apple Developer Account** (Signing-Team leer)

---

## 3. WAS WIR NOCH BRAUCHEN (externe Voraussetzungen / Entscheidungen)
- **Stripe-Account** (Online-Zahlung) — oder bewusst nur Bar/Abholung zum Start
- **ELEVENLABS_API_KEY mit `convai`-Scopes** (für Voice-Backend / signierte URL / Agent-Automatisierung)
- **Brevo-API-Key + RESTAURANT_EMAIL** (Mail-Notify) ODER echte WhatsApp-Business-API
- **Hosting-Entscheidung** fürs Backend (Railway/Render/Fly vs. Vercel)
- **Domain-Email** `datenschutz@calwer-kebap.de`
- **Apple Developer Account** (iOS-Deploy)
- **Geschäftswerte final** (Mindestbestellwert, Liefergebühr, Lieferradius) — eine verbindliche Quelle

---

## 4. EMPFOHLENE REIHENFOLGE
1. **P0 in 1 Sprint** — Bestell-Notify verdrahten, Geschäftswerte vereinheitlichen, Voice-Agent-ID klären, Server-Ordner fixen, `.env` befüllen. Danach ist ein **Soft-Launch (Abholung/Bar)** möglich.
2. **P1** — Stripe + Realtime-Status + Hosting. Danach **echter Go-Live mit Online-Zahlung**.
3. **P2/P3 laufend** — PWA, i18n, Aufräumen, Hardening, Compliance bis zum vollen „SOTA-2026"-Anspruch der ROADMAP.
4. **P4** — iOS, sobald Apple-Account da.
