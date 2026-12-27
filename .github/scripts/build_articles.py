"""Build article pages from content/articles/*.md into articles/<slug>/index.html.

usage (from the repo root): python3 .github/scripts/build_articles.py

Source format: front matter between --- lines, the article in Markdown,
then "## Recall questions" (bold question, four "- " options, the right one
ending in ✅) and "## Sources". Same shape as the Notion article pages.
"""
import html, json, math, re
from datetime import date
from pathlib import Path

import build_tags

ROOT = Path(__file__).resolve().parents[2]
SITE = json.loads((ROOT / "site.json").read_text())
TEMPLATE = (ROOT / "templates/article.html").read_text()

# the daily puzzle alternates by Strivium number: odd Skyline, even Lamplight – keep in step with index.html
LAUNCH = date(2026, 11, 29)  # Strivium No. 1
ROTATION = ["skyline", "lamplight"]
ROTATION_FROM = date(2026, 12, 4)  # Lamplight joined on No. 6; every day before it was Skyline
WOOD_FROM = date(2026, 12, 20)  # Woodcut joined on No. 22: from then on Woodcut, Lamplight, Skyline, in turn
ROTATION3 = ["woodcut", "lamplight", "skyline"]
PUZZLES = {
    "skyline": {"puzzle_lede": "Today’s city is ready to build. No luck, just logic.",
                "puzzle_href": "../../skyline/?utm_source=article", "puzzle_go": "Play Skyline →"},
    "lamplight": {"puzzle_lede": "Today’s street is waiting to be lit. No luck, just logic.",
                  "puzzle_href": "../../lamplight/?utm_source=article", "puzzle_go": "Play Lamplight →"},
    "woodcut": {"puzzle_lede": "Today’s block is ready to carve. No luck, just logic.",
                "puzzle_href": "../../woodcut/?utm_source=article", "puzzle_go": "Play Woodcut →"},
}

# category label colour: (light mode, dark mode), matched to each icon
CAT_COLOURS = {
    "Nature": ("#4e7f3c", "#8cc276"), "History": ("#a86a3a", "#e0a878"),
    "Philosophy": ("#6e5596", "#b7a0dc"), "Places": ("#3f73b0", "#8fb7e6"),
    "People": ("#c9532f", "#ff9a78"), "Science": ("#94740c", "#e3c05a"),
    "Culture": ("#b95a78", "#f0a6bd"),
}


# library sources whose essays are offered before everything else; the rest of the library has no "source" in library.json
FIRST = ("Aeon", "The Public Domain Review", "SAPIENS")
# authors offered in that first group too, whatever the source (24 Dec 2026)
FIRST_AUTHORS = ("A. G. Gardiner",)
# essays with more words than this are marked "unoffered": never offered in Choose or Fill my time (Jacob, 26 Dec 2026: 2,500, up
# from 1,365). Their pages stay up, and Today still shows one on its day.
# "unoffered: true" in an essay's front matter does the same for a single essay, such as one that leans on old politics or a piece
# from The Conversation that isn't good enough (allowed again on 26 Dec 2026, but only the good ones)
# "season: christmas" keeps an essay to 1 December to 6 January there (assets/explore-pick.js, offerable)
MAX_OFFERED = 2500


def smart(text):
    """Straight quotes to curly, after HTML escaping."""
    text = re.sub(r'(^|[\s(\[—–-])"', r"\1“", text)
    text = text.replace('"', "”")
    text = re.sub(r"(^|[\s(\[—–-])'", r"\1‘", text)
    text = text.replace("'", "’")
    # keep numbers with their units on one line (5,000 K, 1,500 N)
    return re.sub(r"(\d) (N|K|kelvin|m|km|kg)\b", "\\1\u00a0\\2", text)


def inline(text):
    links = []
    def keep(m):
        links.append((m.group(1), m.group(2)))
        return f"\x00{len(links) - 1}\x00"
    text = re.sub(r"\[([^\]]+)\]\(([^)]+)\)", keep, text)
    text = smart(html.escape(text, quote=False))
    text = re.sub(r"\*\*(.+?)\*\*", r"<strong>\1</strong>", text)
    text = re.sub(r"(?<![\w*])\*(?!\s)(.+?)(?<!\s)\*(?![\w*])", r"<em>\1</em>", text)
    def put(m):
        label, url = links[int(m.group(1))]
        return f'<a href="{html.escape(url)}" rel="noopener">{smart(html.escape(label, quote=False))}</a>'
    return re.sub(r"\x00(\d+)\x00", put, text)


def wikimedia_thumb(src, width):
    """https://upload.wikimedia.org/wikipedia/commons/a/ab/Name.jpg -> its <width>px thumbnail."""
    head, name = src.split("?")[0].rsplit("/", 1)
    return f"{head.replace('/commons/', '/commons/thumb/', 1)}/{name}/{width}px-{name}"


def photo_size(path):
    from PIL import Image
    with Image.open(path) as im:
        return im.size


def blocks(md):
    return [b.strip() for b in re.split(r"\n\s*\n", md.strip()) if b.strip()]


def parse(path):
    raw = path.read_text()
    _, fm, rest = raw.split("---\n", 2)
    meta = dict(line.split(": ", 1) for line in fm.strip().splitlines())
    body, _, rest = rest.partition("## Recall questions")
    qpart, _, spart = rest.partition("## Sources")

    questions = []
    for b in blocks(qpart):
        if b.startswith("**"):
            questions.append({"q": re.sub(r"^\*\*\d+\.\s*|\*\*$", "", b), "opts": []})
        else:
            for line in b.splitlines():
                opt = line.lstrip("- ").strip()
                right = opt.endswith("✅")
                questions[-1]["opts"].append(opt.rstrip("✅ ").strip())
                if right:
                    questions[-1]["answer"] = len(questions[-1]["opts"]) - 1
    for q in questions:
        assert len(q["opts"]) == 4 and "answer" in q, f"bad question in {path}: {q['q']}"

    src_items, credit = [], ""
    for b in blocks(spart):
        if b.startswith("- "):
            src_items += [l[2:] for l in b.splitlines()]
        else:
            credit = b
    return meta, body, questions, src_items, credit


def short_byline(meta):
    """Names and institutions only, for the top of the page. The Conversation asks for both, "ideally in the byline";
    job titles go in the credit at the end. byline_short in the front matter overrides this."""
    if meta.get("byline_short"):
        return meta["byline_short"]
    full = meta.get("byline_html", "")
    people = re.findall(r'(<a href="https://theconversation\.com/profiles/[^"]*"[^>]*>[^<]+</a>).*?<em><a [^>]*>([^<]+)</a></em>', full)
    if not people:
        return full or f'<a href="{html.escape(meta["author_url"])}" rel="noopener">{html.escape(meta["author"])}</a>'
    groups = []  # authors next to each other at the same place share one institution
    for name, inst in people:
        if groups and groups[-1][1] == inst:
            groups[-1][0].append(name)
        else:
            groups.append(([name], inst))
    join = lambda xs, sep: xs[0] if len(xs) == 1 else sep.join(xs[:-1]) + " and " + xs[-1]
    parts = [f'{join(names, ", ")}, <span class="inst">{inst}</span>' for names, inst in groups]
    line = parts[0] if len(parts) == 1 else "; ".join(parts[:-1]) + "; and " + parts[-1]
    if len(people) > 3:
        # a long author list folds away behind its first name
        first, inst = people[0]
        return (f'<span class="few">{first}, <span class="inst">{inst}</span>, and '
                f'<button type="button" class="more-authors" onclick="this.closest(\'.byline\').classList.add(\'all\')">{len(people) - 1} others</button></span>'
                f'<span class="every">{line}</span>')
    return line


def modernise(slug, body):
    """Help with reading an essay (Jacob, 23 Dec 2026). content/modern/<slug>.json can list "words", which any essay can have:
    ["some [hard word] in its sentence", "meaning"] pairs, shown instead of the dictionary's when the reader looks that word up
    (assets/words.js; nothing marks them on the page: Jacob, 25 Dec 2026); and "breaks", the words that start
    each new paragraph in the "Modernised" view, for out-of-copyright texts only, as other licences forbid edits.
    "headings" (["first words of the section", "Heading"] pairs, out-of-copyright texts only) are our own, and show
    only in the "Modernised" view (Jacob, 23 Dec 2026: the original stays as it was).
    Only marks are added here, never words (assets/older.js does the rest of the "Modernised" view)."""
    path = ROOT / "content/modern" / f"{slug}.json"
    if not path.exists():
        return body, False
    data, marks = json.loads(path.read_text()), []
    def find(phrase):
        assert body.count(phrase) == 1, f"{path.name}: found {body.count(phrase)} times, not once: {phrase}"
        return body.index(phrase)
    headed = {find(start): text for start, text in data.get("headings", [])}
    for at, text in headed.items():
        marks.append((at, 0, f'<span class="brk" data-head="{html.escape(text)}"></span>'))
    for start in data.get("breaks", []):
        if find(start) not in headed:
            marks.append((find(start), 0, '<span class="brk"></span>'))
    for phrase, meaning in data["words"]:
        before, word, after = re.fullmatch(r"(.*)\[(.+)\](.*)", phrase).groups()
        at = find(before + word + after) + len(before)
        marks += [(at, 1, f'<span class="old" data-means="{html.escape(meaning)}">'), (at + len(word), -1, "</span>")]
    out = body
    for at, _, tag in sorted(marks, reverse=True):
        out = out[:at] + tag + out[at:]
    return out, bool(headed or data.get("breaks"))


def render(meta, body, questions, src_items, credit):
    # Explore library pieces (content/library) have no Daily date: they're never in Daily, the email or the archive
    library = not meta.get("date")
    d = date.fromisoformat(meta.get("date") or meta["original_date"])
    words = len(re.findall(r"\b\w[\w’'-]*\b", re.sub(r"^#+ .*$", "", body, flags=re.M)))
    body_html, modern = [], False
    if meta.get("body_format") == "html":
        # republished work: used as published – only typo and house-style fixes
        # allowed (recorded in the front matter's corrections: line)
        marked, modern = modernise(meta["slug"], body)
        assert "public domain" in str(meta).lower() or 'class="brk"' not in marked, f"{meta['slug']}: breaks and headings are for out-of-copyright texts"
        body_html.append(marked.strip())
        words = len(re.findall(r"\b\w[\w’'-]*\b", re.sub(r"<figcaption.*?</figcaption>|<[^>]+>", " ", body, flags=re.S)))
    else:
        for b in blocks(body):
            if b.startswith("## "):
                body_html.append(f"<h2>{inline(b[3:])}</h2>")
            else:
                body_html.append(f"<p>{inline(' '.join(b.splitlines()))}</p>")

    q_html = []
    for i, q in enumerate(questions):
        opts = "\n".join(
            f'      <button class="opt" type="button"><span class="l">{"ABCD"[j]}</span><span>{inline(o)}</span></button>'
            for j, o in enumerate(q["opts"]))
        q_html.append(f'  <div class="q">\n    <p>{i + 1}. {inline(q["q"])}</p>\n'
                      f'    <div class="opts">\n{opts}\n    </div>\n    <div class="verdict" aria-live="polite"></div>\n  </div>')

    sources = "  <ul>\n" + "\n".join(f"    <li>{inline(s)}</li>" for s in src_items) + "\n  </ul>"
    if credit:
        sources += f'\n  <p class="credit">{inline(credit.strip("*"))}</p>'
    sources_section = ('<section class="sources" aria-labelledby="src-h">\n  <h2 id="src-h">Sources</h2>\n'
                       + sources + '\n</section>') if src_items else ""

    d_orig = date.fromisoformat(meta["original_date"]) if meta.get("original_date") else None
    e = lambda k: html.escape(meta[k])
    read = f'{max(1, math.ceil(words / 230))} min read'
    if meta.get("source"):
        byline = (meta["byline_html"] if meta.get("byline_html") else
                  f'<a href="{e("author_url")}" rel="noopener">{e("author")}</a>, {e("author_role")}')
        # the top of the page shows only names and institutions (Jacob, 14 Dec 2026: the old header was too busy);
        # job titles, the source and the original date move to the credit at the end
        meta_html = f'    <div class="byline">By {short_byline(meta)}</div>'
        if meta.get("notice_html"):
            # licences that want a notice before the text (PDR's CC BY-SA)
            meta_html += f'\n    <p class="notice">{meta["notice_html"]}</p>'
        first = f'First published on {d_orig.day} {d_orig:%B %Y}. ' if d_orig else ""
        about = f'By {byline}. ' if short_byline(meta) != byline else ""
        if meta.get("attribution_html"):
            # publishers with their own licence wording (PDR's CC BY-SA, Knowable, public domain)
            attribution = f'  <p class="attribution">{about}{meta["attribution_html"]}</p>'
        else:
            attribution = (f'  <p class="attribution">{about}{first}This article is republished from <a href="{e("source_url")}" rel="noopener">{e("source")}</a> '
                           f'under a Creative Commons license. Read the <a href="{e("original_url")}" rel="noopener">original article</a>.'
                           + (f'<img src="{e("counter")}" alt="{e("source")}" width="1" height="1" referrerpolicy="no-referrer-when-downgrade">' if meta.get("counter") else "")
                           + '</p>')
    else:
        meta_html = ""
        attribution = ""

    cat = meta["category"]
    url = f'{SITE["url"]}articles/{meta["slug"]}/'
    if meta.get("photo_src"):
        # hotlinked from the original publisher, as their republish code does
        src = meta["photo_src"]
        sep = "&" if "?" in src else "?"
        wp = meta.get("photo_size_param", "w")  # the image CDN's width parameter (PDR's uses "width")
        w1, w2 = f"{src}{sep}{wp}=754", f"{src}{sep}{wp}=1508" + ("&q=30" if wp == "w" else "")
        og_src, d1, d2 = f"{src}{sep}{wp}=1200", 754, 1508
        if "upload.wikimedia.org/wikipedia/commons/" in src:
            # Wikimedia Commons: hotlink its standard thumbnail widths
            w1, w2, og_src = (wikimedia_thumb(src, n) for n in (960, 1920, 1280))
            d1, d2 = 960, 1920
            if int(meta.get("photo_w", 1921)) <= 1920:
                # Commons makes no thumbnail wider than the original, so use the original itself
                w2, d2 = src, int(meta["photo_w"])
        dims = (meta.get("photo_w"), meta.get("photo_h"))
        w, h = (754, round(754 * int(dims[1]) / int(dims[0]))) if all(dims) else (None, None)
        size_attr = f' width="{w}" height="{h}"' if w else ""
        esc = lambda k: html.escape(smart(meta[k])) if meta.get(k) else ""
        credit = esc("photo_credit")
        if meta.get("photo_credit_url"):
            credit = f'<a href="{html.escape(meta["photo_credit_url"])}" rel="noopener">{credit}</a>'
        if meta.get("photo_licence"):
            credit += f', <a href="{html.escape(meta["photo_licence_url"])}" rel="noopener license">{esc("photo_licence")}</a>'
        lead = f"""  <figure class="photo">
    <img src="{html.escape(w1)}" srcset="{html.escape(w1)} {d1}w, {html.escape(w2)} {d2}w" sizes="(min-width: 860px) 756px, 100vw"{size_attr} alt="{esc('photo_alt')}" fetchpriority="high">
    <figcaption>{esc('photo_caption')} <span class="credit">{credit}</span></figcaption>
  </figure>"""
        og = {"og_image": og_src, "og_w": 1200 if w else "", "og_h": round(1200 * h / w) if w else "",
              "og_alt": esc("photo_alt"), "twitter_card": "summary_large_image"}
    elif meta.get("photo"):
        # web copies made from assets/source/photos by assets/tools/make_article_photo.py
        base = f'assets/photos/articles/{meta["photo"]}'
        w, h = photo_size(ROOT / f"{base}-680.jpg")
        esc = lambda k: html.escape(smart(meta[k]))
        lead = f"""  <figure class="photo">
    <picture>
      <source type="image/webp" srcset="../../{base}-680.webp 680w, ../../{base}-1360.webp 1360w" sizes="(min-width: 860px) 756px, 100vw">
      <img src="../../{base}-680.jpg" srcset="../../{base}-680.jpg 680w, ../../{base}-1360.jpg 1360w" sizes="(min-width: 860px) 756px, 100vw" width="{w}" height="{h}" alt="{esc('photo_alt')}" fetchpriority="high">
    </picture>
    <figcaption>{esc('photo_caption')} <span class="credit">Photo: <a href="{html.escape(meta['photo_source'])}" rel="noopener">{esc('photo_credit')}</a>, <a href="{html.escape(meta['photo_licence_url'])}" rel="noopener license">{esc('photo_licence')}</a></span></figcaption>
  </figure>"""
        bw, bh = photo_size(ROOT / f"{base}-1360.jpg")
        og = {"og_image": f'{SITE["url"]}{base}-1360.jpg', "og_w": bw, "og_h": bh,
              "og_alt": esc("photo_alt"), "twitter_card": "summary_large_image"}
    else:
        lead = '  <hr class="rule">'
        og = {"og_image": f'{SITE["url"]}assets/icons/categories/{cat.lower()}-512.png', "og_w": 512,
              "og_h": 512, "og_alt": f"{cat} icon", "twitter_card": "summary"}
    if library:
        next_section = """<section class="box next">
  <h2>Got more time?</h2>
  <p class="lede" style="margin:0">Pick an article, a puzzle or a poem – whatever suits the time you have.</p>
  <a class="btn" href="/">Choose what’s next →</a>
</section>"""
    else:
        p = PUZZLES["skyline" if d < ROTATION_FROM else ROTATION3[(d - WOOD_FROM).days % 3] if d >= WOOD_FROM
                    else ROTATION[(d - LAUNCH).days % len(ROTATION)]]
        next_section = f"""<section class="box next">
  <h2>Now for the puzzle</h2>
  <p class="lede" style="margin:0">{p["puzzle_lede"]}</p>
  <a class="btn" href="{p["puzzle_href"]}">{p["puzzle_go"]}</a>
</section>"""
    # a short note in our own words before an older text: who wrote it, when, and why it's worth reading now
    intro = f'\n  <div class="intro">{meta["intro_html"]}</div>' if meta.get("intro_html") else ""
    light, dark = CAT_COLOURS[cat]
    values = {**og, "lead": lead, "meta": meta_html, "attribution": attribution,
        "sources_section": sources_section, "title_class": ' class="long"' if len(meta["title"]) > 60 or max(map(len, meta["title"].split())) > 12 else "",
        "title": inline(meta["title"]), "summary": html.escape(smart(meta["summary"])),
        "site_name": html.escape(SITE["name"]), "site_url": SITE["url"], "url": url,
        # some licences (Knowable's) ask that the canonical link points at the original
        "canonical": html.escape(meta.get("canonical", url)),
        "root": "../../", "date": d.isoformat(), "next_section": next_section, "intro": intro,
        "older": '\n<script src="/assets/older.js?v=5"></script>' if modern else "",
        "category": cat, "cat_slug": cat.lower(), "cat_colour": f"light-dark({light},{dark})",
        "read_mins": max(1, math.ceil(words / 230)), "words": words, "body": "\n".join(body_html),
        "questions": "\n".join(q_html),
        "goat_json": json.dumps(SITE.get("goatcounter", "")),
        "key_json": json.dumps(f'recall:{meta["slug"]}'),
        "answers_json": json.dumps([q["answer"] for q in questions]),
    }
    out = re.sub(r"\{\{(\w+)\}\}", lambda m: str(values[m.group(1)]), TEMPLATE)
    if not questions:
        # no-questions article (Sundays): keep only the thumbs, shown straight away
        def no_questions(m):
            sec = m.group(0).replace('aria-labelledby="recall-h"', 'aria-label="Rate this article"')
            sec = re.sub(r'\s*<h2 id="recall-h">.*?</h2>', "", sec)
            sec = re.sub(r'\s*<div class="score".*?</div>', "", sec)
            return sec.replace('<div class="rate" id="rate" hidden>', '<div class="rate" id="rate" style="margin-top:0">')
        out = re.sub(r'<section class="box" id="recall".*?</section>', no_questions, out, flags=re.S)
    return out, words


if __name__ == "__main__":
  # content/articles -> the Daily list (articles/index.json); content/library -> Explore's library (articles/library.json),
  # older pieces that are never in Daily but top up Explore once a reader has read the Daily back issues (Jacob, 15 Dec 2026)
  for folder, out in (("articles", "index.json"), ("library", "library.json")):
    manifest = []
    for path in sorted((ROOT / "content" / folder).glob("*.md")):
        meta, *parts = parse(path)
        page, words = render(meta, *parts)
        manifest.append({**({"date": meta["date"]} if folder == "articles" else {"library": True}), "slug": meta["slug"], "title": meta["title"],
                         "category": meta["category"], "cat_slug": meta["category"].lower(),
                         "author": meta.get("author", ""), "read_mins": max(1, math.ceil(words / 230)),
                         "words": words,  # Explore estimates reading time from each reader's own words-per-minute
                         "questions": len(parts[1]),
                         # Explore offers the short modern essays (FIRST) first (Jacob, 23 Dec 2026)
                         **({"source": meta["source"]} if folder == "library" and (meta.get("source") in FIRST or meta.get("author") in FIRST_AUTHORS) else {}),
                         **({"unoffered": True} if words > MAX_OFFERED or meta.get("unoffered") else {}),
                         # one of about 20 essays that Choose and Fill my time bring up more often (Jacob, 26 Dec 2026)
                         **({"favourite": True} if meta.get("favourite") else {}),
                         **({"season": meta["season"]} if meta.get("season") else {}),
                         # one hooky question from the article, shown on the share card (falls back to the title)
                         **({"share_q": meta["share_question"]} if meta.get("share_question") else {})})
        dest = ROOT / "articles" / meta["slug"] / "index.html"
        dest.parent.mkdir(parents=True, exist_ok=True)
        dest.write_text(page)
        print(f"{dest.relative_to(ROOT)}  ({words} words, {len(parts[1])} questions)")
    # index.json is read by the home page, puzzles and email for "Today's read"; library.json only by Explore and Settings
    (ROOT / "articles" / out).write_text(json.dumps(manifest, ensure_ascii=False, indent=1) + "\n")
    print(f"articles/{out}  ({len(manifest)} articles)")
  # themes for Fill my time (content/tags/*.tsv -> articles/tags.json); names any new essay without tags
  build_tags.build()
