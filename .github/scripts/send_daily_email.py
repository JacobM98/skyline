"""Send the daily Skyline email through Buttondown.

Runs from the "Daily Skyline email" GitHub Actions workflow. It sends at most
one email per UK calendar day, and only from 7:30am UK time onwards, so it
works across GMT and BST even though GitHub schedules in UTC.

Environment:
  BUTTONDOWN_API_KEY  Buttondown API key (repository secret)
  DRY_RUN             "true" to print the email without sending
  FORCE               "true" to skip the time-of-day and already-sent checks
"""

import json
import os
import sys
import urllib.error
import urllib.request
from datetime import date, datetime
from pathlib import Path
from zoneinfo import ZoneInfo

SITE = "https://jacobm98.github.io/skyline/"
LAUNCH = date(2026, 11, 29)  # Skyline No. 1
SEND_FROM = (7, 30)  # UK time
STATE = Path("email/last-sent.txt")


def main() -> int:
    now = datetime.now(ZoneInfo("Europe/London"))
    today = now.date()
    number = (today - LAUNCH).days + 1
    dry_run = os.environ.get("DRY_RUN") == "true"
    force = os.environ.get("FORCE") == "true"

    last = STATE.read_text().strip() if STATE.exists() else ""
    if not force:
        if (now.hour, now.minute) < SEND_FROM:
            print(f"{now:%H:%M} UK – before 7:30, nothing to do.")
            return 0
        if last == today.isoformat():
            print(f"Already sent Skyline No. {number} today.")
            return 0

    link = f"{SITE}?utm_source=email"
    subject = f"Skyline No. {number} – can you build today’s city?"
    if force:  # manual test runs – keeps them distinct from the real daily email
        subject = f"[Test {now:%H:%M}] " + subject
    body = (
        f"[![Skyline – a new 3D city to build every day]({SITE}og.png)]({link})\n\n"
        "Good morning,\n\n"
        "Today’s city is ready to build.\n\n"
        f'<a class="buttondown-button" href="{link}" style="display:inline-block;'
        'background-color:#d4401c !important;color:#ffffff !important;text-decoration:none !important;'
        'font-weight:700;font-size:18px;line-height:24px;padding:14px 28px;border-radius:10px;">'
        f"Play Skyline No. {number} →</a>\n\n"
        "No luck, just logic.\n\n"
        "See you tomorrow,  \n"
        "Skyline"
    )

    if dry_run:
        print(f"DRY RUN – would send:\nSubject: {subject}\n\n{body}")
        return 0

    key = os.environ.get("BUTTONDOWN_API_KEY", "").strip()
    if not key:
        print("BUTTONDOWN_API_KEY is not set – add it under Settings → Secrets and variables → Actions.")
        return 1

    req = urllib.request.Request(
        "https://api.buttondown.com/v1/emails",
        data=json.dumps({"subject": subject, "body": body, "status": "about_to_send"}).encode(),
        headers={
            "Authorization": f"Token {key}",
            "Content-Type": "application/json",
            "X-Buttondown-Live-Dangerously": "true",
        },
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=30) as resp:
            print(f"Buttondown accepted Skyline No. {number} (HTTP {resp.status}).")
    except urllib.error.HTTPError as err:
        print(f"Buttondown refused the email (HTTP {err.code}): {err.read().decode(errors='replace')}")
        return 1

    STATE.parent.mkdir(exist_ok=True)
    STATE.write_text(today.isoformat() + "\n")
    return 0


if __name__ == "__main__":
    sys.exit(main())
