"""Keep the daily Strivium email queued up in Buttondown.

Runs from the "Daily Skyline email" GitHub Actions workflow. GitHub's scheduled
runs are best effort and can be late or skipped, so instead of sending at
7:30am itself, each run makes sure Buttondown has the next DAYS_AHEAD days of
emails scheduled for 7:30am UK time. Buttondown then does the sending, so a
missed GitHub run doesn't mean a missed email.

Each email follows the Today panel on the homepage: the day's article (from
articles/index.json) and the day's puzzle. A day with no article yet gets a
puzzle-only email; once the article is added, the next run rewrites that
day's queued email to include it. email/queued.json records what was last
queued for each day, so unchanged emails aren't touched.

Environment:
  BUTTONDOWN_API_KEY  Buttondown API key (repository secret)
  MODE                "schedule" (default) – top up and refresh the queue
                      "send-today" – send today's email now if it hasn't gone
                      "test" – send a [Test] copy of one day's email to TEST_TO only
                      "preview" – write that day's email to email/preview.html, send nothing
                      "dry-run" – print what would happen, send nothing
  TEST_TO             optional address for test emails (repository secret); without it, tests go
                      to the Buttondown account's own address. Tests never go to the list.
  DAY                 YYYY-MM-DD for "test" and "preview" (default: today)
"""

import hashlib
import html
import json
import os
import sys
import urllib.error
import urllib.parse
import urllib.request
from datetime import date, datetime, time, timedelta
from pathlib import Path
from zoneinfo import ZoneInfo

SITE = "https://strivium.app/"
LAUNCH = date(2026, 11, 29)  # Strivium No. 1
# the daily puzzle alternates by number: odd Skyline, even Lamplight – keep in step with ROTATION in index.html
ROTATION = ["skyline", "lamplight"]
# from No. 23 (Mon 21 Dec 2026) Woodcut joins: Woodcut, Skyline, Lamplight, in turn – keep in step with index.html,
# assets/session.js, woodcut/index.html and build_articles.py
WOOD_FROM = 22  # Sun 20 Dec 2026 (Jacob, 19 Dec): Woodcut, Lamplight, Skyline, in turn
ROTATION3 = ["woodcut", "lamplight", "skyline"]
SEND_AT = time(7, 30)
UK = ZoneInfo("Europe/London")
DAYS_AHEAD = 7
STATE = Path("email/scheduled-through.txt")
QUEUED = Path("email/queued.json")
ARTICLES = Path("articles/index.json")
API = "https://api.buttondown.com/v1/emails"

# colours and type from the site
INK, SOFT, PANEL, LINE, CORAL = "#221a20", "#6a5f66", "#faf6f2", "#ebe2da", "#d93d1b"
FONT = "Figtree,'Helvetica Neue',Helvetica,Arial,sans-serif"


def number_for(day: date) -> int:
    return (day - LAUNCH).days + 1


def article_for(day: date):
    try:
        for a in json.loads(ARTICLES.read_text(encoding="utf-8")):
            if a.get("date") == day.isoformat():
                return a
    except (OSError, ValueError):
        pass
    return None


def subject_for(day: date) -> str:
    return f"Strivium No. {number_for(day)}"


def authors(names: str) -> str:
    parts = [p.strip() for p in names.split(" and ") if p.strip()]
    return parts[0] if len(parts) == 1 else ", ".join(parts[:-1]) + " and " + parts[-1]


IC = 88  # icon size in the email
# where each icon's artwork starts and ends (share of its height) – as on the homepage
EDGES = {"nature": (0.180, 0.890), "history": (0.113, 0.887), "philosophy": (0.073, 0.927), "places": (0.162, 0.837),
         "people": (0.060, 0.939), "science": (0.135, 0.895), "culture": (0.246, 0.749), "skyline": (.215, .857),
         "lamplight": (.203, .861), "woodcut": (.186, .804)}


def step(icon, slug, first, kicker, title, meta, go, link) -> str:
    """One step of the panel: icon on the left, words on the right. The line joining the
    steps is a background image behind the icon column (clients that don't show background
    images, such as desktop Outlook, simply don't draw the line)."""
    e = html.escape
    start = round(IC * EDGES.get(slug, (.2, .85))[1]) - 4 if first else 0
    line = (f"background-image:url({SITE}assets/email/line.png);background-repeat:no-repeat;"
            f"background-position:center {start}px;background-size:4px 1200px;")
    return (
        "<tr>"
        f'<td width="{IC}" valign="top" background="{SITE}assets/email/line.png" '
        f'style="width:{IC}px;padding:0;vertical-align:top;{line}">'
        f'<a href="{link}" style="text-decoration:none;"><img src="{icon}" width="{IC}" height="{IC}" alt="" '
        f'style="display:block;width:{IC}px;height:{IC}px;border:0;margin:0;"></a></td>'
        f'<td valign="middle" style="padding:6px 0 18px 16px;vertical-align:middle;font-family:{FONT};">'
        f'<div style="font-family:{FONT};font-size:11px;line-height:16px;font-weight:700;letter-spacing:1.2px;'
        f'text-transform:uppercase;color:{SOFT};margin:0 0 4px;">{e(kicker)}</div>'
        f'<div style="font-family:{FONT};font-size:18px;line-height:24px;font-weight:700;color:{INK};margin:0;">{e(title)}</div>'
        f'<div style="font-family:{FONT};font-size:14px;line-height:20px;color:{SOFT};margin:4px 0 0;">{e(meta)}</div>'
        f'<div style="font-family:{FONT};font-size:16px;line-height:22px;font-weight:700;margin:10px 0 0;">'
        f'<a href="{link}" style="color:{CORAL};text-decoration:none;font-weight:700;">{e(go)}</a></div>'
        "</td></tr>"
    )


def puzzle_for(day: date) -> str:
    n = number_for(day)
    if n >= WOOD_FROM:
        return ROTATION3[(n - WOOD_FROM) % 3]
    return ROTATION[(n - 1) % len(ROTATION)]


def body_for(day: date) -> str:
    a = article_for(day)
    puzzle = puzzle_for(day)
    rows = []
    if a:
        read = f"{SITE}articles/{a['slug']}/?utm_source=email"
        meta = (authors(a["author"]) + " · " if a.get("author") else "") + f"{a['read_mins']} min read"
        rows.append(step(f"{SITE}assets/icons/categories/{a['cat_slug']}-256.png", a["cat_slug"], True,
                         f"Today’s read · {a['category']}", a["title"], meta, "Read →", read))
    if puzzle == "woodcut":
        rows.append(step(f"{SITE}assets/icons/games/woodcut-256.png", "woodcut", not a,
                         "Today’s puzzle · Woodcut", "Carve today’s block", "No luck, just logic", "Play →",
                         f"{SITE}woodcut/?utm_source=email"))
    elif puzzle == "lamplight":
        rows.append(step(f"{SITE}assets/icons/games/lamplight-256.png", "lamplight", not a,
                         "Today’s puzzle · Lamplight", "Light today’s street", "No luck, just logic", "Play →",
                         f"{SITE}lamplight/?utm_source=email"))
    else:
        rows.append(step(f"{SITE}assets/icons/games/skyline-256.png", "skyline", not a,
                         "Today’s puzzle · Skyline", "Build today’s city", "No luck, just logic", "Play →",
                         f"{SITE}skyline/?utm_source=email"))
    rows.append(  # the finish point, as on the homepage
        f'<tr><td width="{IC}" align="center" valign="top" style="width:{IC}px;padding:0;">'
        f'<div style="width:4px;height:6px;background-color:{LINE};margin:0 auto;font-size:0;line-height:0;"></div>'
        f'<div style="width:14px;height:14px;border:4px solid {LINE};border-radius:11px;margin:0 auto;font-size:0;line-height:0;"></div></td>'
        f'<td style="padding:0;"></td></tr>'
    )
    return (
        "<!-- buttondown-editor-mode: fancy -->\n"
        f'<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" '
        f'style="width:100%;border-collapse:collapse;margin:8px 0 12px;">'
        + "".join(rows)
        + "</table>"
    )


def fingerprint(subject: str, body: str) -> str:
    return hashlib.sha256((subject + "\n" + body).encode()).hexdigest()[:16]


def api(method, url, key, payload=None, dangerous=False):
    headers = {"Authorization": f"Token {key}", "Content-Type": "application/json"}
    if dangerous:
        headers["X-Buttondown-Live-Dangerously"] = "true"
    data = json.dumps(payload).encode() if payload is not None else None
    req = urllib.request.Request(url, data=data, headers=headers, method=method)
    with urllib.request.urlopen(req, timeout=30) as resp:
        return resp.status, json.loads(resp.read() or b"{}")


def existing_by_day(key, start, end):
    """Real (non-test) emails sent or queued between start and end, by UK date: {day: [email, ...]}."""
    found = {}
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
                if e.get("subject", "").startswith("[Test") or not e.get("publish_date"):
                    continue
                when = datetime.fromisoformat(e["publish_date"].replace("Z", "+00:00")).astimezone(UK).date()
                found.setdefault(when, []).append(e)
            url = data.get("next")
    return found


def load_queued():
    try:
        return json.loads(QUEUED.read_text())
    except (OSError, ValueError):
        return {}


def main():
    mode = os.environ.get("MODE", "schedule")
    now = datetime.now(UK)
    today = now.date()
    pick = os.environ.get("DAY", "").strip()
    chosen = date.fromisoformat(pick) if pick else today
    key = os.environ.get("BUTTONDOWN_API_KEY", "").strip()

    if mode == "preview":
        Path("email").mkdir(exist_ok=True)
        Path("email/preview.html").write_text(
            f"<!-- subject: {html.escape(subject_for(chosen))} -->\n" + body_for(chosen), encoding="utf-8")
        print(f"Wrote email/preview.html – {subject_for(chosen)}")
        return 0

    if mode != "dry-run" and not key:
        print("BUTTONDOWN_API_KEY is not set – add it under Settings → Secrets and variables → Actions.")
        return 1

    try:
        if mode == "test":
            # tests go only to TEST_TO, or else to the Buttondown account's own address – never the list
            to = os.environ.get("TEST_TO", "").strip()
            if not to:
                _, me = api("GET", "https://api.buttondown.com/v1/accounts/me", key)
                to = (me.get("email_address") or "").strip()
            if not to:
                print("No address for the test – set the TEST_TO repository secret.")
                return 1
            subject = f"[Test {now:%H:%M}] " + subject_for(chosen)
            _, draft = api("POST", API, key, {"subject": subject, "body": body_for(chosen), "status": "draft"})
            try:
                api("POST", f"{API}/{draft['id']}/send-draft", key, {"recipients": [to]})
                print(f"Sent test (to the test address only): {subject}")
            finally:
                try:
                    api("DELETE", f"{API}/{draft['id']}", key)
                except urllib.error.HTTPError:
                    print("(Couldn't delete the test draft – remove it from Buttondown's drafts by hand.)")
            return 0

        if mode == "send-today":
            if existing_by_day(key, today, today + timedelta(days=1)).get(today):
                print(f"Today’s email has already gone out or is queued – nothing to do.")
                return 0
            api("POST", API, key, {"subject": subject_for(today), "body": body_for(today), "status": "about_to_send"}, dangerous=True)
            print(f"Sent now: {subject_for(today)}")
            return 0

        # schedule / dry-run: make sure each upcoming 7:30am has an up-to-date email queued
        first = today if now.time() < SEND_AT else today + timedelta(days=1)
        days = [first + timedelta(days=i) for i in range(DAYS_AHEAD)]
        have = existing_by_day(key, days[0], days[-1] + timedelta(days=1)) if key else {}
        queued = load_queued()
        created = updated = 0
        for day in days:
            subject, body = subject_for(day), body_for(day)
            fp = fingerprint(subject, body)
            when = datetime.combine(day, SEND_AT, tzinfo=UK).isoformat()
            emails = have.get(day, [])
            if any(e.get("status") != "scheduled" for e in emails):
                print(f"{day}: already sending or sent – leaving it.")
                continue
            if emails:
                e = emails[0]
                if queued.get(day.isoformat()) == fp:
                    print(f"{day}: queued and up to date – {subject}")
                    continue
                if mode == "dry-run":
                    print(f"DRY RUN – {day}: would update the queued email to: {subject}")
                    continue
                api("PATCH", f"{API}/{e['id']}", key, {"subject": subject, "body": body})
                print(f"{day}: updated – {subject}")
                updated += 1
            else:
                if mode == "dry-run":
                    print(f"DRY RUN – {day}: would queue: {subject} for {when}")
                    continue
                api("POST", API, key, {"subject": subject, "body": body, "status": "scheduled", "publish_date": when})
                print(f"{day}: queued – {subject}")
                created += 1
            queued[day.isoformat()] = fp

        if mode != "dry-run":
            STATE.parent.mkdir(exist_ok=True)
            STATE.write_text(days[-1].isoformat() + "\n")
            keep = {k: v for k, v in queued.items() if k >= (today - timedelta(days=7)).isoformat()}
            QUEUED.write_text(json.dumps(keep, indent=1, sort_keys=True) + "\n")
        print(f"{created} new, {updated} updated; queue runs to {days[-1]}.")
        return 0

    except urllib.error.HTTPError as err:
        print(f"Buttondown refused the request (HTTP {err.code}): {err.read().decode(errors='replace')}")
        return 1


if __name__ == "__main__":
    sys.exit(main())
