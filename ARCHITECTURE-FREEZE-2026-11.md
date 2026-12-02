# Architecture Freeze 2.0 — Calwer-Kebap.ai

**Stand:** 2026-11-14 · **Status:** Vollständig — alle Freeze-Entscheidungen getroffen, bereit für Gate-Review · **Branch:** `feat/qr-hub`
**Vorbedingung erfüllt:** G0 Truth ✅, G1 Secure Core lokal ✅ (G1 Live-RLS ⏸️ extern blockiert bis Montag/Supabase-Zahlung, siehe G1-Finalisierungsbericht)
**Regel für dieses Dokument:** Kein neuer Feature-Code. Reine Architektur-/Grenzziehung als Landkarte für G2–G6.
**Verbindliche Sequenz (PA-0-korrigiert):** Architecture Freeze 2.0 → **Product & UX Blueprint** → Foundation Refactor → Commerce/Customer Implementation → Production Engineering → Cinematic Finalization → TEVV/Launch Proof.
**Unterscheidung:** PRODUCT/UX ARCHITECTURE = JETZT (direkt nach diesem Freeze). FINAL CINEMATIC POLISH = SPÄTER (eigene, spätere Phase). Der Product & UX Blueprint selbst ist nicht Teil dieses Dokuments, umfasst aber die komplette Ziel-App: Customer, Menu, Configurator, Cart, Checkout, Payment UX, Tracking, Reorder, Account, Loyalty, Customer Usta, Admin, Kitchen, Driver, Business OS, Procurement, Receipt Intelligence, Inventory, Food Cost, Finance.

Für jede Domäne gilt dieselbe Struktur: **IST** (was im Code wirklich existiert, mit Pfaden belegt) → **SOLL** (Ziel-Schnitt für die nächsten Phasen) → **Grenzen/Invarianten** (was nie verletzt werden darf) → **Offene Freeze-Entscheidung** (worüber wir uns heute einig werden müssen, bevor G2 beginnt).

---

## 0. Cross-Domain-Invariante: zwei orthogonale State Machines statt einer

Das ist die wichtigste Freeze-Entscheidung, weil sie quer durch Customer, Operations und Business wirkt.

**IST:** `shared/orderStatus.ts` kennt genau einen Status-Enum für die Bestellung:
`pending → confirmed → preparing → delivering → delivered` (+ `cancelled`). Zahlung ist nur ein Feld `paymentMethod: 'cash' | 'paypal'` auf der Order (`server/orders-local.ts`), kein eigener Lebenszyklus. Es gibt noch keine Payment-Provider-Integration (kein `stripe`/`@stripe/*` in `package.json`).

**SOLL (G2):** Zwei getrennte, orthogonale State Machines statt einer vermischten:

- **`PaymentStatus`** (von Stripe/Zahlungs-Provider bestimmt): `NONE → PENDING → PAID → FAILED → REFUNDED`
- **`OrderStatus`** (vom Server/Küche bestimmt, heutiges Enum als Basis erweitert): `CREATED → ACCEPTED → PREPARING → READY → OUT_FOR_DELIVERY → DELIVERED` + `CANCELLED`

**Invariante (aus dem Masterplan wörtlich übernommen, das ist der Freeze-Satz):**
> Stripe entscheidet Zahlungsstatus. Server entscheidet Bestellstatus. Browser entscheidet gar nichts Finanzkritisches.

Praktisch heißt das: eine Bestellung kann `OrderStatus=CREATED` und `PaymentStatus=PENDING` gleichzeitig sein (Checkout noch nicht abgeschlossen), und `OrderStatus=PREPARING` bei Barzahlung ist zulässig mit `PaymentStatus=NONE` bis zur Übergabe. Die Küche arbeitet nie mit dem Payment-Status, nur mit dem Order-Status.

**Freeze-Entscheidung (final):** Additiv. Neues Feld `paymentStatus` kommt **neben** das bestehende `status`-Enum, nicht als Ersatz. `OrderStatus` bleibt unverändert benannt und strukturell stabil für `server/order-notify.ts`, `client/src/pages/admin/Orders.tsx`, `OrderTracking.tsx` und die Druck-Pipeline — keiner dieser bereits P0-6-gehärteten Konsumenten muss angefasst werden, bevor Payment existiert. `paymentStatus` startet mit Default `NONE` für alle Bar-/Bestandsbestellungen (rückwirkungsfrei). Erst wenn Payment in G2 real gebaut wird, wird geprüft, ob Teile von `OrderStatus` (z. B. ein eigener `PAYMENT_PENDING`-Zwischenzustand) überflüssig werden — das ist dann eine Aufräum-Entscheidung, keine Breaking-Change-Entscheidung heute.

---

## 1. Customer Domain

**Fluss (Ziel):** Menü → Konfigurator → Cart → Checkout → Payment → Tracking → Reorder → Loyalty

**IST:**
- Menü: `client/src/pages/Menu.tsx`, Datenhaltung `server/menu-data.ts`, Admin-seitig gepflegt über `server/menu/*` (Import/Extractor/Providers — es gibt bereits einen LLM-gestützten Menü-Import, s. Domäne 5).
- Cart/Konfigurator: kein eigenständiger State — vermutlich Teil von `Menu.tsx`/`Checkout.tsx` (clientseitiger Zustand, nicht persistent über Reload geprüft).
- Checkout: `client/src/pages/Checkout.tsx` → `POST /api/orders` (server-validiert, P0-2 Trust-Boundary-fest: Preis wird serverseitig aus `shared/order-validation.ts` neu berechnet, nie vom Client übernommen).
- Payment: **nicht implementiert.** `paymentMethod` ist aktuell nur ein Label (`cash`/`paypal`), kein echter Payment-Flow, keine Webhooks, kein Provider-SDK im Projekt.
- Tracking: `client/src/pages/OrderTracking.tsx`, serverseitig über `trackingToken` (P0-2: öffentlich erreichbar, aber PII-arm, siehe G1-Migration).
- Reorder: **nicht vorhanden.**
- Loyalty: `client/src/pages/MeinKonto.tsx` + `server/loyalty.ts`/`server/loyalty-ledger.ts` (P0-4: append-only Ledger, serverseitige Gutschrift nur beim `delivered`-Übergang, kein client-aufrufbarer Grant-Endpunkt mehr).

**SOLL (G2–G4):**
- Cart als eigener, client-seitig persistenter (localStorage) aber serverseitig bei jedem Checkout neu validierter State — Preis kommt *immer* frisch vom Server, nie aus dem Cart-State übernommen (das ist schon Prinzip aus P0-2, wird hier nur auf den Cart ausgeweitet).
- Payment als eigene State Machine (siehe §0), Checkout-Entscheidung Payment-Intent vs. Checkout-Session folgt `stripe-best-practices`-Skill zum Zeitpunkt der Implementierung.
- Reorder: liest eine abgeschlossene Order read-only, baut daraus einen neuen Cart-Entwurf — Preise werden dabei immer neu aus dem aktuellen Menü/Preisstand gezogen, nie die alten `priceAtOrder`-Werte übernommen.
- Loyalty-Persistenz wird von JSON-Ledger auf ein produktionsfähiges DB-Modell migriert (siehe Residual-Risiko in G1-Bericht), **vor** Schritt 13 im Masterplan, nicht danach.

**Grenzen/Invarianten:**
- Kein Preis, keine Rabatte, kein XP-Betrag wird je vom Client vorgegeben — ausschließlich Server-Neuberechnung (bereits P0-2/P0-4 Invariante, bleibt für Cart/Reorder/Payment identisch gültig).
- `phoneHash` ist **keine** Authentifizierung (siehe §5, Customer-Identity-Residual).

**Freeze-Entscheidung (final, PA-0-korrigiert):** Customer Identity und Payment werden **entkoppelt**, nicht gekoppelt. ~~Verworfen: „Jede Order benötigt vor Payment zwingend eine phone-verifizierte OTP-Session."~~ — das hätte unnötige Authentifizierungsfriktion in die Conversion Journey gebracht.

Stattdessen gilt: Payment-Reconciliation basiert serverseitig auf einer eindeutigen, idempotenten Beziehung zwischen **Checkout/Order ↔ Payment-Provider-Objekt ↔ Payment-Events** — nicht auf einer vorgeschalteten Identitätsprüfung. Customer Identity ist eine **orthogonale** Domäne zu Payment, keine Voraussetzung dafür.

- **Guest Checkout muss architektonisch möglich bleiben.**
- OTP/Phone-Verification wird nur dort eingesetzt, wo Account-, Loyalty-, Abuse- oder Security-Anforderungen dafür konkrete Evidenz liefern (z. B. Rate-Limiting bei wiederholten Fehlversuchen) — nicht pauschal vor jedem Checkout.
- `phoneHash` bleibt ausdrücklich **keine** Authentifizierung, unabhängig davon, ob/wann OTP an anderer Stelle eingeführt wird.

**Ziel:** keine unnötige Authentifizierungsfriktion in der Conversion Journey.

---

## 2. Operations Domain

**Fluss (Ziel):** Order → Küche → Druck → Fahrer → Lieferung → Notifications

**IST — das ist die am weitesten ausgebaute Domäne:**
- Order-Erfassung: `server/orders-local.ts` (P0-1/P0-2 gehärtet).
- Küchen-/Admin-Sicht: `client/src/pages/admin/Orders.tsx`, `Overview.tsx`.
- Druck: `server/print/{queue,dispatcher,ticket,routes}.ts` — Transactional-Outbox-Pattern, bereits mit Factory-Pattern (`createPrintQueue(dir=...)`) testisoliert.
- Fahrer: `client/src/pages/Fahrer{Home,Lieferung,Scan}.tsx`, `server/qr/*` (Scan-Token-Flow, PII-frei, P0-2-konform).
- Notifications: `server/notify/{queue,dispatcher,send,alerts,routes}.ts` — P0-6: Outbox-Pattern, Idempotenz-Keys, Backoff+Jitter, Content-Injection-Sanitizing (`oneLine()` in `server/order-notify.ts`), Timeout via `AbortSignal.timeout`.

**SOLL (G2 Schritt 5–6):**
- Order → DB → Outbox → Küche/Notification → Acknowledgement als geschlossene Kette mit Beweis für „keine Bestellung geht unbemerkt verloren" (JSON-Outbox später auf echte DB-Transaktion heben, *nur dort wo nötig* — nicht pauschal alles auf eine neue DB-Schicht heben).
- Realtime (WebSocket/SSE) **nur** an den Kanten, wo Polling nachweislich zu träge ist (Admin-Order-Eingang, Fahrer-Statuswechsel) — kein pauschales „alles Realtime".

**Grenzen/Invarianten:**
- Druck- und Notification-Pfad bleiben getrennte Outbox-Konsumenten desselben Order-Events — ein Ausfall des einen darf den anderen nicht blockieren (heute schon so umgesetzt, als Invariante hier nur eingefroren).
- Content aus Kundeneingaben darf nie strukturell in Druck-/Notification-Text einfließen (P0-6-Fix bleibt die Referenzimplementierung für jeden neuen Text-Rendering-Pfad, der dazukommt, z. B. Reorder-Zusammenfassungen).

**Offene Freeze-Entscheidung:** Keine — diese Domäne ist für den aktuellen Funktionsumfang bereits sauber geschnitten. Nächster Schnitt entsteht erst mit Realtime (Schritt 6) und sollte dann erneut kurz gefreezt werden.

---

## 3. Business Domain

**Fluss (Ziel):** Einkauf → Beleg → Lieferant → Preis → Zutat → Rezept → Food Cost → Marge

**IST:** **Nicht existent.** Was heute unter „Business" im Admin läuft, ist Katalogpflege, nicht Einkauf/Kosten: `server/admin/{categories,products,qr,staff}.route.ts`, `client/src/pages/admin/{MenuEditor,MenuImport,Deals,Qr,Analytics}.tsx`. Es gibt keine Lieferanten-Entität, keine Beleg-Erfassung, keine Rezeptur, keine Food-Cost-Berechnung.

**SOLL (G5, Schritte 15–18):**
- **Entitäten (neu):** `Supplier`, `PurchaseReceipt` (Beleg + OCR-Ergebnis + Confidence), `PurchaseLineItem` (Produkt, Menge, Preis, Lieferant, Datum), `Ingredient`, `Recipe` (Zutat↔Menge je Menüartikel), `PriceHistory`.
- **Pipeline:** Foto → sicher speichern (Hash, Append-only-Ablage wie beim Loyalty-Ledger-Pattern) → OCR/Document-AI → strukturierte Positionen mit Confidence → menschliche Prüfung vor Übernahme in `PurchaseLineItem`.
- **Food-Cost-Engine:** `Recipe × aktueller Einkaufspreis (aus PriceHistory) = aktueller Wareneinsatz`; `Verkaufspreis − Wareneinsatz = Deckungsbeitrag` je Menüartikel.
- **Einkaufsintelligenz:** Preisabweichung ist nie nur Produktpreis, sondern `Preis + Menge + Fahrt + Lieferung + Zeit + Qualität + Schwund` — das muss als eigene Berechnungsschicht über `PriceHistory` liegen, nicht in der UI verdrahtet werden.

**Grenzen/Invarianten:**
- Originalbeleg (Foto) bleibt unveränderlich und nachvollziehbar abgelegt — dieselbe Append-only-Denkweise wie beim Loyalty-Ledger (P0-4), nicht ein mutierbarer Datensatz.
- OCR-Ergebnis ist immer ein *Vorschlag* mit Confidence, nie automatisch verbindlich — Mensch bestätigt vor Übernahme in Food-Cost-Berechnung.

**Freeze-Entscheidung (PA-0-korrigiert): PROVISIONAL CANDIDATE, nicht final.** Claude Vision wird **nicht** als endgültiger OCR-/Document-Extraction-Stack eingefroren. Begründung: Die Wahl muss evidenzbasiert erfolgen, nicht spekulativ.

**Vorgehen vor Business-OS-Produktion:** Aufbau eines Golden Dataset aus realistischen Belegen. Gemessen werden mindestens:
`supplier extraction`, `date extraction`, `line-item extraction`, `quantity`, `unit`, `unit price`, `total`, `VAT`, `discounts`, `confidence/calibration`, `normalization success`, `human correction rate`.

- Erreicht Claude Vision die dort noch zu definierenden Qualitätsgrenzen → **KEEP** (kein Vendor-Wechsel).
- Erreicht es sie nicht → spezialisierte Document-AI/OCR-Lösungen evaluieren.

**Keine zusätzliche OCR-Dependency wird jetzt installiert.** Das bereits vorhandene `@anthropic-ai/sdk` reicht aus, um den Golden-Dataset-Test selbst durchzuführen, ohne vorab eine zweite Abhängigkeit einzuführen.

---

## 4. Finance Domain

**Fluss (Ziel):** Belegarchiv → Klassifikation → Buchhaltungsdaten → Steuer-Copilot → Steuerberater-Export

**IST:** **Nicht existent**, baut direkt auf Domäne 3 (Beleg-Pipeline) auf — ist also nicht separat baubar, bevor Business-Domain mindestens den Beleg-Ingest hat.

**SOLL (G5, Schritt 19):**
- Wiederverwendung des Beleg-Ingests aus Domäne 3 (ein Beleg, zwei Konsumenten: Food-Cost *und* Finance-Klassifikation — nicht zwei getrennte Upload-Pfade bauen).
- Klassifikation (Wareneinkauf, Betriebskosten, Personal, Sonstiges) als zusätzliche Metadaten-Schicht auf `PurchaseReceipt`, nicht als eigenes Dokument-Duplikat.
- Export-Paket für Steuerberater ist ein **Snapshot-Report**, kein Live-Zugriff auf Produktionsdaten — reduziert Blast-Radius bei einem kompromittierten Steuerberater-Zugang auf den Export-Zeitpunkt.

**Grenzen/Invarianten:**
- **KI bereitet vor, Mensch/Steuerberater kontrolliert** — das ist wörtlich die Grenze aus dem Masterplan und gilt als harte Regel: kein automatischer Buchungsabschluss, keine automatische Steuererklärung.
- Originalbelege bleiben unverändert — wie in Domäne 3, keine Sonderregel für Finance.

**Freeze-Entscheidung (PA-0-korrigiert):** Keine eigene nötig — Domäne 3's **PROVISIONAL-CANDIDATE-Status** (Claude Vision, Golden-Dataset-Evaluation vor Übernahme) gilt direkt mit, da ein Beleg nur einmal eingelesen wird. Offen bleibt zusätzlich bewusst die rechtliche Vorgabe aus dem Compliance-Gate-Schritt (GoBD/AO-Aufbewahrungsfristen) — das ist keine Architektur-, sondern eine Rechtsfrage und wird dort behandelt, nicht hier vorweggenommen.

---

## 5. AI Domain — Customer Usta / Business Usta / Finance Copilot mit getrennten Rechten

**IST:**
- `server/_core/llm.ts`, `server/_core/ai-guardrails.ts` — zentrale LLM-Anbindung (Claude) + Guardrails, bereits domänenübergreifend genutzt.
- `server/voice/{agents.route,tools,index}.ts` + `client/src/pages/admin/Voice.tsx` — Voice-Agent-Infrastruktur, aktuell primär Customer-seitig (Telefon-Agent-Tools, laut Git-Historie `Merge claude/backend-launch: Telefon-Agent-Tools`).
- `server/menu/{extractor,providers}.ts` — LLM-gestützter Menü-Import, das ist bereits ein "Business"-nahes AI-Werkzeug, aber ohne eigenes Rechtemodell von den anderen AI-Nutzungen abgegrenzt.

**Kritischer Freeze-Punkt:** Es gibt heute **ein** zentrales `llm.ts`/`ai-guardrails.ts`, aber **kein** Rechte-/Scope-Modell, das zwischen "Customer-seitig aufrufbar" und "nur Admin-seitig aufrufbar" unterscheidet. Das muss vor Schritt 12 (Usta AI 2.0) eingezogen werden, sonst wiederholt sich das P0-4-Muster (ein offener `grant-xp`-Endpunkt, der eigentlich nie client-erreichbar sein durfte).

**SOLL — drei getrennte Rechte-Scopes, nicht drei getrennte Codebases:**

| Agent | Aufrufkontext | Darf lesen | Darf NIE | Rate-Limit/Guardrail |
|---|---|---|---|---|
| **Customer Usta** | Anonym, über `phoneHash`-Kontext (keine echte Auth) | Menü, aktueller Cart-Entwurf, eigene Order-Historie (sofern Identity es erlaubt) | Preise erfinden, fremde Bestellungen lesen, Rabatte gewähren | IP-basiertes Rate-Limit (Muster aus P0-4 `checkLookupRateLimit` wiederverwenden) |
| **Business Usta** | Admin-authentifiziert | Einkaufsdaten, Food-Cost, Marge, Analytics | Kunden-PII, Zahlungsdaten | Admin-Session-Scope, kein anonymer Zugriff überhaupt |
| **Finance Copilot** | Admin-authentifiziert + explizites Human-in-the-loop-Sign-off vor Export | Belegarchiv, Klassifikation, Buchhaltungsdaten | Automatisch buchen/exportieren ohne Bestätigung | Export-Aktion erfordert expliziten zweiten Bestätigungsschritt (kein One-Click-Autosubmit an Steuerberater) |

**Pipeline-Invariante (Schritt 12, wörtlich eingefroren):**
> Sprache/Text → AI Interpretation → strukturierter Warenkorb → Servervalidierung → echter Preis → Kunde bestätigt.

Die KI-Ausgabe ist an jeder Stelle ein *Vorschlag*, der durch den bestehenden Server-Preis-/Validierungspfad (`shared/order-validation.ts`) laufen muss — genau das bereits etablierte P0-2-Prinzip, nur jetzt auch auf AI-generierte Carts angewendet statt nur auf client-eingereichte.

**Freeze-Entscheidung (final):** Strukturell getrennte Module — `server/customer-ai/`, `server/business-ai/`, `server/finance-ai/` —, jedes mit eigener Guardrail-Instanz und eigenem Satz erlaubter Datenquellen, statt eines gemeinsamen `server/_core/llm.ts` mit einem „Rolle"-Parameter. Begründung: Die G1-Erfahrung (RLS-Policy-Namenskollision bei `userGamification` — ein gemeinsam benannter Mechanismus mit implizit unterschiedlicher Reichweite wurde stillschweigend falsch wiederverwendet) zeigt genau dieses Fehlerbild. `server/_core/llm.ts` bleibt als reiner Low-Level-Transport (Claude-API-Aufruf, Retry/Timeout) bestehen; die drei Scope-Module bauen jeweils eigenständig darauf auf und dürfen sich keine Guardrail-Instanz teilen.

---

## Freeze-Übersichtstabelle

| Domäne | Reifegrad heute | Nächstes Gate | Kern-Invariante |
|---|---|---|---|
| Customer | Teilweise (Menü/Checkout/Tracking/Loyalty gebaut, Cart/Payment/Reorder fehlen) | G2 | Preis/Rabatt/XP nie client-vorgegeben |
| Operations | Weit fortgeschritten (Order/Druck/Fahrer/Notifications gehärtet, P0-6) | G2 Schritt 5–6 | Kein Order-Event geht unbemerkt verloren |
| Business | Nicht existent | G5 | Originalbeleg unveränderlich, OCR nur Vorschlag |
| Finance | Nicht existent, abhängig von Business | G5 | KI bereitet vor, Mensch/Steuerberater entscheidet |
| AI | Zentrale LLM-Anbindung existiert, Rechte-Scopes fehlen | G2 (Scope-Trennung) vor Schritt 12 | KI erfindet nie Preise, jede Scope hat eigene Guardrails |

---

## Nicht in diesem Freeze enthalten (bewusst ausgeklammert)

- G1 Live-RLS-Abschluss (externer Blocker, Supabase pausiert bis Montag-Zahlung) — separater Bericht.
- **Hosting/Infrastruktur-Zielplattform:** `calwer-kebap.ai` ist bei Strato registriert (DNS aktiv, Nameserver `docks02.rzone.de`/`shades17.rzone.de`, IP `217.160.0.161`), liefert aber aktuell nur Stratos Standard-Parkseite — keine App ist dort deployed. Laut explizitem Masterpfad-Beschluss wird diese Domain erst in der Production-Engineering-Phase mit der finalen Infrastruktur verbunden; welche Plattform die Node/Vite-App tatsächlich ausführt (Strato selbst vs. externe Node-fähige Plattform mit DNS-Zeigung auf Strato), ist dort zu entscheiden, nicht hier.
- **Konkrete** UI/UX-Gestaltung (Design System, Komponenten, Visuals) und jede Cinematic-Entscheidung — kommt im Product & UX Blueprint (direkt nach diesem Freeze) bzw. im späteren Cinematic-Layer-Schritt. Die UI/UX-**Architektur** (Informationsarchitektur, Journey-Struktur, Scope der Oberflächen) ist explizit **nicht** generell "nach G2/G3" verschoben — sie ist Gegenstand des unmittelbar folgenden Product & UX Blueprint, nicht erst der Produktionsphase.
- Konkrete Stripe-API-Wahl (Payment Intents vs. Checkout Sessions) — wird beim Start der Commerce-Engine-Phase mit dem `stripe-best-practices`-Skill entschieden, nicht hier vorweggenommen.
- Konkrete DB-Schema-DDL für die neuen Business-/Finance-Entitäten — dieses Dokument benennt Entitäten und Grenzen, keine Migrationen.

---

## Freeze-Status: FINAL PASS CANDIDATE (nach PA-0-Korrekturen)

- State-Machine-Migration additiv — **FINAL**.
- Customer Identity ↔ Payment entkoppelt, Guest Checkout architektonisch möglich — **FINAL**.
- Receipt-OCR-Stack (Claude Vision) — **PROVISIONAL CANDIDATE**, Golden-Dataset-Evaluation vor Business-OS-Produktion ausstehend.
- Strukturell getrennte AI-Scope-Module (`customer-ai/`, `business-ai/`, `finance-ai/`) — **FINAL**.
- Finance folgt Business-Entscheidung; GoBD/AO-Aufbewahrungsfristen — **BLOCKED auf Compliance-Gate-Schritt** (Rechtsfrage, nicht Architektur).
- Hosting/Strato-Zielplattform — **BLOCKED auf Production-Engineering-Schritt**, bewusst nicht Teil dieses Freezes.
- G1 Live-RLS — **BLOCKED extern** (Supabase-Reaktivierung Montag).

**Nächster Schritt:** PA-0 Final Gate. Bei FINAL PASS: Übergang in den Product & UX Blueprint (komplette Ziel-App: Customer, Menu, Configurator, Cart, Checkout, Payment UX, Tracking, Reorder, Account, Loyalty, Customer Usta, Admin, Kitchen, Driver, Business OS, Procurement, Receipt Intelligence, Inventory, Food Cost, Finance) — danach Foundation Refactor, dann Commerce/Customer Implementation. Montag wird der G1-Live-Security-Block dazwischengeschoben, sobald Supabase bezahlt/reaktiviert ist.
