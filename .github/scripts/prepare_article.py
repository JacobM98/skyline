"""Turn fetched republish code into an article source file.

usage (from the repo root):
  python3 .github/scripts/prepare_article.py <date>-<slug> <Category>

Reads content/fetched/<date>-<slug>.html (+ .json) and writes
content/articles/<date>-<slug>.md. The article text is copied exactly as
published; only the parts our template adds itself are taken out (title,
byline, closing attribution, page counter). Afterwards, fill in by hand:
summary, clue (a vague "On ..." line shown on cards instead of the title), photo_alt (look at the photo), any corrections, and the three
recall questions.
"""
import json, re, sys
from pathlib import Path
from urllib.parse import urlsplit, urlunsplit, parse_qsl, urlencode
from bs4 import BeautifulSoup

ROOT = Path(__file__).resolve().parents[2]
stem, category = sys.argv[1], sys.argv[2]
date, slug = stem[:10], stem[11:]
src = (ROOT / "content/fetched" / f"{stem}.html").read_text()
info = json.loads((ROOT / "content/fetched" / f"{stem}.json").read_text())
out = ROOT / "content/articles" / f"{stem}.md"
if out.exists():
    sys.exit(f"{out.relative_to(ROOT)} already exists – not overwriting")

soup = BeautifulSoup(src, "html.parser")
title = soup.find("h1").get_text(" ", strip=True)
body = soup.find("div", class_="theconversation-article-body")
one = lambda s: re.sub(r"\s+", " ", s).strip()


def drop_width(url):
    """Strip size parameters so the template can ask for its own widths."""
    parts = urlsplit(url)
    q = [(k, v) for k, v in parse_qsl(parts.query) if k not in ("w", "h", "dpr")]
    return urlunsplit(parts._replace(query=urlencode(q, safe=",")))


# page counter
counter = ""
for img in body.find_all("img"):
    if "counter.theconversation.com" in img.get("src", ""):
        counter = img["src"]
        img.decompose()

# closing attribution and the author bio line (template rebuilds both)
original_url = info["url"]
for p in body.find_all("p", recursive=False):
    text = p.get_text(" ", strip=True)
    if text.startswith("This article is republished from"):
        a = p.find("a", string=re.compile("original article"))
        original_url = a["href"] if a else original_url
        p.decompose()
byline_html, authors = "", []
bios = [p for p in body.find_all("p", recursive=False)
        if p.find("a", href=re.compile(r"theconversation\.com/profiles/"))
        and len(p.get_text(strip=True)) < 400]
short = body.find("span", recursive=False)
if bios:
    span = bios[-1].find("span") or bios[-1]
    byline_html = one(span.decode_contents())
    authors = [a.get_text(strip=True) for a in span.find_all("a", href=re.compile("/profiles/"))]
    bios[-1].decompose()
if short is not None:
    if not byline_html:
        byline_html = one(short.decode_contents())
        authors = [a.get_text(strip=True) for a in short.find_all("a", href=re.compile("/profiles/"))]
    short.decompose()

# lead photo: the first figure, if the article opens with one
photo = {}
first = next((k for k in body.find_all(recursive=False)), None)
if first is not None and first.name == "figure" and first.find("img"):
    img = first.find("img")
    cap = first.find("figcaption")
    attr = cap.find(class_="attribution") if cap else None
    credit, credit_url = "", ""
    if attr:
        credit = attr.get_text(" ", strip=True)
        a = attr.find("a")
        credit_url = a["href"] if a else ""
        attr.extract()
    q = dict(parse_qsl(urlsplit(img["src"]).query))
    size = {}
    if "rect" in q:  # imgix crop: x,y,width,height
        x, y, w, h = q["rect"].split(",")
        size = {"photo_w": w, "photo_h": h}
    photo = {"photo_src": drop_width(img["src"]), **size, "photo_alt": img.get("alt", ""),
             "photo_caption": one(cap.get_text(" ", strip=True)) if cap else "",
             "photo_credit": credit, "photo_credit_url": credit_url}
    first.decompose()

# inline figures: lazy-load, our class; YouTube embeds without tracking cookies
for fig in body.find_all("figure"):
    if fig.find("iframe"):
        ifr = fig.find("iframe")
        m = re.search(r"youtube\.com/embed/([\w-]+)", ifr.get("src", ""))
        if m:
            cap = fig.find("figcaption")
            new = BeautifulSoup(
                f'<figure class="video"><div class="frame"><iframe src="https://www.youtube-nocookie.com/embed/{m.group(1)}" '
                f'title="Video" loading="lazy" allow="accelerometer; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe></div>'
                f'{cap if cap else ""}</figure>', "html.parser")
            fig.replace_with(new)
        continue
    fig["class"] = ["inline"]
    for img in fig.find_all("img"):
        img["loading"] = "lazy"
        for k in ("sizes",):
            img.attrs.pop(k, None)

blocks = [one(str(k)) if k.name == "p" else str(k).strip()
          for k in body.find_all(recursive=False)]
fm = {
    "title": title, "slug": slug, "date": date, "category": category,
    "summary": "TODO – one or two sentences in our own words",
    "clue": "TODO – a vague clue for the cards, e.g. On a garden, a few seconds of footage and a man who vanished",
    "body_format": "html", "source": "The Conversation", "source_url": "https://theconversation.com/uk",
    "original_url": original_url, "original_date": info.get("published", ""),
    "author": " and ".join(authors), "byline_html": byline_html, "counter": counter, **photo,
}
lines = ["---"] + [f"{k}: {v}" for k, v in fm.items() if v != ""] + ["---", ""]
lines += ["\n\n".join(blocks), "", "## Recall questions", "", "TODO", ""]
out.write_text("\n".join(lines))
print(f"wrote {out.relative_to(ROOT)}: {title!r} by {fm['author']}, {len(blocks)} blocks, "
      f"photo={'yes' if photo else 'no'}, counter={'yes' if counter else 'NO'}")
