"""Turn a saved Public Domain Review essay page into an article source file.

usage (from the repo root):
  python3 .github/scripts/prepare_pdr.py <date>-<slug> <Category>

Reads content/fetched/<date>-<slug>.page.html (+ .json), saved untouched by
fetch_article.py, and writes content/articles/<date>-<slug>.md. The essay text
is cut out of the page exactly as published. Only PDR's own page furniture is
left out: link icons, the "Indexed under" sidebars, the further-reading and
shop boxes, and any "see also our book" note. The essay's images stay as
inline figures with PDR's captions; the first becomes the lead photo.
Footnotes, if any, follow the text under "Notes".

Only for essays whose end note says the text is CC BY-SA – the script stops
otherwise (book excerpts are often under copyright). Afterwards, fill in by
hand: summary, clue (cards show it instead of the title), share_question, photo_alt (look at the image), any
corrections, and the recall questions.
"""
import json, re, sys
from pathlib import Path
from urllib.parse import urlsplit, urlunsplit, parse_qsl, urlencode
from bs4 import BeautifulSoup, NavigableString

ROOT = Path(__file__).resolve().parents[2]
stem, category = sys.argv[1], sys.argv[2]
date, slug = stem[:10], stem[11:]
page = (ROOT / "content/fetched" / f"{stem}.page.html").read_text()
info = json.loads((ROOT / "content/fetched" / f"{stem}.json").read_text())
out = ROOT / "content/articles" / f"{stem}.md"
if out.exists():
    sys.exit(f"{out.relative_to(ROOT)} already exists – not overwriting")

soup = BeautifulSoup(page, "html.parser")
licence = soup.find("div", class_="essay-license")
if not licence or "creativecommons.org/licenses/by-sa" not in str(licence):
    sys.exit("no CC BY-SA licence note on this essay – it can't be republished")

one = lambda s: re.sub(r"\s+", " ", s).strip()
h1 = soup.select_one(".essay-header h1")
title = one(h1.select_one(".title").get_text(" ")) if h1.select_one(".title") else one(h1.get_text(" "))
if h1.select_one(".subtitle"):
    title += ": " + one(h1.select_one(".subtitle").get_text(" "))
author = one(soup.select_one(".essay-header .byline a").get_text(" "))
author_url = "https://publicdomainreview.org" + soup.select_one(".essay-header .byline a")["href"]
bio = soup.select_one(".essay-contributors p")
role = one(bio.get_text(" ")) if bio else ""
content = soup.select_one(".essay-body > .essay__content")


def plain_src(img):
    """CDN url without its size, plus the stored width and height."""
    url = img.get("data-src") or img["src"]
    parts = urlsplit(url)
    q = dict(parse_qsl(parts.query))
    rest = [(k, v) for k, v in parse_qsl(parts.query) if k not in ("width", "height")]
    return urlunsplit(parts._replace(query=urlencode(rest))), q.get("width"), q.get("height")


def clean(node):
    for junk in node.select("a.essay__anchor-link, .index-button, .floating-anchor, svg, .undownloaded-image"):
        junk.decompose()
    for a in node.find_all("a"):
        if a.get("href", "").startswith("/"):
            a["href"] = "https://publicdomainreview.org" + a["href"]
        for k in ("target", "class"):
            a.attrs.pop(k, None)
        a["rel"] = "noopener"
    for tag in node.find_all(True):
        if tag.name != "sup":
            tag.attrs.pop("class", None)
    return node


blocks, photo, dropped = [], None, []
for child in content.find_all("div", recursive=False):
    cls = child.get("class", [])
    if "essay__image" in cls:
        img = child.find("img")
        cap = child.select_one(".essay__image__caption")
        src, w, h = plain_src(img)
        cap_html = "".join(str(c) for c in clean(cap.p).contents).strip() if cap and cap.p else ""
        if photo is None:
            photo = {"src": src, "w": w, "h": h, "caption_html": cap_html}
            continue
        blocks.append(f'<figure class="inline">\n<img alt="" loading="lazy" src="{src}?width=754"/>\n'
                      f'<figcaption>\n<span class="caption">{cap_html}</span>\n</figcaption>\n</figure>')
    elif "essay__text-block" in cls:
        centre = child.select_one(".essay__center-content")
        if centre.select_one(".note-block"):
            dropped.append(one(centre.get_text(" ")))
            continue
        clean(centre)
        for el in centre.find_all(["p", "blockquote", "h2", "h3", "ul", "ol"]):
            if el.find_parent(["blockquote", "ul", "ol"]):
                continue  # kept whole with its parent
            if not one(el.get_text(" ")):
                continue
            blocks.append(str(el).strip())
    else:
        dropped.append(f"[{' '.join(cls)}] " + one(child.get_text(" "))[:120])

notes = soup.select_one(".essay__footnotes ol")
if notes:
    for a in notes.select("a.footnote-return"):
        a.decompose()
    clean(notes)
    blocks.append('<h2>Notes</h2>\n' + str(notes))

published = info.get("published", "")
if not published:
    d = soup.select_one(".essay-intro .date")
    if d:
        from datetime import datetime
        published = datetime.strptime(one(d.get_text()), "%B %d, %Y").date().isoformat()

fm = {
    "title": title, "slug": slug, "date": date, "category": category,
    "summary": "TODO – one or two sentences in our own words",
    "clue": "TODO – a vague clue for the cards, e.g. On a garden, a few seconds of footage and a man who vanished",
    "body_format": "html", "source": "The Public Domain Review",
    "source_url": "https://publicdomainreview.org/", "original_url": info["url"],
    "original_date": published, "author": author, "author_url": author_url,
    # PDR bylines are just the name; the bio is too long for ours
    "byline_html": f'<a href="{author_url}" rel="noopener">{author}</a>',
    "attribution_html": ('This essay was first published in <a href="https://publicdomainreview.org/" rel="noopener">'
                         'The Public Domain Review</a> and is shared under a <a href="https://creativecommons.org/licenses/by-sa/4.0/" '
                         'rel="noopener license">CC BY-SA 4.0</a> licence. Read the <a href="' + info["url"] + '" rel="noopener">original essay</a>.'),
}
if photo:
    caption = re.sub(r"\s*[—–-]\s*<a [^>]*>Source</a>\.?\s*$", "", photo["caption_html"])
    source = re.search(r'<a href="([^"]+)"[^>]*>Source</a>', photo["caption_html"])
    fm.update({"photo_src": photo["src"], "photo_size_param": "width",
               "photo_alt": "TODO – look at the image",
               "photo_caption": one(BeautifulSoup(caption, "html.parser").get_text(" ")),
               "photo_credit": "Source" if source else "", "photo_credit_url": source.group(1) if source else ""})
lines = ["---"] + [f"{k}: {v}" for k, v in fm.items() if v != ""] + ["---", ""]
out.write_text("\n".join(lines) + "\n\n".join(blocks) + "\n\n## Recall questions\n\nTODO\n")
words = len(re.findall(r"\b\w[\w’'-]*\b", re.sub(r"<figcaption.*?</figcaption>|<h2>Notes</h2>.*|<[^>]+>", " ",
                                                   "\n".join(blocks), flags=re.S)))
print(f"wrote {out.relative_to(ROOT)}: {title!r} by {author}, {len(blocks)} blocks, ~{words} words, photo={'yes' if photo else 'no'}")
for d in dropped:
    print("  left out:", d[:200])
