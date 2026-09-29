# ADR 001 — Hosting-Architektur

**Status:** Akzeptiert  
**Datum:** 2026-09-04  
**Autor:** Hakki Özkelle / Hasan Usta  

---

## Kontext

Das Calwer Kebap Haus Bestellsystem besteht aus:
- **Frontend:** React 19 + Vite SPA
- **Backend:** Express + tRPC (Node.js)
- **Datenbank:** Supabase (Postgres + Realtime + Auth)
- **Voice:** ElevenLabs Conversational AI

Das System muss am Freitagabend 40 Bestellungen in 120 Minuten zuverlässig verarbeiten.

---

## Optionen

| Option | Frontend | Express | Realtime | Aufwand | Kosten/Mon. |
|---|---|---|---|---|---|
| **A · Vercel + Railway** | Vercel | Railway/Fly.io | Supabase | mittel | ~10–20 € |
| B · Alles Vercel | Vercel | Serverless umgebaut | nur Supabase | hoch | ~0–20 € |
| C · VPS (Hetzner + Caddy) | VPS | VPS | alles lokal | niedrig, Wartung | ~5–10 € |

---

## Entscheidung: **Option A — Vercel + Railway**

### Begründung

**Vercel** für das Frontend:
- Zero-Config für Vite/React
- CDN global, sehr niedrige TTFB
- Automatic HTTPS, Preview-Deployments per Branch

**Railway** für den Express-Server:
- Läuft als dauerhafter Prozess (kein Cold Start wie Vercel Serverless)
- Wichtig: WebSocket / Realtime-Proxy, Druckertrigger, tRPC-Subscriptions
- Deployment per `railway up` oder GitHub-Integration
- Skaliert auf 0 wenn kein Traffic (kosteneffizient)

**Supabase** bleibt wie gehabt:
- Realtime für Bestellstatus
- RLS für Datensicherheit
- Kein eigener Postgres-Betrieb nötig

### Warum nicht B (Alles Vercel)?
Der Express-Server nutzt WebSocket-Verbindungen für Realtime-Proxy und persistente Verbindungen zum Drucker. Vercel Serverless bricht nach 10s ab und unterstützt kein WebSocket — Umbau wäre hoch und fehleranfällig.

### Warum nicht C (VPS)?
Kein Hakki-Budget für Ops (Updates, Backups, Monitoring). Hetzner VPS + Caddy wäre billiger, aber Solo-Entwickler-Risiko bei Ausfall ist zu hoch für ein Produktionssystem.

---

## Konsequenzen

- `.env` braucht zusätzlich: `RAILWAY_URL` (für CORS-Whitelist im Server)
- Vercel-Config: `vercel.json` mit `rewrites` für `/api` → Railway-Backend
- Staging-Domain: `staging.calwer-kebap.de` → Vercel Preview + Railway Dev-Service
- Monitoring: Railway bietet Logs + Metriken out of the box

---

## Nächste Schritte (Phase 3)

- [ ] 3.2 Railway-Account anlegen, Express-Service deployen (Dev-Branch)
- [ ] 3.3 Vercel-Projekt verknüpfen, `vercel.json` Rewrites konfigurieren
- [ ] 3.4 Staging-Domain `staging.*` mit HTTPS
- [ ] 3.5 Testbestellung über Mobilfunk (Tor 3)
