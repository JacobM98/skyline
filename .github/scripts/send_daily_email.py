"""Keep the daily Skyline email queued up in Buttondown.

Runs from the "Daily Skyline email" GitHub Actions workflow. GitHub's scheduled
runs are best effort and can be late or skipped, so instead of sending at
7:30am itself, each run makes sure Buttondown has the next DAYS_AHEAD days of
emails scheduled for 7:30am UK time. Buttondown then does the sending, so a
missed GitHub run doesn't mean a missed email.

Environment:
  BUTTONDOWN_API_KEY  Buttondown API key (repository secret)
  MODE                "schedule" (default) – top up the queue
                      "send-today" – send today's email now if it hasn't gone
                      "test" – send a [Test] copy of today's email now
                      "dry-run" – print what would happen, send nothing
"""

import json
import os
import sys
import urllib.error
import urllib.parse
import urllib.request
from datetime import date, datetime, time, timedelta
from pathlib import Path
from zoneinfo import ZoneInfo

SITE = "https://jacobm98.github.io/skyline/"
LAUNCH = date(2026, 11, 29)  # Skyline No. 1
SEND_AT = time(7, 30)
UK = ZoneInfo("Europe/London")
DAYS_AHEAD = 7
STATE = Path("email/scheduled-through.txt")
API = "https://api.buttondown.com/v1/emails"


def number_for(day: date) -> int:
    return (day - LAUNCH).days + 1


def subject_for(day: date) -> str:
    return f"Skyline No. {number_for(day)} – can you build today’s city?"


def body_for(day: date) -> str:
    n = number_for(day)
    link = f"{SITE}?utm_source=email"
    return (
        f"[![Skyline – a new 3D city to build every day]({SITE}og.png)]({link})\n\n"
        "Good morning,\n\n"
        "Today’s city is ready to build.\n\n"
        f"**[Play Skyline No. {n} →]({link})**\n\n"
        "No luck, just logic.\n\n"
        "See you tomorrow,  \n"
        "Skyline"
    )


def api(method, url, key, payload=None, dangerous=False):
    headers = {"Authorization": f"Token {key}", "Content-Type": "application/json"}
    if dangerous:
        headers["X-Buttondown-Live-Dangerously"] = "true"
    data = json.dumps(payload).encode() if payload is not None else None
    req = urllib.request.Request(url, data=data, headers=headers, method=method)
    with urllib.request.urlopen(req, timeout=30) as resp:
        return resp.status, json.loads(resp.read() or b"{}")


def existing_subjects(key, start, end):
    """Subjects of real (non-test) emails sent or queued between start and end."""
    found = set()
    for status in ("scheduled", "sent", "about_to_send", "in_flight"):
        q = urllib.parse.urlencode({
            "status": status,
            "publish_date__start": start.isoformat(),
            "publish_date__end": end.isoformat(),
        })
        url = f"{API}?{q}"
        while url:
            _, data = api("GET", url, key)
            for e in data.get("results", []):
                if not e.get("subject", "").startswith("[Test"):
                    found.add(e["subject"])
            url = data.get("next")
    return found


def main():
    mode = os.environ.get("MODE", "schedule")
    now = datetime.now(UK)
    today = now.date()
    key = os.environ.get("BUTTONDOWN_API_KEY", "").strip()
    if mode != "dry-run" and not key:
        print("BUTTONDOWN_API_KEY is not set – add it under Settings → Secrets and variables → Actions.")
        return 1

    try:
        if mode == "test":
            subject = f"[Test {now:%H:%M}] " + subject_for(today)
            api("POST", API, key, {"subject": subject, "body": body_for(today), "status": "about_to_send"}, dangerous=True)
            print(f"Sent test: {subject}")
            return 0

        if mode == "send-today":
            if subject_for(today) in existing_subjects(key, today, today + timedelta(days=1)):
                print(f"Skyline No. {number_for(today)} has already gone out or is queued – nothing to do.")
                return 0
            api("POST", API, key, {"subject": subject_for(today), "body": body_for(today), "status": "about_to_send"}, dangerous=True)
            print(f"Sent now: {subject_for(today)}")
            return 0

        # schedule / dry-run: make sure each upcoming 7:30am has an email queued
        first = today if now.time() < SEND_AT else today + timedelta(days=1)
        days = [first + timedelta(days=i) for i in range(DAYS_AHEAD)]
        have = existing_subjects(key, days[0], days[-1] + timedelta(days=1)) if key else set()
        created = 0
        for day in days:
            subject = subject_for(day)
            when = datetime.combine(day, SEND_AT, tzinfo=UK).isoformat()
            if subject in have:
                print(f"Already queued: {subject} ({when})")
                continue
            if mode == "dry-run":
                print(f"DRY RUN – would queue: {subject} for {when}")
                continue
            api("POST", API, key, {"subject": subject, "body": body_for(day), "status": "scheduled", "publish_date": when})
            print(f"Queued: {subject} for {when}")
            created += 1

        if mode != "dry-run":
            STATE.parent.mkdir(exist_ok=True)
            STATE.write_text(days[-1].isoformat() + "\n")
        print(f"{created} new email(s) queued; queue runs to {days[-1]}.")
        return 0

    except urllib.error.HTTPError as err:
        print(f"Buttondown refused the request (HTTP {err.code}): {err.read().decode(errors='replace')}")
        return 1


if __name__ == "__main__":
    sys.exit(main())
