# Asset-Spec: "Vom Spieß zum Teller" Bildsequenz

## Zweck

150 Frames (Desktop) / 75 Frames (Mobile) einer Scroll-Scrub-Sequenz auf der Startseite.
Der Besucher scrollt durch die Sequenz — ein einzelnes Objekt auf Schwarz, Apple-Produktseiten-Stil.

## Motiv

Döner-Spieß dreht sich 360 Grad. Gegen Ende der Rotation fällt Fleisch vom Spieß auf einen Teller darunter.

## Technische Anforderungen

| Parameter | Wert |
|-----------|------|
| Auflösung | mindestens 1920 x 1080 px (16:9) |
| Dauer | 4-6 Sekunden |
| Framerate | 30 fps |
| Format | ProRes 422 oder H.264 High Profile (hohe Bitrate, min. 50 Mbit/s) |
| Farbraum | Rec. 709 / sRGB |

## Licht & Komposition

- **Hintergrund:** Reines Schwarz (#000000), keine Texturen, kein Gradient
- **Lichtquelle:** Eine Hauptlichtquelle, oben links, warmweiß (3200-3800K)
- **Fülllicht:** Dezent von rechts, nur um Schattenseite leicht aufzuhellen
- **Objekt:** Zentriert im Bild, mit **mindestens 15% Rand** zu allen Kanten
- **Kein Boden/Oberfläche** sichtbar (Teller schwebt / fällt ins Bild)

## Bewegung

1. **0-80% der Dauer:** Spieß dreht sich gleichmäßig 360 Grad um die vertikale Achse
2. **80-100%:** Fleischstücke lösen sich vom Spieß, fallen auf Teller der ins Bild kommt
3. **Keine Kamerabewegung** — Objekt dreht, Kamera steht still
4. **Keine Bewegungsunschärfe** — jedes Frame muss scharf sein (wird als Standbild angezeigt)

## Nachbearbeitung

Das Quellvideo wird mit `scripts/make-sequence.sh` in WebP-Frames extrahiert:
- Desktop: 150 Frames, 1920px breit, WebP Qualität 80, unter 6 MB gesamt
- Mobile: 75 Frames, 1080px breit, WebP Qualität 80, unter 2.5 MB gesamt

Falls das Gesamtgewicht das Budget überschreitet: Qualität auf 70 senken, NICHT Frames reduzieren (Framezahl bestimmt Flüssigkeit, Qualität sieht man bei Bewegung kaum).

## Alternativen

Falls kein echter Videodreh möglich:
- **3D-Render** (Blender / Cinema 4D): Döner-Spieß-Modell + PBR-Texturen, rendern als EXR-Sequenz, in WebP konvertieren
- **KI-Video** (Runway / Kling): Prompt mit Referenzbild des eigenen Spießes, Schwarz-Hintergrund erzwingen
- **Fotos:** 30-50 Fotos des echten Spießes in gleichmäßigen Winkelschritten, manuell auf Schwarz freigestellt

## Lieferung

Quellvideo an: `scripts/make-sequence.sh <pfad-zum-video>`

Das Script erzeugt automatisch Desktop- und Mobile-Frames in `client/public/sequences/spiess/`.
