"""Fetch the official republish code for each queued article.

Each queue/<date>-<slug>.json holds {"url": "<article URL>"}. For The
Conversation, the republish code (article HTML, credits and page-view counter,
with any images we may not reuse already stripped) comes from /share/<id>,
the same panel as the "Republish this article" button. It is saved untouched
to content/fetched/<date>-<slug>.html for build_from_fetched.py to use.

Other publishers (Knowable Magazine, The Public Domain Review, public-domain
texts) have no republish endpoint we can call, so their article page is saved
untouched to content/fetched/<date>-<slug>.page.html. The body is then cut
out of that saved page (never retyped) when the article is prepared.

Distillations (sciencehistory.org) also has a "Republish" button on each page.
Its code, with the credit line and tracking pixel their terms ask for, is what
the button loads, saved untouched to content/fetched/<date>-<slug>.republish.html.

A job can also list "images": [urls] we're licensed to reuse, saved to
content/fetched/<date>-<slug>-1.jpg and so on, for making web copies from.
"""
import html, json, re, sys, urllib.parse, urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
UA = "Mozilla/5.0 (compatible; daily-article-republish; +https://strivium.app/)"

failed = False


def distillations_republish(page):
    """What the "Republish" button on a sciencehistory.org page loads."""
    cfg = json.loads(re.search(r"var shi_ajax = (\{.*?\});", page).group(1))
    form = {"action": "shi_republish_post", "nonce": cfg["nonce"], "post_id": cfg["post_id"]}
    req = urllib.request.Request(cfg["url"], data=urllib.parse.urlencode(form).encode(),
                                 headers={"User-Agent": UA, "X-Requested-With": "XMLHttpRequest"})
    code = urllib.request.urlopen(req, timeout=30).read().decode("utf-8")
    if len(code) < 1000:
        raise ValueError(f"no republish code: {code[:200]}")
    return code


def original_date(url):
    """Publication date from the article page's <time datetime=...>."""
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    page = urllib.request.urlopen(req, timeout=30).read().decode("utf-8")
    m = re.search(r'<time[^>]*datetime="(\d{4}-\d{2}-\d{2})', page)
    return m.group(1) if m else ""


for q in sorted((ROOT / "queue").glob("*.json")):
    out = ROOT / "content" / "fetched" / f"{q.stem}.html"
    info = out.with_suffix(".json")
    if out.exists() and info.exists():
        continue
    job = json.loads(q.read_text())
    url = job["url"].split("?")[0].rstrip("/")
    for n, src in enumerate(job.get("images", []), 1):
        img = out.with_name(f"{q.stem}-{n}{Path(src).suffix}")
        if not img.exists():
            try:
                img.write_bytes(urllib.request.urlopen(urllib.request.Request(src, headers={"User-Agent": UA}), timeout=60).read())
            except Exception as e:
                print(f"FAILED {q.name} image {n}: {e}"); failed = True
    if "theconversation.com" not in url:
        # other publishers: keep the whole article page as served
        page_out = out.with_suffix(".page.html")
        code_out = out.with_suffix(".republish.html")
        has_button = "sciencehistory.org" in url
        if page_out.exists() and info.exists() and (code_out.exists() or not has_button):
            continue
        try:
            req = urllib.request.Request(job["url"], headers={"User-Agent": UA})
            page = urllib.request.urlopen(req, timeout=30).read().decode("utf-8")
        except Exception as e:
            print(f"FAILED {q.name}: {e}"); failed = True; continue
        m = (re.search(r'article:published_time"\s+content="(\d{4}-\d{2}-\d{2})', page)
             or re.search(r'<time[^>]*datetime="(\d{4}-\d{2}-\d{2})', page))
        page_out.parent.mkdir(parents=True, exist_ok=True)
        page_out.write_text(page)
        info.write_text(json.dumps({"url": job["url"], "published": m.group(1) if m else ""}, indent=1) + "\n")
        if has_button:
            try:
                code_out.write_text(distillations_republish(page))
            except Exception as e:
                print(f"FAILED {q.name} republish code: {e}"); failed = True
        print(f"fetched page {q.name} -> {page_out.relative_to(ROOT)} ({len(page)} chars)")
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
    if not out.exists():
        out.write_text(html.unescape(codes[0]))
    try:
        published = original_date(url)
    except Exception as e:
        print(f"no date for {q.name}: {e}"); published = ""
    info.write_text(json.dumps({"url": url, "id": aid, "published": published}, indent=1) + "\n")
    print(f"fetched {q.name} -> {out.relative_to(ROOT)} ({len(codes[0])} chars)")
sys.exit(1 if failed else 0)
