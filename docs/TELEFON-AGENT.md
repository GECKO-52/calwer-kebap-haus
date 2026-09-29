# Telefon-Agent „Usta“ – Einrichtung

Der bestehende ElevenLabs-Agent bekommt eine Telefonnummer. Am Telefon gibt es keinen Browser-Warenkorb,
deshalb nutzt der Agent **Server-Tools** (Webhooks) dieses Servers. Preise, Mindestbestellwert, Öffnungszeiten
und Liefergebiet prüft ausschließlich der Server – dieselbe Pipeline wie die Website, derselbe Küchenbon.

## 1. Server
`.env`: `VOICE_TOOL_TOKEN=` (zufällig, `openssl rand -hex 32`). Server muss öffentlich per HTTPS erreichbar sein.

| Tool (Webhook, POST) | Pfad | Zweck |
|---|---|---|
| `laden_info` | `/api/voice/tools/info` | Geöffnet? Mindestwert, Liefergebühr, Lieferzeit, max. km |
| `menue_suchen` | `/api/voice/tools/menu` `{ query }` | Produkte mit ID, Preis, Größen, Optionen |
| `lieferadresse_pruefen` | `/api/voice/tools/check-delivery` `{ street, houseNumber, postalCode, city }` | ≤ 14 km Fahrstrecke? |
| `bestellung_aufgeben` | `/api/voice/tools/order` | Bestellung anlegen (Bar bei Übergabe) |

In ElevenLabs je Tool: Header `X-Voice-Token` = Secret. Bei `bestellung_aufgeben` `conversationId` = `{{system__conversation_id}}`
und `customerPhone` = `{{system__caller_id}}` (sonst Rückrufnummer erfragen). Die Antwort enthält `orderNumber`/`total`
oder `error` (deutscher Klartext, den der Agent vorlesen kann).

## 2. Nummer
- **Empfohlen:** Bestehende Ladennummer behalten und bei *besetzt/keine Antwort* auf die KI-Nummer umleiten
  (Freitag-Spitze läuft über die KI, sonst nimmt ein Mensch ab).
- KI-Nummer über Twilio (native Integration, auch Weiterleitung an Menschen) oder einen SIP-Trunk-Anbieter
  mit TLS + SRTP. Deutsche Nummern verlangen einen Adress-/Firmennachweis beim Anbieter.
- Tool `transfer_to_number` aktivieren: „Mitarbeiter“ → Ladennummer (Reklamationen, Sonderwünsche, Allergien).

## 3. Pflicht-Texte im Agenten (Recht)
- **KI-Hinweis gleich zu Beginn** (EU AI Act, Art. 50): „Hallo, hier ist Usta, der digitale KI-Assistent vom Calwer Kebap Haus …“
- **Aufzeichnung/Transkript:** nur mit Hinweis; in ElevenLabs Aufbewahrung kurz halten bzw. abschalten,
  EU-Datenresidenz nutzen, AV-Vertrag mit ElevenLabs und dem Telefonanbieter; Datenschutzerklärung ergänzen.
- **Bestellung vor Absenden vollständig vorlesen** (Artikel, Adresse, Gesamtpreis vom Server) und bestätigen lassen.
- Allergene/Unverträglichkeiten: nie raten → an Mitarbeiter weiterleiten.

## 4. Test
`ORDER_SIDE_EFFECTS=off` → Telefon-Testbestellungen landen als `TEST-ORD-…`, kein Bon.
