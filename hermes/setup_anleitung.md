# Hermes Agent — Setup auf Google Pixel 9 XL Pro

## Schritt 1: Developer Mode aktivieren

1. Einstellungen → Über das Telefon → Build-Nummer
2. **7x** auf "Build-Nummer" tippen
3. Meldung erscheint: "Du bist jetzt Entwickler"
4. Einstellungen → Entwickleroptionen → USB-Debugging aktivieren

---

## Schritt 2: F-Droid installieren

> **WICHTIG: Niemals Termux aus dem Google Play Store installieren — diese Version ist veraltet und kaputt!**

1. Browser öffnen → `f-droid.org` aufrufen
2. APK herunterladen und installieren
3. Falls "Unbekannte Quellen" Warnung: Einstellungen → Sicherheit → "Installation aus unbekannten Quellen" für den Browser erlauben

---

## Schritt 3: Termux installieren

1. F-Droid öffnen
2. Nach "Termux" suchen
3. Installieren (aktuelle Version, nicht Play Store!)
4. Termux öffnen

---

## Schritt 4: Termux einrichten

Alle Befehle nacheinander in Termux eingeben:

```bash
# System aktualisieren
pkg update && pkg upgrade -y

# Python und Git installieren
pkg install python git -y

# Storage-Zugriff erlauben (für Dateiübertragung via USB)
termux-setup-storage

# Python-Pakete installieren
pip install anthropic schedule requests

# Hermes-Ordner erstellen
mkdir ~/hermes && cd ~/hermes
```

---

## Schritt 5: Script übertragen

**Option A: USB-Kabel (empfohlen)**
1. Pixel per USB mit Mac verbinden
2. Auf dem Pixel: "Dateiübertragung" wählen
3. Auf dem Mac: Finder → Pixel → `Phone/Android/data/com.termux/files/home/hermes/`
4. `hermes.py` und `tasks.txt` (leer) reinkopieren

**Option B: wget (falls Server verfügbar)**
```bash
cd ~/hermes
wget http://DEIN_SERVER/hermes.py
```

---

## Schritt 6: Umgebungsvariablen setzen

```bash
# In Termux eingeben (ersetzt echte Werte!)
echo 'export ANTHROPIC_API_KEY="sk-ant-..."' >> ~/.bashrc
echo 'export TELEGRAM_BOT_TOKEN="123456:ABC..."' >> ~/.bashrc
echo 'export TELEGRAM_CHAT_ID="8735663210"' >> ~/.bashrc
source ~/.bashrc
```

---

## Schritt 7: Tasks-Datei erstellen

```bash
# Leere tasks.txt erstellen
touch ~/hermes/tasks.txt
mkdir ~/hermes/output

# Test-Task eintragen
echo "Schreibe eine kurze Zusammenfassung über KI-Automatisierung in 3 Sätzen." >> ~/hermes/tasks.txt
```

---

## Schritt 8: Agent starten

```bash
cd ~/hermes

# Test-Run (sieht man die Ausgabe)
python hermes.py

# Hintergrundprozess (läuft weiter wenn Termux minimiert)
nohup python hermes.py > hermes.log 2>&1 &

# PID merken für späteres Stoppen
echo "Hermes PID: $!"
```

---

## Schritt 9: Cron für automatischen Start (optional)

```bash
# Cronie installieren
pkg install cronie -y

# Cron-Daemon starten
crond

# Crontab editieren (Hermes beim Booten starten)
crontab -e
```

Crontab-Eintrag:
```
@reboot cd /data/data/com.termux/files/home/hermes && nohup python hermes.py >> hermes.log 2>&1 &
```

---

## Monitoring

- **Log prüfen:** `tail -f ~/hermes/hermes.log`
- **Agent stoppen:** `pkill -f hermes.py`
- **Status:** Telegram bekommt automatisch Updates

---

## Troubleshooting

| Problem | Lösung |
|---------|--------|
| `ANTHROPIC_API_KEY not set` | `source ~/.bashrc` ausführen |
| Telegram sendet nicht | Bot-Token und Chat-ID in `.bashrc` prüfen |
| Script stoppt bei Minimierung | `nohup` verwenden, oder Termux-Wake-Lock aktivieren |
| `ModuleNotFoundError` | `pip install anthropic schedule requests` erneut ausführen |

---

## Termux-Tipp: Wake Lock

Damit Termux im Hintergrund weiterläuft:
- Termux-Benachrichtigung nach unten ziehen
- "Acquire Wake Lock" aktivieren
- Verhindert dass Android den Prozess killt
