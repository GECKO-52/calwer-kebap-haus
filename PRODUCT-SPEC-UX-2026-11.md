# Product Specification + UX Blueprint — Real Product Truth

**Stand:** 2026-11-14 · **Status:** Phase "Product Truth" (PA-0) — keine Implementierung, kein Redesign, keine neue Dependency, kein Stripe, keine Migration, kein Deployment, kein Push.
**Vorbedingung:** Architecture Freeze 2.0 = PA-0 FINAL PASS (siehe `ARCHITECTURE-FREEZE-2026-11.md`).
**Methode:** 5 parallele Code-Recherchen (Customer, Operations/Admin/Driver, Dead/Duplicate/Legacy, Design-System/Mobile/A11y, Performance), ausschließlich Lesezugriff. Jede Aussage ist an eine Datei/Zeile gebunden oder explizit als `MEASUREMENT REQUIRED`/`BASELINE REQUIRED` markiert. Keine Mockdaten als Produktevidenz.

---

## 1. Real Product Inventory

### Customer

| Element | Status | Evidenz |
|---|---|---|
| Landing/Home | **kein eigener Screen** — `/` routet direkt auf `Menu` | `App.tsx:34`. `pages/Home.tsx` existiert, ist aber ungeroutetes Boilerplate ("Example Page") |
| Menu | ✅ | `pages/Menu.tsx` |
| Categories | ✅ (Pills, kein Submenü) | `Menu.tsx:260ff` |
| Search | **MISSING** | kein Such-Treffer in `Menu.tsx`; einziger `search`-Treffer im Client ist `admin/MenuEditor.tsx` (Admin, nicht Customer) |
| Product Detail | **kein eigener Screen**, modal-basiert | `ProductCard.tsx:488-614` öffnet eines von 5 Config-Dialogen je Kategorie |
| Configurator | ✅ (5 separate Dialoge) | `MenuConfigDialog`, `PizzaConfigDialog`, `CalzoneConfigDialog`, `PideConfigDialog`, `SalatConfigDialog` |
| Cart | ✅, persistent über Reload | `contexts/CartContext.tsx`, `localStorage['calwer_cart']` |
| Checkout | ✅ | `pages/Checkout.tsx`, Route `/checkout` |
| Delivery/Pickup | ✅, aber **zwei unabhängige Toggles** | `Menu.tsx:33` (`orderMode`) und `Checkout.tsx:27` (`orderType`) — keine erkennbare Synchronisation |
| Order Confirmation | ✅ | `Checkout.tsx:253ff` |
| Tracking | ✅ | `pages/OrderTracking.tsx`, Route `/bestellung/:token`, 30s-Polling |
| Account | **kein echtes Konto** — Telefonnummer-Lookup, keine Session | `pages/MeinKonto.tsx` |
| Reorder | ✅, aber mit **veralteten Preisen** | `CartSidebar.tsx:35-39` liest `localStorage['calwer_last_order']`, übernimmt Preise vom Bestellzeitpunkt |
| Loyalty | ✅ | `MeinKonto.tsx` (XP/Tier/Stempel) |
| Usta Text | ✅, konsolidiert | `components/UnifiedAssistant.tsx`, in `Menu.tsx` eingebunden |
| Usta Voice | ✅, Teil derselben Komponente | `UnifiedAssistant.tsx`, ElevenLabs `useConversation`, Modus `chat`/`voice` |
| Legal/Cookie/Error | ✅ | `AGB.tsx`, `Datenschutz.tsx`, `Impressum.tsx`, `KiTransparenz.tsx`, `CookieBanner.tsx`, `NotFound.tsx` |

**Zusätzlicher Fund:** `components/VoiceAgent.tsx`, `components/OrderChatbot.tsx`, `components/AIChatBox.tsx` sind vollständig unreferenziert — vermutlich Vorgänger von `UnifiedAssistant.tsx` (siehe §4).

### Operations (Admin)

| Element | Status | Evidenz |
|---|---|---|
| Admin Overview | ✅, Wallet-Kachel explizit Platzhalter | `admin/Overview.tsx:133-140` ("Phase 2"-Hinweis im eigenen Code) |
| Orders | ✅ | `admin/Orders.tsx`, Live-Feed, Quick-Actions, Auto-Transition `confirmed→preparing` nach 2s |
| Menu Management | ✅ | `admin/MenuEditor.tsx`, `server/admin/{categories,products}.route.ts` |
| Kitchen/Print | ✅ | `pages/PrintOrder.tsx`, `server/print/*`, Outbox-Pattern |
| QR-Codes | ✅ | `admin/Qr.tsx`, `server/qr/*` |
| Driver-Verwaltung (Admin-Sicht) | ✅ | `admin/Fahrer.tsx`, Leaflet-Live-Karte, 8s-GPS-Polling |
| Analytics | ✅ | `admin/Analytics.tsx` |
| Voice | ✅ | `admin/Voice.tsx`, `server/voice/*` |
| Notifications (Admin-UI) | **TEILWEISE** — Backend vollständig, **kein Admin-UI** für Notify-Historie/-Status | `server/notify/*` vollständig; kein Status-Indikator in `Orders.tsx` |
| System/Operational Alerts (Admin-UI) | **TEILWEISE** — nur punktuelle Kamera-Online/Offline-Kachel, kein System-Health-Panel | `server/notify/alerts.ts`, `Fahrer.tsx`-Kachel |

**Sicherheitsrelevanter Nebenfund (außerhalb UX-Scope, hier nur dokumentiert):** `/api/camera/alert` (`server/_core/index.ts:715`) hat kein `requireRole(...)`, im Unterschied zu den Fahrer-Location-Routen.
**Weiterer Nebenfund:** `driverPositions` ist eine in-memory `Map` (`server/_core/index.ts:682`), kein DB-Store — GPS-Positionen gehen bei Server-Restart verloren (3-Min-Expiry).

### Driver

Alle beauftragten Elemente existieren und sind funktional verdrahtet — **kein MISSING**:

| Element | Evidenz |
|---|---|
| Login/Auth | `components/fahrer/DriverGate.tsx`, PIN gegen `DRIVER_API_TOKEN`, timing-safe Vergleich |
| Scan | `pages/FahrerScan.tsx`, `@zxing/browser`, Regex auf 32-Hex-Token |
| Delivery Detail | `pages/FahrerLieferung.tsx` |
| Navigation | dieselbe Datei, feste Apple-/Google-Maps-Links, hardcodierte Shop-Adresse |
| Status Update | `markDelivered()`, PATCH `/api/orders/:id/status` |
| Location | `navigator.geolocation.watchPosition`, nur aktiv bei `status==='delivering'` |
| Completion | Redirect nach 800ms |

### Business

**Bestätigt: nicht existent**, deckt sich mit dem Architecture-Freeze-Befund — was im Admin an "Business" grenzt (Menu Management, Deals), ist Katalogpflege, keine Einkaufs-/Lieferanten-/Rezeptur-/Food-Cost-Funktion. Keine geplanten Features hier als IST ausgegeben.

---

## 2. Journey Map

### Customer: ENTRY → DISCOVERY → PRODUCT → CONFIGURATION → CART → CHECKOUT → ORDER CREATION → CONFIRMATION → TRACKING

| Schritt | Component | API-Dependency | Loading | Error | Mobile | A11y | Friction |
|---|---|---|---|---|---|---|---|
| Entry/Discovery | `Menu.tsx` | **dual-path**: zuerst Supabase-Direct-Client-Call, dann Fallback `/api/categories\|products` | ✅ vorhanden | **kein Error-UI** — Fehlschlag beider Pfade liefert stillschweigend `[]` | `sm:`/`md:`/`lg:`-Grid, Safe-Area global gesetzt | **0 `aria-*`** in Menu/ProductCard/CartSidebar; Toggles ohne `aria-pressed` | kein Search; zwei unsynchronisierte Delivery/Pickup-Toggles |
| Product/Configuration | 5× `*ConfigDialog.tsx` | keine (Preis clientseitig aus geladenem Katalog) | n/a | n/a | Radix-Dialog | Fokus-Trap/ESC aus Radix, aber kein manuelles `aria-*` | — |
| Cart | `CartContext.tsx`/`CartSidebar.tsx` | keine | n/a | Empty-State vorhanden | — | 0 `aria-*` | Reorder nutzt alte, gecachte Preise |
| Checkout | `Checkout.tsx` | `createOrderMutation` (Ziel-Endpoint nicht in dieser Datei), `hash-phone`, `discount` | `isSubmitting`-Text | `toast.error` bei Validierung/Mindestbestellwert/geschlossenem Shop | **kein Tailwind** — Inline-Styles, eigenes Farbschema, Design-System-Bruch | **0 `aria-*`, 1 `htmlFor` in 37 KB**, `outline:none` ohne Fokus-Ersatz | clientseitige Mindestbestellwert-Prüfung — Server-Abgleich nicht aus dieser Datei verifizierbar |
| Order Creation → Confirmation | `Checkout.tsx:253ff` | Serverantwort liefert `orderNumber`/`trackingToken` | — | — | — | — | ETA-Text hartcodiert ("20 Minuten"/"30–45 Minuten"), nicht serverseitig |
| Tracking | `OrderTracking.tsx` | `GET /api/orders/public/:token`, 30s-Intervall-Polling | ✅ | ✅ | — | **keine `aria-live`-Region** für Statuswechsel | kein Realtime, nur Polling |

### Admin Order Handling (kompakt)

Neue Order (Live-Feed, kein `aria-live`) → Annehmen (Quick-Action, 32px Touch-Target, Auto-Transition nach 2s zeitbasiert ohne UI-Vorwarnung) → Statusänderung (Dropdown, `h-8 w-9`) → Druck/Benachrichtigung (Popup `/print/order/:id`, **keine UI-Sichtbarkeit, ob Notify tatsächlich zugestellt wurde**) → Abschluss (nur Status-Badge-Wechsel, kein expliziter "fertig"-Indikator).

### Driver Delivery (kompakt)

Scan (Kamera, `insecure`/`starting`/`scanning`/`denied`/`error`-States, hardcodierter ngrok-Fallback-Link) → Lieferdetail (eigener Loading/Error-Screen) → GPS (nur bei `delivering`, **Sendefehler werden stillschweigend verschluckt**) → Status-Update "Geliefert" (56px Button, Safe-Area beachtet) → Completion (800ms-Redirect ohne Abbruch).

---

## 3. Component/System Inventory (Design System Truth)

**Stack:** React + Tailwind v4 (`@theme inline` in `index.css`, kein `tailwind.config.*`) + vollständiges shadcn/ui-Set (51 Dateien, Radix-basiert).

| Bereich | Klassifikation | Beleg |
|---|---|---|
| Farb-Tokens (OKLCH, `@theme inline`) | SYSTEMATIC | `index.css:40-77` |
| Light/Dark-Unterscheidung | **LEGACY/INCONSISTENT** — `:root` und `.dark` fast identisch, de facto kein echtes Light-Theme | `index.css:40-65` vs. `67-90` |
| Radius/Spacing | SYSTEMATIC | `index.css:6-9` |
| Buttons (`ui/button.tsx`) | SYSTEMATIC als Komponente — **aber auf Checkout nicht genutzt** | `button.tsx:7-30` |
| Inputs (`ui/input.tsx`) | SYSTEMATIC als Komponente — **auf Checkout nicht genutzt** | — |
| Dialogs/Drawers/Sheets | SYSTEMATIC, saubere Verteilung nach Zweck | `dialog.tsx`, `drawer.tsx`, `sheet.tsx`, `alert-dialog.tsx` |
| Toast | SYSTEMATIC, ein System (`sonner`) | 15 Verwendungsstellen, keine zweite Lib in `package.json` |
| Motion/Keyframes | **INCONSISTENT/LEGACY** — `shimmer` zweimal definiert in derselben Datei, **kein `prefers-reduced-motion` im gesamten Projekt** | `index.css:378-456,632` |
| Glassmorphism-Layer (`.glossy-card`, `.glass-glow`, `.checkout-bg`, `.cart-glass`) | **ONE-OFF/LEGACY** — 78 hartcodierte Hex/RGBA-Werte, umgeht Token-System vollständig | `index.css:160-260` |
| Breakpoints | SYSTEMATIC (Tailwind-Standard) | `index.css:148-161` |
| Loading/Error-Primitives (`skeleton.tsx`, `spinner.tsx`, `empty.tsx`) | vorhanden, Nutzung projektweit nicht verifiziert | `MEASUREMENT REQUIRED` |

**Kernbefund:** Das Design-System selbst ist größtenteils SYSTEMATIC — der Bruch liegt konkret in **Checkout.tsx** (rohe Inline-Styles, eigene Farbkonstante `GOLD = '#C8A951'`) und im Login-Dialog in `Menu.tsx` (gleicher Farb-Bruch), nicht im System selbst.

---

## 4. Dead/Duplicate/Legacy Findings

- **Dead Pages:** `pages/Home.tsx` (ungeroutet, Boilerplate-Text), `admin/MenuImport.tsx` (nirgends verlinkt, auch nicht in `Shell.tsx`-Nav).
- **Unreferenzierte Komponenten:** `ManusDialog.tsx`, `VoiceAgent.tsx`, `OrderChatbot.tsx`, `AIChatBox.tsx` — letzte drei vermutlich Vorgänger von `UnifiedAssistant.tsx`.
- **5 strukturell duplizierte Produkt-Konfigurator-Dialoge** statt einem datengetriebenen Konfigurator: `CalzoneConfigDialog`, `PideConfigDialog`, `SalatConfigDialog`, `PizzaConfigDialog`, `MenuConfigDialog` — fast identische Dialog-Mechanik, pro Kategorie kopiert.
- **Duplizierte Pricing-Logik:** `CalzoneConfigDialog`, `PideConfigDialog`, `PizzaConfigDialog` je ~20 hardcodierte `price:`-Werte für Extras, unabhängig von der Produktdatenquelle — Drift-Risiko zum serverseitig autoritativen Preis aus `shared/order-validation.ts`.
- **Alte direkte Supabase-Client-Zugriffe (Dead-Pfad-Gewicht, nicht totgeschaltet):**
  - `hooks/useMenu.ts:16-20,43-68` — `useCategories`/`useProducts` versuchen zuerst Supabase-Direct-Query, fallen erst bei Fehler auf `/api/categories|products` zurück. Da Supabase pausiert ist, läuft dies faktisch immer in den Fallback — mit Performance-Kosten (siehe §7) und einer zweiten, nicht synchron gehaltenen Datenquelle.
  - `hooks/useSupabaseAuth.ts:21,70` — direkter `supabase.auth.getSession()`, unabhängig vom Order-Trust-Boundary-Thema.
  - **Kein Fund** für direkten Client-Zugriff auf `orders`/`orderItems` — P0-2-Trust-Boundary wird dort eingehalten.
- **Dritte Datenquelle für Menüdaten:** `server/menu-data.ts` — hardcodierter Produktkatalog als lokaler Fallback, neben Supabase und lokaler API.
- **Motion-Duplikat:** `shimmer`-Keyframe zweimal in `index.css` definiert (Zeile 452 und 632).
- **TODO/FIXME/HACK:** einziger echter Treffer `server/db.ts:92` ("TODO: add feature queries here as your schema grows").
- **Kein Fund:** obsolete Checkout-Pfade, mehrere Modal-Systeme, mehrere Toast-Systeme, Lorem-Ipsum-Platzhalter, getrennte Mobile/Desktop-Implementierungen.

---

## 5. Mobile Audit

- **Touch-Targets:** System-Buttons `h-8`(32px)/`h-9`(36px)/`h-10`(40px) — über WCAG-2.2-AA-Minimum (24px), unter dem verbreiteten 44px-Mobile-Richtwert. Admin-Quick-Actions (32px) und Dropdown-Trigger (`h-8 w-9`) am unteren Ende; Driver-"Geliefert"-Button (56px) am oberen Ende.
- **Checkout bricht aus dem System aus:** keine `ui/input`/`ui/button`, rohe Inline-Styles — dadurch **kein Tailwind-Breakpoint-System auf der wichtigsten Conversion-Seite** sichtbar.
- **Checkout-Formularlänge:** 12 `<input>`-Felder, Pflichtfelder nur visuell mit `*`, **kein `required`-Attribut im gesamten File** (0 Treffer).
- **Keyboard-Typen:** `tel`/`email`/`numeric` korrekt bei Telefon/E-Mail/PLZ gesetzt; Straße/Hausnr./Stadt/Lieferhinweise ohne `inputMode`-Hinweis.
- **Safe-Area:** global in `index.css:463-466` definiert; in `Checkout.tsx` selbst kein `env(safe-area-inset-*)` gefunden; Driver-Sticky-Bar nutzt es (`FahrerLieferung.tsx:244`).
- **Mobile Navigation Admin:** saubere Zwei-Pfad-Lösung (Desktop-`aside`, Mobile-`Sheet`-Drawer mit `aria-label`).
- **Orientation/Scroll:** keine expliziten Media-Queries gefunden — `MEASUREMENT REQUIRED` (kein Negativbefund, nur ohne Gerätetest nicht abschließend verifizierbar).

---

## 6. Accessibility Audit

**Keine "compliant"-Behauptung — nur Befunde, Zielstandard WCAG 2.2 AA.**

- **Fokus-Indikator auf Checkout potenziell unsichtbar:** `inputStyle` setzt `outline: 'none'` auf allen 12 Feldern ohne erkennbaren `:focus`-Ersatz → konkretes Risiko für **2.4.7 Focus Visible** auf der zentralen Conversion-Seite.
- **Label-Assoziation lückenhaft:** Labels in `Checkout.tsx` ohne `htmlFor` (Ausnahme: `htmlFor="cash"`), obwohl Inputs `id`s tragen.
- **Pflichtfeld-Markierung nicht barrierefrei:** nur visuelles `*`, kein `required`/`aria-required`, keine `aria-invalid`/`aria-describedby`-Kopplung bei Fehlern.
- **Custom-Toggle-Buttons ohne Zustands-Semantik:** Liefer-/Abholung- und Sofort-/Geplant-Umschalter sind `<button>` mit nur visueller Aktiv-Markierung, kein `aria-pressed`/`role="radiogroup"`.
- **Keine `aria-live`-Region für Tracking-Statuswechsel** trotz 30s-Polling.
- **0 `aria-*`-Attribute** in `Menu.tsx`, `ProductCard.tsx`, `CartSidebar.tsx` (grep-verifiziert); Category-/Diät-/OrderMode-Toggles rein visuell kodiert.
- **Dialog/Sheet-Fokus-Management:** Radix-Primitives bringen Fokus-Trap/Return-Fokus nativ mit, kein Override gefunden — hier **positiv**.
- **Reduced Motion — KORREKTUR (Slice 1):** Der ursprüngliche Audit prüfte nur `index.css` auf die CSS-Media-Query und fand dort nichts — es existiert aber ein vollständiges, projektweit verdrahtetes JS-System (`contexts/MotionPreferenceContext.tsx`: liest `prefers-reduced-motion`, persistiert einen manuellen Override, reagiert auf Live-Änderungen), konsumiert von `MagneticButton`, `HorizontalShowcase`, `PageTransition`, `AtmosphereLayer`, `SplitReveal`, `ScrubSequence`, plus einem manuellen An/Aus-Toggle in `Menu.tsx`. **Präziser Restbefund:** die reinen CSS-`@keyframes` in `index.css` (`fadeIn*`, `shimmer`) sind davon NICHT erfasst, da CSS keine Bindung an einen React-Context haben kann — nur JS-getriebene Bewegungen (framer-motion, Canvas) sind geschützt, reine CSS-Animationen laufen weiterhin unbedingt.
- **Heading-Hierarchie:** nur eine `<h1>` in `OrderTracking.tsx:116` verifiziert — `MEASUREMENT REQUIRED` für vollständige Hierarchie projektweit.

---

## 7. Performance Risk Audit

**Keine erfundenen Lighthouse-Werte — Messungen durchgängig als `MEASUREMENT REQUIRED` markiert.**

- **Schwergewichtige Dependencies:** `three` ^0.181.2, `@react-three/fiber` ^9.4.2, `@react-three/drei` ^10.7.7, `gsap` ^3.13.0, `framer-motion` ^12.23.22, `recharts` ^2.15.2.
- **Kein Code-Splitting:** 0 Treffer für `React.lazy`/`lazy()`/dynamisches `import()` im gesamten `client/src`; alle Routen eager importiert (`App.tsx:1-27`) — jeder Customer-Besucher lädt auch den kompletten Admin-/Fahrer-/3D-Code mit.
- **3D/WebGL ungated auf der primären Customer-Seite:** `Menu.tsx:9` importiert `Hero3D` (three.js-basiert) statisch, nicht lazy — WebGL-Init-Kosten entstehen unconditional auf jeder ersten Seite, mobile eingeschlossen.
- **Assets:** 119 Dateien >200 KB, **205 MB gesamt** in `client/public` (Quellverzeichnis). Einzelausreißer: `ingredients.mp4` 18 MB, `hero-walkin.mp4` 8 MB, `hero-door.mp4` 3,2 MB, `calwer-logo-bg.png` 5,9 MB, mehrere Produktfotos je 1,8–2,2 MB. 225 `.webp`/`.avif`-Dateien liegen parallel daneben — ob sie tatsächlich referenziert werden statt der schweren Originale, nicht pro Komponente verifiziert.
- **Font-Loading:** Google-Fonts-CDN (nicht self-hosted), `display=swap` gesetzt (positiv), kein `preload` für kritische Schrift.
- **Doppelter API-Call:** `hash-phone/:phone` wird in `Checkout.tsx` zweimal unabhängig aufgerufen (Zeile 60 und 219), ohne den ersten Hash wiederzuverwenden.
- **Supabase-Direct-Query-Fallback-Kosten:** `useCategories`/`useProducts` versuchen bei jedem Aufruf zuerst Supabase (aktuell pausiert/unreachable), zahlen also Latenz/Timeout, bevor der lokale Fallback greift — auf zwei unabhängigen Hooks gleichzeitig (siehe auch §4).
- **`MEASUREMENT REQUIRED`:** tatsächliche Bundle-Größe nach Build, LCP/INP/CLS (Mobile+Desktop), tatsächliche Supabase-Timeout-Dauer, tatsächlich ausgelieferte Bildformate pro Seite.

---

## 8. KEEP / IMPROVE / REBUILD / REMOVE / MISSING Matrix

| Flow | Klassifikation | Begründung (Evidenz-verankert) |
|---|---|---|
| Home | **REMOVE** (als Konzept) / de facto bereits MISSING | `Home.tsx` ist totes Boilerplate, nicht geroutet; `/` wird von `Menu` bedient — keine separate Landing nötig, solange Menu diese Rolle erfüllt |
| Menu | **IMPROVE** | funktioniert, aber kein Search, zwei unsynchronisierte Delivery/Pickup-Toggles, kein Error-UI bei Datenladefehler |
| Search | **MISSING** | kein Treffer im Customer-Code |
| Product Card/Detail | **IMPROVE** | funktional (modal-basiert), aber 0 `aria-*`, kein eigener Deep-Link-fähiger Detail-Screen |
| Configurator | **REBUILD** (strukturell) | 5 parallele, fast identische Dialoge mit dupliziertem Pricing statt einem datengetriebenen Konfigurator — Wartungs- und Drift-Risiko, kein funktionaler Mangel heute |
| Cart | **IMPROVE** | persistent und funktional, aber Reorder nutzt veraltete Preise, 0 `aria-*` |
| Checkout | **REBUILD** | einzige Seite, die komplett außerhalb des Design-Systems läuft (Inline-Styles, kein `htmlFor`, `outline:none` ohne Ersatz, kein `required`) — das ist die Conversion-kritischste Seite im ganzen Produkt |
| Payment UX | **MISSING** | kein Payment-Provider im Code (bestätigt bereits im Architecture Freeze) |
| Tracking | **IMPROVE** | funktioniert (Polling, Loading/Error-States vorhanden), fehlt `aria-live` |
| Reorder | **IMPROVE** | vorhanden, aber Preisdrift-Risiko (alte gecachte Preise statt Server-Neuberechnung) |
| Account | **IMPROVE/REBUILD** (abhängig von Freeze-Entscheidung Customer Identity) | aktuell kein echtes Konto, nur Telefon-Lookup — deckt sich mit dem bereits gefreezten Architektur-Residual |
| Loyalty | **KEEP** (funktional) | XP/Tier/Stempel vorhanden und laut G1-Bericht serverseitig gehärtet |
| Usta (Text/Voice) | **KEEP**, Altlasten **REMOVE** | `UnifiedAssistant.tsx` funktional konsolidiert; 3 unreferenzierte Vorgänger-Komponenten sind Totgewicht |
| Admin Overview/Orders | **KEEP**, Wallet-Kachel **REMOVE/MISSING klären** | funktional stark ausgebaut; Wallet ist selbst als Platzhalter markiert |
| Kitchen/Print | **KEEP** | Outbox-Pattern bereits P0-6-gehärtet |
| Driver | **KEEP** | vollständig funktional verdrahtet, keine MISSING-Elemente |

**PA-0-Hinweis:** Diese Matrix klassifiziert nur — sie ist keine Build-Freigabe. Abschnitt 13 wendet den PA-0-Self-Check an, bevor daraus Scope wird.

---

## 9. User Jobs (keine erfundenen Personas)

**Customer:**
- "Ich habe Hunger und möchte schnell das richtige Essen bestellen."
- "Ich möchte genau verstehen, was ich bekomme und was es kostet."
- "Ich möchte möglichst wenig tippen."
- "Ich möchte wissen, ob meine Bestellung angekommen ist."
- "Ich möchte meine letzte Bestellung schnell erneut bestellen."
- "Ich möchte Usta benutzen können, wenn das schneller ist."

**Owner:**
- "Was passiert gerade?"
- "Welche Bestellung braucht Aufmerksamkeit?"
- "Wo verliere ich Geld?"
- "Was muss ich heute erledigen?"

**Kitchen:** "Was muss ich jetzt zubereiten?"

**Driver:** "Was muss ich wohin bringen?"

---

## 10. Success Criteria (messbar, keine Marketing-Adjektive)

| Kriterium | Status |
|---|---|
| Weniger Schritte bis Cart | `BASELINE REQUIRED` — aktuelle Schrittzahl nicht gemessen |
| Weniger unnötige Eingaben im Checkout | **messbar heute:** 12 Felder, 0 mit `required`, `*`-Markierung nicht barrierefrei → konkreter Verbesserungsansatz vorhanden |
| Klare Preisänderung bei Extras | `BASELINE REQUIRED` — Config-Dialoge zeigen Preise, aber Drift-Risiko zur Server-Neuberechnung nicht gemessen |
| Keine Überraschung im Checkout | `BASELINE REQUIRED` — clientseitige Mindestbestellwert-Prüfung vorhanden, Server-Abgleich nicht in diesem Scope verifiziert |
| Sichtbarer Cart | bereits erfüllt (`CartSidebar`, persistent) |
| Eindeutiger Delivery/Pickup-Modus | **nicht erfüllt** — zwei unsynchronisierte Toggles (Menu vs. Checkout), konkret belegt |
| Recoverable errors | **nicht einheitlich erfüllt** — Menu-Datenladefehler liefert stillschweigend `[]`, Checkout hat `toast.error`, Tracking hat expliziten Error-State |
| Accessible keyboard flow | **nicht erfüllt auf Checkout** — `outline:none` ohne Ersatz, fehlende `htmlFor` |
| Fast repeat ordering | **funktional vorhanden**, aber Preisdrift-Risiko bei Reorder |
| Server-authoritative price | **bereits als Invariante gefreezt** (P0-2/Architecture Freeze), UI-seitige Anzeige in Config-Dialogen dupliziert Preise clientseitig (Anzeige, nicht Abrechnung) |
| Clear order confirmation | vorhanden, aber ETA hartcodiert statt serverseitig |
| Reliable tracking | vorhanden (Polling + Error-Handling), kein Realtime, keine `aria-live` |

Keine willkürlichen Zielzahlen (z. B. Conversion-%, LCP-ms) erfunden, wo keine Baseline existiert — durchgängig als `BASELINE REQUIRED` markiert.

---

## 11. Unknowns / Measurement Required (konsolidiert)

- Tatsächliche Bundle-Größe (kB gzip) nach Build.
- LCP/INP/CLS (Mobile + Desktop, real gemessen, nicht geschätzt).
- Tatsächlich ausgelieferte Bildformate pro Seite (webp/avif vs. schwere Legacy-Dateien).
- Tatsächliche Supabase-Timeout-Dauer pro fehlschlagendem Direct-Query.
- Nutzung von `skeleton.tsx`/`spinner.tsx`/`empty.tsx` projektweit (nur Existenz verifiziert, nicht Abdeckung).
- Vollständige Heading-Hierarchie projektweit (nur `OrderTracking.tsx` stichprobenhaft geprüft).
- Safe-Area-Handling global vs. pro Screen (nur punktuell verifiziert).
- Orientation-/Scroll-Verhalten auf echten Geräten (kein Gerätetest durchgeführt).
- Server-seitiger Abgleich von Mindestbestellwert/Delivery-Fee gegen `shared/order-validation.ts` (nicht in diesem Scope verifiziert).
- Schrittzahl bis Cart, Checkout-Abbruchrate, Conversion — keine Baseline vorhanden.

---

## 12. Evidence References (Kernbelege)

- `App.tsx:34` — Home ungeroutet.
- `pages/Checkout.tsx:300-303,359-496` — Design-System-Bruch, `outline:none`, fehlende `htmlFor`/`required`.
- `hooks/useMenu.ts:16-23,43-68` — Supabase-Direct-Query-Fallback.
- `hooks/useSupabaseAuth.ts:21,70` — direkter Supabase-Auth-Zugriff.
- `components/{Calzone,Pide,Salat,Pizza,Menu}ConfigDialog.tsx` — 5 duplizierte Konfiguratoren.
- `client/src/index.css:40-90,160-260,378-456,632` — Light/Dark-Nahezu-Identität, Glassmorphism-One-offs, Motion-Duplikat, fehlendes `prefers-reduced-motion`.
- `client/src/App.tsx:1-27` — kein Code-Splitting.
- `pages/Menu.tsx:9` — ungated `Hero3D`-Import.
- `server/_core/index.ts:682,715` — in-memory GPS-Store, ungeschützte Camera-Alert-Route.
- `CartSidebar.tsx:35-39`, `Checkout.tsx:211-214` — Reorder-Preisdrift.

---

## 13. Recommended Scope — mit PA-0 Self-Check

Für jeden Kandidaten: (1) reales Problem? (2) existiert bereits ausreichende Lösung? (3) Duplizierung? (4) marktnotwendig? (5) einfachere Lösung ausreichend? (6) wie später verifiziert? Nur bei belastbarer Antwort aufgenommen.

**Aufgenommen:**

1. **Checkout auf das bestehende Design-System umstellen** (statt Inline-Styles). Reales Problem: Fokus-Unsichtbarkeit + fehlende Label-Assoziation auf der Conversion-kritischsten Seite. Keine ausreichende Lösung existiert bereits (Rest der App hat sie, Checkout nicht). Keine Duplizierung — Konsolidierung. Marktnotwendig: ja, Conversion+A11y-kritisch. Einfachste Lösung: bestehende `ui/input`/`ui/button` wiederverwenden, keine neue Komponente nötig. Verifikation später: Tastatur-Durchlauf + Screenreader-Test.
2. **Delivery/Pickup-Modus auf eine einzige Quelle konsolidieren** (Menu-Toggle und Checkout-Toggle synchronisieren). Reales Problem: belegt (zwei unabhängige States). Keine bestehende Lösung. Keine Duplizierung, Gegenteil davon. Marktnotwendig: ja (Verwirrungsrisiko). Einfachste Lösung: ein gemeinsamer Context/Store. Verifikation: Übergangstest Menu→Checkout.
3. **Reorder auf Server-Preisneuberechnung umstellen** statt gecachte Preise. Reales Problem: Preisdrift. Keine bestehende Lösung (Cache ist die aktuelle "Lösung" und ist das Problem). Keine Duplizierung. Marktnotwendig: ja (Vertrauen/Korrektheit). Einfachste Lösung: bestehenden Order-Validation-Pfad wiederverwenden statt neuen Mechanismus. Verifikation: Preis nach Katalogänderung erneut prüfen.
4. **5 Konfigurator-Dialoge auf einen datengetriebenen Konfigurator konsolidieren.** Reales Problem: belegte Duplizierung + Pricing-Drift-Risiko. Keine ausreichende bestehende Lösung. Ist selbst die Antwort auf eine Duplizierung (Frage 3 bewusst bejaht als Grund zur Konsolidierung, nicht zum Bauen). Marktnotwendig: mittelbar (Wartbarkeit, nicht direkt Kundennutzen) — als **Foundation-Refactor-Kandidat**, nicht als UX-Priorität eingestuft. Einfachste Lösung: ein Dialog + Varianten-Konfiguration aus Produktdaten. Verifikation: alle 5 bisherigen Kategorien weiterhin korrekt bestellbar.
5. **Code-Splitting + `Hero3D`/3D-Libs lazy laden.** Reales Problem: belegt (0 Lazy-Imports, 3D ungated auf Haupt-Customer-Seite). Keine bestehende Lösung. Keine Duplizierung. Marktnotwendig: ja (Mobile-Performance). Einfachste Lösung: `React.lazy` + `Suspense` um bestehende Komponenten, keine neue Architektur. Verifikation: Bundle-Analyse vor/nach.
6. **Asset-Pipeline bereinigen** (205 MB Legacy-Assets neben vorhandenen webp/avif klären, welche tatsächlich ausgeliefert werden). Reales Problem: belegte Dateigröße. Prüfen ob bereits webp/avif ausgeliefert wird, bevor neu gebaut wird (Frage 2 explizit offen — daher zunächst Messung, kein Rebuild-Auftrag).
7. **`aria-live` für Tracking-Statuswechsel + `aria-pressed`/`role` für Custom-Toggles + `prefers-reduced-motion`.** Reales Problem: belegt in §6. Keine bestehende Lösung. Keine Duplizierung. Marktnotwendig: Accessibility-Zielstandard WCAG 2.2 AA, explizit vom Auftraggeber gesetzt. Einfachste Lösung: Attribute ergänzen, keine neue Komponente. Verifikation: Screenreader-Durchlauf.

**Bewusst NICHT aufgenommen (Self-Check negativ):**

- **Search-Feature als UX-Priorität jetzt bauen** — reales Problem nicht durch Daten belegt (keine Nutzerbeschwerde/Baseline, nur Code-Abwesenheit); Frage 4 ("marktnotwendig?") ohne belastbare Antwort bei einem kleinen, überschaubaren Menü. Für den Blueprint vormerken, nicht als Build-Anforderung in diesem Schritt aufnehmen.
- **Admin-Notification-Status-UI** — reales Problem vorhanden (Admin sieht Zustellerfolg nicht), aber Frage 5 ("einfachere Lösung ausreichend?") nicht abschließend beantwortbar ohne zu wissen, ob WhatsApp-Zustellbestätigung selbst schon ausreicht — als offene Frage an den Product/UX Blueprint weitergegeben, nicht vorab entschieden.
- **Home als eigene Landing-Page wiederbeleben** — kein reales Problem belegt (Menu erfüllt die Rolle bereits funktional); Frage 1 negativ. Empfehlung: `Home.tsx` im Foundation Refactor als totes Boilerplate entfernen, keine neue Landing bauen, solange kein Bedarf belegt ist.

**Scope-Empfehlung für den nächsten Schritt (Product & UX Blueprint):** Die oben aufgenommenen 7 Punkte sind evidenzbasierte Korrektur-Kandidaten, kein vollständiger Blueprint-Ersatz. Der folgende Product & UX Blueprint sollte auf dieser Inventur aufbauen (insbesondere: Checkout-Redesign, Konfigurator-Konsolidierung, Delivery/Pickup-Vereinheitlichung, Account/Identity gemäß bereits gefreezter Architektur-Entscheidung) und zusätzlich die offen gelassenen Fragen (Search-Bedarf, Admin-Notification-UI, Asset-Pipeline) explizit adressieren, statt sie zu übergehen.

---

**STOP.** Keine Implementierung. Kein Redesign. Kein neuer Folgeplan in diesem Dokument. PA-0 prüft diese Produkt-Wahrheit und entscheidet danach über den Build-Scope.
