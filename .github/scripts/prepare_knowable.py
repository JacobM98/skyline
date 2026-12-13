"""Turn Knowable Magazine's republish code into an article source file.

usage (from the repo root):
  python3 .github/scripts/prepare_knowable.py <date>-<slug> <Category>

Reads content/fetched/<date>-<slug>.republish.html – the HTML from the
"Republish" panel on the article page, saved exactly as given (check its
SHA-256 against the panel's) – and writes content/articles/<date>-<slug>.md.

Knowable's licence is CC BY-ND 4.0: no edits beyond time, place or house
style, keep every link, credit author and Knowable in the byline, end with
their credit line, and put the canonical link to the original in the page
head. Photos aren't covered, so the code's empty image and slideshow slots are
left out, and so is the newsletter box (their credit line carries the sign-up
link instead). Afterwards, fill in by hand: summary, clue (cards show it instead of the title), share_question, a lead
photo we're allowed to use (Wikimedia Commons), corrections, recall questions.
"""
import re, sys
from datetime import datetime
from pathlib import Path
from bs4 import BeautifulSoup

ROOT = Path(__file__).resolve().parents[2]
stem, category = sys.argv[1], sys.argv[2]
date, slug = stem[:10], stem[11:]
src = (ROOT / "content/fetched" / f"{stem}.republish.html").read_text()
out = ROOT / "content/articles" / f"{stem}.md"
if out.exists():
    sys.exit(f"{out.relative_to(ROOT)} already exists – not overwriting")

soup = BeautifulSoup(src, "html.parser")
one = lambda s: re.sub(r"\s+", " ", s).strip()
title = one(soup.h1.get_text())
author = one(soup.select_one(".author-byline").get_text()).removeprefix("By ").strip()
published = datetime.strptime(soup.select_one(".pub-date").get_text().strip()[:10], "%m.%d.%Y").date().isoformat()
canonical = soup.find("link", rel="canonical")["href"]
text = soup.select_one(".article-text")

left_out = []
for sel in (".article-image", ".article-slideshow", "#newsletter-promo-item"):
    for el in text.select(sel):
        left_out.append(sel)
        el.decompose()
blocks = []
for el in text.find_all(recursive=False):
    if "article-video" in (el.get("class") or []):
        frame = el.find("iframe")
        vid = re.search(r"/embed/([\w-]+)", frame["src"]).group(1)
        cap = el.select_one(".caption p")
        credit = el.select_one("p.source")
        blocks.append(f'<figure class="video"><div class="frame"><iframe src="https://www.youtube-nocookie.com/embed/{vid}" '
                      f'title="Video" allow="accelerometer; encrypted-media; picture-in-picture" allowfullscreen loading="lazy"></iframe></div>\n'
                      f'<figcaption>\n<span class="caption">{"".join(str(c) for c in cap.contents) if cap else ""}</span>\n'
                      + (f'<span class="attribution"><span class="source">{credit.get_text().strip()}</span></span>\n' if credit else "")
                      + '</figcaption></figure>')
    else:
        blocks.append(str(el))

home = "https://knowablemagazine.org/"
fm = {
    "title": title, "slug": slug, "date": date, "category": category,
    "summary": "TODO – one or two sentences in our own words",
    "clue": "TODO – a vague clue for the cards, e.g. On a garden, a few seconds of footage and a man who vanished",
    "body_format": "html", "source": "Knowable Magazine", "source_url": home,
    "original_url": canonical, "original_date": published, "author": author,
    "byline_html": f"{author}, <em>Knowable Magazine</em>",
    "canonical": canonical,
    "attribution_html": ('This article originally appeared in <a href="https://knowablemagazine.org/" rel="noopener"><em>Knowable Magazine</em></a>, '
                         'a nonprofit publication dedicated to making scientific knowledge accessible to all. '
                         '<a href="https://knowablemagazine.org/newsletter-signup" rel="noopener">Sign up for <em>Knowable Magazine</em>’s newsletter</a>. '
                         f'Shared under a <a href="https://creativecommons.org/licenses/by-nd/4.0/" rel="noopener license">CC BY-ND 4.0</a> licence. '
                         f'Read the <a href="{canonical}" rel="noopener">original article</a>.'),
}
lines = ["---"] + [f"{k}: {v}" for k, v in fm.items()] + ["---", ""]
out.write_text("\n".join(lines) + "\n\n".join(blocks) + "\n\n## Recall questions\n\nTODO\n")
words = len(re.findall(r"\b\w[\w’'-]*\b", re.sub(r"<figcaption.*?</figcaption>|<[^>]+>", " ", "\n".join(blocks), flags=re.S)))
print(f"wrote {out.relative_to(ROOT)}: {title!r} by {author}, {len(blocks)} blocks, ~{words} words; left out {left_out}")
