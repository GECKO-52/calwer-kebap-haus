# Build Plan P0 → P1 — Calwer Kebap (SOTA-2027-Audit)

**Stand:** 10.11.2026 · **Basis:** [`HEILMEIER-2026-11.md`](./HEILMEIER-2026-11.md) + Live-Code-Audit (heute, nicht nur Doku) gegen die SOTA-2027-Architektur-Vorgabe (6 Gates G0–G5, Server-authoritative, Payment-State-Machine, Security Baseline OWASP ASVS 5.0/Top10:2025).

**Kernaussage vorweg:** Die vier Security-Funde aus dem Codex-Review vom 30.09. sind **nicht behoben** — ich habe sie heute live im Code nachvollzogen. Zwei davon sind schwerer als dokumentiert. Dazu kommt: die Dependency-Lage hat sich in 6 Wochen verschlechtert (1 kritisch/24 hoch → **2 kritisch/27 hoch**). Bevor irgendein G2/G3/G4-Punkt (Stripe, Cinematic, i18n, PWA) angefasst wird, müssen die 6 P0-Punkte unten geschlossen sein. Das ist **G0+G1** der SOTA-2027-Spec, konkretisiert auf dieses Repo.

---

## G0 — Truth (Repo-Zustand herstellen)

| # | Aufgabe | Datei(en) | Exit-Gate |
|---|---|---|---|
| G0.1 | Uncommitted Stand sichern (`AI_TEAM.md`, `MeinKonto.tsx`, `update-images.ts`) | Repo-Root | `git status --short` zeigt "clean" oder bewusst ignorierte Dateien |
| G0.2 | `feat/qr-hub` (74 Commits) gegen `main` reviewen & Merge-Strategie festlegen | — | PR/Merge-Plan dokumentiert, kein stiller Force-Push |
| G0.3 | Lose SQL-Dateien im Root (`supabase-setup*.sql`, `fix-*.sql`, `update-pizza-sizes.sql` etc. — **13 Dateien**) in `supabase/migrations/` überführen oder archivieren | Repo-Root → `supabase/migrations/` | Eine einzige, versionierte Quelle der Wahrheit für Schema+RLS; Root enthält keine losen `.sql` mehr |

**Warum G0.3 kritisch ist:** Die aktuell aktive `orders`-RLS-Policy steht in `supabase-setup.sql` (Root, nicht in `supabase/migrations/`). Niemand kann heute sagen, welche dieser 13 Dateien tatsächlich auf dem (laut Projektnotiz aktuell nicht existierenden/blockierten) Supabase-Projekt ausgeführt wurden. **Die reale RLS-Policy-Lage ist unbekannt, bis es eine einzige migrations-Quelle gibt.**

---

## G1 — Secure Core (die eigentlichen P0-Blocker)

### P0-1 — Order-Tracking leakt PII ohne jede Prüfung
**Fund, heute live verifiziert:** `server/_core/index.ts:436-458`
```ts
app.get("/api/orders/track/:ref", (req, res) => {
  if (/^\d+$/.test(ref)) { /* nur numerische ID ist geschützt (Staff-Token) */ }
  // ORD-X Pfad: KEINE Prüfung — jeder, der eine Order-Nummer kennt/rät,
  // bekommt Name, Telefon, Adresse, Zahlstatus, alle Items zurück.
  const order = /^\d+$/.test(ref) ? getOrderById(...) : getOrderByNumber(ref);
  ...
  res.json({ ...order, items });  // volle PII, ungefiltert
});
```
Order-Nummern sind sequentiell (`ORD-<id>`) → durchzählbar. Das ist **Broken Access Control**, OWASP-Top10:2025-Platz-1-Klasse.

**Fix:**
1. `getOrderByNumber` darf nur ein eingeschränktes DTO zurückgeben (Status, grobe ETA, letzte 4 Ziffern Telefon) — **nicht** Name/volle Adresse/Zahlstatus.
2. Vollzugriff auf eine Order nur mit einem zusätzlichen, nicht erratbaren Tracking-Secret (z. B. zufälliger `trackingToken` pro Order, in der Bestätigungs-Mail/SMS mitgeschickt), oder mit Login-Session des Kunden.
3. Test: `server/_core/index.test.ts` (neu) — `GET /api/orders/track/ORD-123` ohne Token darf **nie** `customerPhone`/`customerAddress`/`paymentStatus` im Response-Body enthalten.

**Exit-Gate:** Automatisierter Negativtest grün + manueller Check: zwei aufeinanderfolgende Order-Nummern abrufen, keine PII ohne Token.

---

### P0-2 — `orders`/`orderItems` sind per RLS öffentlich beschreibbar (schwerer als dokumentiert)
**Fund, heute live verifiziert:** `supabase-setup.sql:81-82`
```sql
CREATE POLICY "Bestellungen können erstellt werden" ON orders FOR INSERT WITH CHECK (true);
CREATE POLICY "Bestellpositionen können erstellt werden" ON "orderItems" FOR INSERT WITH CHECK (true);
```
Der `VITE_SUPABASE_ANON_KEY` steckt in jedem Browser (`client/src/lib/supabase.ts:4`). Mit `WITH CHECK (true)` kann **jeder** direkt per REST-Call gegen Supabase eine `orders`-Zeile mit beliebigem Preis/beliebigen Items einfügen — komplett vorbei an `POST /api/orders`, an Preisvalidierung, Mindestbestellwert, Liefergebiet. AI_TEAM.md nannte das vage ("teilweise Direktschreiben"); real ist es eine **offene Schreib-Policy für die gesamte Tabelle**, nicht ein Teilpfad im Frontend-Code.

**Fix:**
1. `FOR INSERT WITH CHECK (true)` auf `orders`/`orderItems` **entfernen**. Schreibzugriff nur noch über den Service-Role-Key im Backend (`POST /api/orders`, bereits vorhanden und validiert laut AI_TEAM.md).
2. `FahrerLieferung.tsx:84-89` und `PrintOrder.tsx` schreiben/lesen aktuell direkt per Anon-Key gegen `orders`. Das muss auf serverseitige, auth-geschützte Endpunkte umgestellt werden (`PATCH /api/orders/:id/status` existiert bereits, `requireStaffFromEnv()`-geschützt — nutzen statt direktem Supabase-Write).
3. Neue Migration in `supabase/migrations/`, die alte offene Policies dropt und durch `service_role`-only Insert/Update ersetzt; `SELECT` nur für den eigenen, über Token verifizierten Datensatz.

**Exit-Gate:** Mit reinem Anon-Key (kein Service-Role) ist `INSERT`/`UPDATE` auf `orders` nicht mehr möglich — als RLS-Negativtest in CI (`supabase test` oder einfacher REST-Call-Test gegen Staging).

---

### P0-3 — Gamification-RLS ist komplett öffentlich lesbar, trotz gegenteiligem Policy-Namen
**Fund, heute live verifiziert:** `supabase/migrations/20260416_gamification.sql:24-25`
```sql
CREATE POLICY "anon_read_own" ON "userGamification"
  FOR SELECT USING (true);   -- Name sagt "own", Bedingung erlaubt ALLES
```
Jeder kann die XP/Tier/Achievements/`phoneHash` **jedes** Nutzers lesen, nicht nur den eigenen.

**Fix:**
```sql
DROP POLICY "anon_read_own" ON "userGamification";
CREATE POLICY "read_own_only" ON "userGamification"
  FOR SELECT USING (auth.jwt() ->> 'phoneHash' = "phoneHash");
-- Da aktuell kein echtes Auth/JWT pro Kunde existiert: ersatzweise
-- Lesezugriff ausschließlich über den Server-Endpunkt
-- GET /api/gamification/status/:phoneHash (nutzt bereits Service-Role),
-- direkter Client-Zugriff auf die Tabelle komplett sperren.
```
**Exit-Gate:** `SELECT * FROM "userGamification"` mit Anon-Key liefert 0 Zeilen fremder Nutzer.

---

### P0-4 — `POST /api/gamification/grant-xp` hat keine Authentifizierung
**Fund, heute live verifiziert:** `server/_core/index.ts:538` — einzige Absicherung ist ein Rate-Limit pro `phoneHash`+`reason` (`checkRateLimit`), keine Prüfung, dass der Aufrufer wirklich diese Order/Aktion ausgelöst hat.

**Fix:**
1. XP-Vergabe nur noch serverseitig **innerhalb** von `placeOrder()`/Order-Status-Transitions auslösen, nicht als frei aufrufbarer Public-Endpoint.
2. Falls der Endpoint fürs Frontend (z. B. Easter Eggs) bleiben muss: HMAC-signiertes, kurzlebiges Token pro Session statt nacktem `phoneHash`+`reason`.
3. Server-seitiger Audit-Log-Eintrag bei jeder XP-Vergabe (`event: "xp_granted"`, bereits Logger vorhanden — nur erweitern).

**Exit-Gate:** Ohne gültigen Order-Kontext/Session-Token liefert der Endpoint `401`.

---

### P0-5 — Dependency-Schwachstellen (verschlechtert seit 30.09.)
**Live-Messung heute:** `pnpm audit --prod` → **2 kritisch, 27 hoch, 63 moderate, 13 niedrig** (30.09. war: 1 kritisch, 24 hoch). `fast-xml-parser@5.2.5` (via AWS SDK) war schon am 30.09. die kritische Lücke und ist es vermutlich weiterhin.

**Fix:**
1. `pnpm audit --prod --json` auswerten, kritische+hohe Pakete einzeln patchen/updaten (nicht blind `pnpm up --latest`, laut MASTERPLAN-Prinzip "kontrolliert, mit Regressionstests").
2. Wo kein Patch existiert: Abhängigkeit isolieren/ersetzen (z. B. AWS SDK Subpath, der `fast-xml-parser` zieht, falls nicht wirklich benötigt wird — prüfen ob AWS SDK überhaupt noch gebraucht wird oder Altlast ist).
3. `pnpm audit --prod` als Pflicht-Check in CI/CD, Fail bei neuem `critical`.

**Exit-Gate:** `pnpm audit --prod` → 0 kritisch, 0 hoch (moderate/low dürfen mit Begründung bleiben).

---

### P0-6 — Checkout-Preis-Autorität vollständig auf den Server konzentrieren
Direkt verbunden mit P0-2: Solange `orders` per RLS offen beschreibbar ist, ist jede serverseitige Preisprüfung in `placeOrder()` (`server/_core/index.ts`) wirkungslos, weil sie umgehbar ist. **P0-2 schließen macht P0-6 automatisch wahr** — kein zusätzlicher Code nötig, nur Verifikation: nach P0-2 testen, dass `POST /api/orders` der einzige Weg ist, eine Order anzulegen.

---

## Reihenfolge & Aufwand (realistisch, nicht die 04.09.-Schätzung)

| Schritt | Aufwand | Abhängigkeit |
|---|---|---|
| G0.1–G0.3 (Stand sichern, SQL konsolidieren) | 2–3 h | keine |
| P0-2 (RLS orders/orderItems) + P0-6 (Verifikation) | 2–4 h | G0.3 |
| P0-1 (Tracking-PII) | 2–3 h | keine |
| P0-3 (Gamification-RLS) | 1 h | G0.3 |
| P0-4 (grant-xp Auth) | 2–3 h | keine |
| P0-5 (Dependencies) | 2–4 h (abhängig davon, ob AWS-SDK ersetzt werden muss) | keine |
| **Summe P0** | **≈ 1,5–2 Arbeitstage** | — |

Erst danach: G2 (Stripe + Order-State-Machine gemäß der vorgeschlagenen Kette `CART→VALIDATING→ORDER_CREATED→PAYMENT_PENDING→PAID→...`), G3 (Staging/Observability), G4 (CWV/A11y/Cinematic), G5 (Freitagabend-Simulation).

---

## Was aus der SOTA-2027-Vorgabe hier bewusst NICHT P0 ist

- **Payment-State-Machine / Stripe:** sinnvoll, aber erst wenn die Order-Pipeline selbst nicht mehr per RLS umgehbar ist — sonst wird eine Zahlungsabsicherung auf eine durchlässige Basis gebaut.
- **Performance-Budget (LCP/INP/CLS), WCAG 2.2 AA, i18n, PWA:** bereits in `ROADMAP.md`/`STATUS-UND-PLAN-2026-06.md` als G4/P2 eingeordnet — bleibt dort, keine Überschneidung mit P0.
- **Usta als "Structured Cart Proposal"-Bedienebene:** architektonisch richtig (LLM interpretiert, Server entscheidet — entspricht dem bestehenden `/api/ai/validate-order`-Gate, das schon existiert, `server/_core/index.ts:485`), aber Erweiterung ist G4, kein P0.

---

**Entscheidung für Gecko:** Reihenfolge P0-2 → P0-1 → P0-3 → P0-4 → P0-5, parallel G0. Soll ich direkt mit P0-2 (RLS-Fix orders/orderItems) anfangen, oder willst du die Liste erst gegenlesen?
