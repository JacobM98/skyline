"""Fetch the official republish code for each queued article.

Each queue/<date>-<slug>.json holds {"url": "<article URL>"}. For The
Conversation, the republish code (article HTML, credits and page-view counter,
with any images we may not reuse already stripped) comes from /share/<id>,
the same panel as the "Republish this article" button. It is saved untouched
to content/fetched/<date>-<slug>.html for build_from_fetched.py to use.
"""
import html, json, re, sys, urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
UA = "Mozilla/5.0 (compatible; daily-article-republish; +https://jacobm98.github.io/skyline/)"

failed = False
for q in sorted((ROOT / "queue").glob("*.json")):
    out = ROOT / "content" / "fetched" / f"{q.stem}.html"
    if out.exists():
        continue
    job = json.loads(q.read_text())
    url = job["url"].split("?")[0].rstrip("/")
    if "theconversation.com" not in url:
        print(f"skip {q.name}: only The Conversation is supported so far")
        continue
    aid = re.search(r"-(\d+)$", url).group(1)
    req = urllib.request.Request(f"https://theconversation.com/share/{aid}",
                                 headers={"X-Requested-With": "XMLHttpRequest", "User-Agent": UA})
    try:
        page = urllib.request.urlopen(req, timeout=30).read().decode("utf-8")
    except Exception as e:
        print(f"FAILED {q.name}: {e}"); failed = True; continue
    codes = re.findall(r"<textarea[^>]*>(.*?)</textarea>", page, re.S)
    if not codes or "counter.theconversation.com" not in html.unescape(codes[0]):
        print(f"FAILED {q.name}: no republish code found"); failed = True; continue
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(html.unescape(codes[0]))
    print(f"fetched {q.name} -> {out.relative_to(ROOT)} ({len(codes[0])} chars)")
sys.exit(1 if failed else 0)
