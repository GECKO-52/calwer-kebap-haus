# KI-Kamera Integration — Raspberry Pi

## Übersicht
Der Raspberry Pi sendet Alerts an die App wenn ein Fahrer ein Getränk aus dem
Kühlschrank nimmt. Die App leitet den Alert per WhatsApp an den Besitzer weiter.

## API-Endpoints (App-Server)

### 1. Kamera-Alert senden
```
POST http://[SERVER-IP]:3000/api/camera/alert
Content-Type: application/json

{
  "event": "drink_detected",
  "driverName": "Ali",
  "drinkType": "Cola",
  "confidence": 94.5,
  "orderId": 123
}
```

Response: `{"ok": true, "message": "Alert gesendet"}`

### 2. Heartbeat (alle 20 Sek.) — zeigt Admin dass Kamera online ist
```
POST http://[SERVER-IP]:3000/api/camera/heartbeat
```

### 3. Kamera-Status abfragen
```
GET http://[SERVER-IP]:3000/api/camera/status
Response: {"online": true, "lastHeartbeatAgoMs": 5000}
```

---

## Raspberry Pi Python-Script

```python
#!/usr/bin/env python3
"""
Calwer Kebap — KI-Getränke-Überwachung
Benötigt: roboflow, requests, opencv-python
pip install roboflow requests opencv-python
"""

import cv2
import requests
import time
import threading
from roboflow import Roboflow  # pip install roboflow

APP_SERVER = "http://192.168.1.XXX:3000"  # IP des Servers im LAN ersetzen
ROBOFLOW_API_KEY = "DEIN_ROBOFLOW_KEY"
ROBOFLOW_PROJECT = "drink-detection"
ROBOFLOW_VERSION = 1

CONFIDENCE_THRESHOLD = 80  # Minimum % für Alert
COOLDOWN_SECONDS = 30       # Kein doppelter Alert innerhalb 30 Sek.

rf = Roboflow(api_key=ROBOFLOW_API_KEY)
model = rf.workspace().project(ROBOFLOW_PROJECT).version(ROBOFLOW_VERSION).model

last_alert_time = 0

def send_heartbeat():
    """Alle 20 Sekunden Heartbeat senden"""
    while True:
        try:
            requests.post(f"{APP_SERVER}/api/camera/heartbeat", timeout=5)
        except Exception:
            pass
        time.sleep(20)

def send_alert(drink_type, confidence, driver_name=None, order_id=None):
    payload = {
        "event": "drink_detected",
        "drinkType": drink_type,
        "confidence": round(confidence, 1),
    }
    if driver_name:
        payload["driverName"] = driver_name
    if order_id:
        payload["orderId"] = order_id
    try:
        requests.post(
            f"{APP_SERVER}/api/camera/alert",
            json=payload,
            timeout=5
        )
        print(f"[ALERT] {drink_type} erkannt ({confidence:.1f}%)")
    except Exception as e:
        print(f"[ERROR] Alert fehlgeschlagen: {e}")

def main():
    global last_alert_time

    # Heartbeat-Thread starten
    threading.Thread(target=send_heartbeat, daemon=True).start()

    cap = cv2.VideoCapture(0)  # 0 = erste Kamera (USB-Webcam oder Pi-Kamera)
    print("[KAMERA] Gestartet. Überwache Kühlschrank...")

    while True:
        ret, frame = cap.read()
        if not ret:
            time.sleep(1)
            continue

        # Frame speichern für Roboflow
        cv2.imwrite("/tmp/frame.jpg", frame)

        try:
            result = model.predict("/tmp/frame.jpg", confidence=CONFIDENCE_THRESHOLD).json()

            for pred in result.get("predictions", []):
                label = pred["class"]
                conf = pred["confidence"] * 100
                now = time.time()

                if now - last_alert_time > COOLDOWN_SECONDS:
                    last_alert_time = now
                    send_alert(label, conf)

        except Exception as e:
            print(f"[ERROR] Modell-Fehler: {e}")

        time.sleep(0.5)  # 2 FPS reicht für Getränke-Erkennung

    cap.release()

if __name__ == "__main__":
    main()
```

---

## Admin-Dashboard

Im Admin unter `/admin/fahrer` wird der Kamera-Status angezeigt:
- **Online** (grün) — Raspberry Pi sendet Heartbeats
- **Offline** (grau) — kein Heartbeat in letzten 30 Sekunden

Wenn ein Getränk erkannt wird → WhatsApp-Benachrichtigung ans Handy.

---

## Setup Raspberry Pi

```bash
# 1. Python-Abhängigkeiten installieren
pip3 install roboflow requests opencv-python

# 2. Script kopieren
cp kamera.py ~/calwer-kamera.py

# 3. Autostart einrichten (systemd)
sudo nano /etc/systemd/system/calwer-kamera.service
```

```ini
[Unit]
Description=Calwer Kebap Kamera-Überwachung
After=network.target

[Service]
ExecStart=/usr/bin/python3 /home/pi/calwer-kamera.py
Restart=always
User=pi

[Install]
WantedBy=multi-user.target
```

```bash
sudo systemctl enable calwer-kamera
sudo systemctl start calwer-kamera
```

---

## Roboflow Modell trainieren

1. Gehe zu https://roboflow.com → kostenloser Account
2. Neues Projekt: "Drink Detection" → Object Detection
3. Bilder hochladen: Fotos vom Kühlschrank mit verschiedenen Getränken
4. Labeln: Cola, Fanta, Sprite, Wasser, Ayran usw.
5. Model trainieren (dauert ~30 Min kostenlos)
6. API-Key in das Python-Script eintragen
