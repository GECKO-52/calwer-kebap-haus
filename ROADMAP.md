# Calwer Kebap — SOTA-2026 Roadmap

> Quelle: ULTRA-PLAN v2 (Recht + Hardening + AI-Act + Produkt + Ops)
> Stand: April 2026
> Verantwortlich: Eigentümer + Gecko-Agent

Statuslegende: ⬜ offen · 🟦 in Arbeit · ✅ erledigt · 🚫 verworfen

---

## ✅ S0 — Incident Response (T 0–2h) — ABGESCHLOSSEN
- ✅ `.env`-Status verifiziert: nicht in Git-Historie (Audit-Befund war falsch)
- ✅ Vite/Umami-Bug behoben (`%VITE_ANALYTICS_ENDPOINT%` raus aus `client/index.html`)
- ✅ `lang="de"` statt `"en"` (a11y/SEO)
- ⬜ Optional: regelmäßige 90-Tage-Key-Rotation einplanen (kein Leak)

## ✅ S1 — Recht-Minimum (Launch-Blocker) — ABGESCHLOSSEN
- ✅ `/datenschutz` erweitert: Drittland-Tabelle, KI-Section, DSB-Email
- ✅ `/agb` neu (§ 1–9, Widerrufs-Ausschluss §312g II Nr.2 BGB)
- ✅ `/ki-transparenz` neu (EU AI Act Art. 50)
- ✅ Routes in `App.tsx` registriert
- ⬜ Footer-Links auf alle 4 Seiten + Cookie-Consent-Banner (Klaro!) — **noch ausstehend**
- ⬜ AVV-Texte signiert (Anthropic, ElevenLabs, Supabase, Vercel) — Owner-Aktion
- ⬜ Domain-Email `datenschutz@calwer-kebap.de` einrichten

## ✅ S2 — System-Hardening — ABGESCHLOSSEN
- ✅ `helmet()` mit produktiver CSP
- ✅ `cors()` Whitelist via `CORS_ORIGINS` env
- ✅ `express-rate-limit`: 120/min global, **10/min auf `/api/chat`** (verifiziert: 429 ab Req 11)
- ✅ `pino` strukturiertes Logging mit PII-Redaktion (Cookie/Email/Phone/Address)
- ✅ Body-Size-Limit von 50mb → 1mb
- ⬜ JWT-TTL: 1y → 15min + Refresh-Token 7d HttpOnly (Datei: `server/_core/oauth.ts`)
- ⬜ SameSite "none" → "lax" (Datei: `server/_core/cookies.ts`)
- ⬜ Admin-Route hinter Passkey/2FA (`/admin`)
- ⬜ Gitleaks Pre-Commit Hook
- ⬜ Secrets nach Vercel/Doppler/1Password CLI auslagern

## ✅ S3 — AI-Act Deep-Dive — ABGESCHLOSSEN
- ✅ `server/_core/ai-guardrails.ts`: Handoff/Injection/Order-Validator
- ✅ `/api/ai/validate-order` Endpoint (Hallu-Block)
- ✅ Supabase-Backed Catalog Lookup
- ✅ System-Prompt um KI-Transparenz + Sicherheits-Leitplanken erweitert
- ✅ 18 Red-Team-Tests (`server/ai-redteam.test.ts`) — alle grün
- ⬜ ElevenLabs Audio-Disclosure beim First-Connect ("Sie sprechen mit unserem KI-Assistenten")
- ⬜ Visueller "KI"-Badge im Usta-Widget
- ⬜ Trennung Operations-Logs (30d) vs. Training-Logs (Opt-in)
- ⬜ Model-Card als `docs/usta-model-card.md`

## ⬜ S4 — Produkt-Perfektion (2 Wochen)
### Payment
- ⬜ Stripe Checkout Redirect (PCI-SAQ-A)
- ⬜ Webhook `/api/stripe/webhook` mit Signaturprüfung
- ⬜ Bestellbestätigungsmail (Resend/Postmark)

### Realtime / Status
- ⬜ Supabase Realtime: Order-Status `angenommen → Küche → Fahrer → geliefert`
- ⬜ Push-Notifications (Web Push API) + SMS-Fallback (Twilio)
- ⬜ Live-Tracking-Seite `/order/[id]`

### PWA
- ⬜ `manifest.json` + Icons (192/512/maskable)
- ⬜ Service Worker (Workbox) — Offline-Menu-Cache
- ⬜ Add-to-Home-Screen Prompt

### Address & Geofence
- ⬜ OpenCage/Mapbox Autocomplete (DSGVO-freundlicher als Google)
- ⬜ Liefergebiet als Polygon (Turf.js)
- ⬜ Mindestbestellwert je Zone

### Admin-Dashboard
- ⬜ Live-Order-Liste mit Sound-Alert
- ⬜ Tageskasse-CSV Export (DATEV-kompatibel, §147 AO)
- ⬜ Produkt-CRUD + Bild-Upload (Supabase Storage)
- ⬜ Öffnungszeiten-Override (Feiertag/Urlaub)

### Kasse / Bondrucker
- ⬜ ESC/POS Bondruck via Netzwerk (Epson TM-T20)
- ⬜ ODER Lieferando-Bridge (falls Gerät vorhanden)

### Loyalty „Döner-Quest"
- ⬜ XP/Level-System (Telefon-Hash als Pseudonym)
- ⬜ Daily „Dreh am Spieß"-Glücksrad
- ⬜ Smart-Deep-Link Referrals
- ⬜ KI-Hyper-Personalisierung: Freitag-17:00-Push für Stammkunden

### Voice end-to-end
- ⬜ ElevenLabs Tool-Calls: `add_to_cart`, `confirm_order`, `request_delivery`
- ⬜ Audio-Konsens-Dialog vor Mikrofon-Permission

### Mehrsprachigkeit
- ⬜ i18next: DE/TR/EN
- ⬜ Voice-Bot Sprach-Detect

### Reviews
- ⬜ Trusted-Shops oder eigene Bewertungen (rate-limited, mit Captcha)

## ⬜ S5 — Ops, Quality, BFSG (laufend)
### Tests
- ⬜ Vitest Coverage ≥ 80% (server)
- ⬜ Playwright E2E: Bestell-Flow, KI-Handoff, Checkout
- ⬜ Lighthouse-CI in PR (Threshold ≥ 95)

### Accessibility (BFSG / WCAG 2.2 AA)
- ⬜ axe-core in CI, 0 Critical
- ⬜ Tastatur-Navigation gesamt App
- ⬜ Screen-Reader-Labels für Usta-Widget
- ⬜ Kontrast-Audit dark mode (Tailwind tokens)

### Observability
- ⬜ Pino → Axiom oder Loki (12 Monate Retention)
- ⬜ Audit-Events: Order, Admin-Login, KI-Interaktion, Datenexport, Löschung
- ⬜ Status-Page (OpenStatus) + Uptime (Better Stack)

### DR / Backup
- ⬜ Supabase PITR aktiv
- ⬜ Wöchentlicher Drizzle-Snapshot → S3 (versioned + immutable)
- ⬜ Restore-Drill 1× pro Quartal

### Supply Chain
- ⬜ SBOM (CycloneDX) generieren
- ⬜ `osv-scanner` wöchentlich in CI
- ⬜ Dependabot

### Compliance-Docs
- ⬜ Asset-Register (ISO 27001-Light)
- ⬜ Risk-Register
- ⬜ `SECURITY.md` (Responsible Disclosure)
- ⬜ Incident-Response-Runbook
- ⬜ Verzeichnis von Verarbeitungstätigkeiten (VVT) DSGVO Art. 30

---

## Heilmeier-Exam (CI-Gate vor Production-Launch)
| Metrik | Ziel | Stand |
|---|---|---|
| Lighthouse Performance | ≥ 95 | ⬜ ungemessen |
| Lighthouse Accessibility | ≥ 95 | ⬜ |
| Lighthouse SEO | ≥ 95 | ⬜ |
| axe-core Critical | 0 | ⬜ |
| OWASP ZAP Baseline High | 0 | ⬜ |
| KI-Order-Accuracy | ≥ 95% | ⬜ |
| Backup-Restore-Drill | 1×/Quartal grün | ⬜ |
| Stripe-Webhook E2E | grün | ⬜ |
| AI-Disclosure (Audio + Visual) | live | ⬜ |
| Cookie-Consent Default-Deny | live | ⬜ |
