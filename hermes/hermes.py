import os
import logging
import schedule
import time
import requests
from datetime import datetime
from pathlib import Path
import anthropic

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(message)s",
    handlers=[
        logging.FileHandler("hermes.log"),
        logging.StreamHandler(),
    ],
)
log = logging.getLogger(__name__)

ANTHROPIC_API_KEY = os.environ.get("ANTHROPIC_API_KEY")
TELEGRAM_BOT_TOKEN = os.environ.get("TELEGRAM_BOT_TOKEN")
TELEGRAM_CHAT_ID = os.environ.get("TELEGRAM_CHAT_ID", "8735663210")
MODEL = "claude-opus-5"

TASKS_FILE = Path("tasks.txt")
OUTPUT_DIR = Path("output")
UPWORK_DIR = Path("upwork")

OUTPUT_DIR.mkdir(exist_ok=True)
UPWORK_DIR.mkdir(exist_ok=True)


def send_telegram(text: str) -> bool:
    if not TELEGRAM_BOT_TOKEN:
        log.warning("TELEGRAM_BOT_TOKEN not set — skipping Telegram message")
        return False
    url = f"https://api.telegram.org/bot{TELEGRAM_BOT_TOKEN}/sendMessage"
    try:
        resp = requests.post(url, json={"chat_id": TELEGRAM_CHAT_ID, "text": text, "parse_mode": "HTML"}, timeout=10)
        resp.raise_for_status()
        return True
    except Exception as e:
        log.error(f"Telegram error: {e}")
        return False


def ask_claude(prompt: str, system: str = "Du bist ein hilfreicher Assistent.") -> str:
    client = anthropic.Anthropic(api_key=ANTHROPIC_API_KEY)
    message = client.messages.create(
        model=MODEL,
        max_tokens=1024,
        system=system,
        messages=[{"role": "user", "content": prompt}],
    )
    return message.content[0].text


def process_tasks():
    """Liest tasks.txt, bearbeitet jeden Task mit Claude, löscht ihn danach."""
    if not TASKS_FILE.exists() or TASKS_FILE.stat().st_size == 0:
        log.info("Keine Tasks in tasks.txt")
        return

    tasks = [t.strip() for t in TASKS_FILE.read_text().splitlines() if t.strip()]
    if not tasks:
        return

    log.info(f"{len(tasks)} Task(s) gefunden")
    remaining = []

    for task in tasks:
        try:
            log.info(f"Bearbeite: {task[:60]}...")
            result = ask_claude(task)
            timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
            out_file = OUTPUT_DIR / f"task_{timestamp}.txt"
            out_file.write_text(f"TASK:\n{task}\n\nERGEBNIS:\n{result}")
            send_telegram(f"✅ <b>Task erledigt</b>\n\n<i>{task[:100]}</i>\n\nErgebnis gespeichert: {out_file.name}")
            log.info(f"Task gespeichert: {out_file}")
        except anthropic.APIError as e:
            log.error(f"API-Fehler bei Task: {e}")
            send_telegram(f"⚠️ <b>Hermes API-Fehler</b>\n{str(e)[:200]}")
            remaining.append(task)
        except Exception as e:
            log.error(f"Unbekannter Fehler bei Task: {e}")
            remaining.append(task)

    TASKS_FILE.write_text("\n".join(remaining))


def process_upwork_orders():
    """Verarbeitet .txt Dateien in upwork/ als Aufträge."""
    files = list(UPWORK_DIR.glob("*.txt"))
    if not files:
        return

    log.info(f"{len(files)} Upwork-Auftrag/Aufträge gefunden")

    for order_file in files:
        try:
            content = order_file.read_text()
            log.info(f"Bearbeite Auftrag: {order_file.name}")
            result = ask_claude(
                content,
                system=(
                    "Du bist ein professioneller Freelancer. "
                    "Bearbeite den folgenden Auftrag qualitativ hochwertig auf Deutsch oder Englisch, "
                    "je nachdem in welcher Sprache der Auftrag geschrieben ist."
                ),
            )
            out_file = OUTPUT_DIR / f"upwork_{order_file.stem}_{datetime.now().strftime('%Y%m%d_%H%M%S')}.txt"
            out_file.write_text(f"AUFTRAG:\n{content}\n\n{'='*60}\n\nERGEBNIS:\n{result}")
            order_file.rename(order_file.with_suffix(".done"))
            send_telegram(
                f"💼 <b>Upwork-Auftrag fertig</b>\n\n"
                f"Datei: {order_file.name}\n"
                f"Ergebnis: {out_file.name}\n\n"
                f"Preview:\n<i>{result[:300]}...</i>"
            )
            log.info(f"Auftrag fertig: {out_file}")
        except Exception as e:
            log.error(f"Fehler bei Auftrag {order_file.name}: {e}")
            send_telegram(f"⚠️ <b>Auftrag fehlgeschlagen</b>\n{order_file.name}\n{str(e)[:200]}")


def morning_report():
    """Sendet täglich um 08:00 Uhr einen Status-Report."""
    now = datetime.now()
    if now.hour != 8:
        return

    tasks_count = 0
    if TASKS_FILE.exists():
        tasks_count = len([l for l in TASKS_FILE.read_text().splitlines() if l.strip()])

    upwork_count = len(list(UPWORK_DIR.glob("*.txt")))
    done_count = len(list(OUTPUT_DIR.glob("*.txt")))

    report = (
        f"🤖 <b>Hermes Morgen-Report</b> — {now.strftime('%d.%m.%Y')}\n\n"
        f"📋 Offene Tasks: {tasks_count}\n"
        f"💼 Upwork-Aufträge: {upwork_count}\n"
        f"✅ Heute erledigt: {done_count}\n\n"
        f"Status: 🟢 Hermes läuft"
    )
    send_telegram(report)
    log.info("Morgen-Report gesendet")


def run_cycle():
    try:
        process_tasks()
        process_upwork_orders()
        morning_report()
    except Exception as e:
        log.error(f"Fehler im Zyklus: {e}")
        send_telegram(f"🔴 <b>Hermes Fehler</b>\n{str(e)[:300]}")


def main():
    if not ANTHROPIC_API_KEY:
        log.error("ANTHROPIC_API_KEY nicht gesetzt — Agent kann nicht starten")
        return

    log.info("Hermes Agent gestartet")
    send_telegram("🚀 <b>Hermes Agent gestartet</b>\nBereit für Tasks.")

    schedule.every(30).minutes.do(run_cycle)

    run_cycle()

    while True:
        schedule.run_pending()
        time.sleep(60)


if __name__ == "__main__":
    main()
