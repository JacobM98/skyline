"""Turn Distillations' republish code into an article source file.

usage (from the repo root):
  python3 .github/scripts/prepare_distillations.py <date>-<slug> <Category>

Reads content/fetched/<date>-<slug>.republish.html (what the "Republish"
button on a sciencehistory.org article loads, saved by fetch_article.py) and
the .page.html beside it, and writes content/articles/<date>-<slug>.md.

Their terms: at most 12 articles a year; edits only for dates and house style;
keep every link, their credit line and the tracking pixel (all carried over
here). Photos aren't covered, so they're left out. Afterwards, fill in by hand:
summary, share_question, a lead photo we may use, corrections, recall questions.
"""
import json, re, sys
from datetime import datetime
from pathlib import Path
from bs4 import BeautifulSoup

ROOT = Path(__file__).resolve().parents[2]
stem, category = sys.argv[1], sys.argv[2]
fetched = ROOT / "content/fetched"
out = ROOT / "content/articles" / f"{stem}.md"
if out.exists():
    sys.exit(f"{out.relative_to(ROOT)} already exists – not overwriting")

code = json.loads((fetched / f"{stem}.republish.html").read_text())["data"][0]["fragment"]
page = BeautifulSoup((fetched / f"{stem}.page.html").read_text(), "html.parser")
url = json.loads((fetched / f"{stem}.json").read_text())["url"]
published = datetime.strptime(page.select_one(".shi-fifty-fifty__meta-date").get_text().strip(), "%B %d, %Y").date()

soup = BeautifulSoup(code, "html.parser")
title = soup.h1.get_text().strip()
byline = next(a for a in soup.find_all("a") if "/profile/" in a["href"])
bio = soup.select_one(".shi-post-authors__post p")
credit = next(p for p in soup.find_all("p") if p.get_text().startswith("Originally published as"))
pixel = next(i for i in soup.find_all("img") if "loggly.com" in i["src"])
inner = lambda el: "".join(str(c) for c in el.contents).replace("\xa0", " ").strip()

# paragraphs can sit inside wrapper <div>s around full-width pictures, so take them in page order wherever they are
blocks = []
for el in soup.find_all(["p", "h2", "h3", "h4", "blockquote", "ul", "ol", "hr"]):
    if el is credit or el is bio or el.find_parent(["blockquote", "ul", "ol", "figure"]) or el.find_parent(class_="shi-excerpt-text-format"):
        continue
    if el.name == "hr":
        blocks.append("<hr>")
    elif el.get_text().strip():
        el.attrs = {}
        blocks.append(str(el))

fm = {
    "title": title, "slug": stem[11:], "date": stem[:10], "category": category,
    "summary": "TODO – one or two sentences in our own words", "body_format": "html",
    "source": "Distillations", "source_url": "https://www.sciencehistory.org/stories/magazine/",
    "original_url": url, "original_date": published.isoformat(), "author": byline.get_text().strip(),
    "byline_html": f'<a href="{byline["href"]}" rel="noopener">{byline.get_text().strip()}</a>, <em>Distillations</em>',
    "attribution_html": f'{inner(bio)} {inner(credit)}<img src="{pixel["src"]}" alt="" width="1" height="1">',
}
out.write_text("---\n" + "\n".join(f"{k}: {v}" for k, v in fm.items()) + "\n---\n"
               + "\n\n".join(blocks) + "\n\n## Recall questions\n\nTODO\n")
print(f"wrote {out.relative_to(ROOT)}: {title!r}, {len(blocks)} blocks, left out {len(soup.find_all("figcaption", class_="wp-element-caption"))} pictures")
