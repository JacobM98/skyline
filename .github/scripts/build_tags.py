"""Build articles/tags.json from content/tags/*.tsv: the themes behind themed Fill my time sessions (assets/fill.js).

usage (from the repo root): python3 .github/scripts/build_tags.py   (build_articles.py runs it too)

essays.tsv     slug <tab> themes, comma-separated: general themes the whole piece is about (Jacob, 24 Dec 2026), never
               something merely mentioned in it
glimpses.tsv   poem <tab> slug <tab> themes, and painting <tab> gallery/work <tab> themes
words.tsv      theme <tab> Woodcut words for it: six different letters, each word an anagram of another word, no names

Anything offered without tags still comes up in Choose and in ordinary sessions, but never in a themed one, so it's listed here.
"""
import collections, json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
TAGS = ROOT / "content/tags"


def rows(name):
    return [l.split("\t") for l in (TAGS / name).read_text().splitlines() if l.strip()]


def split(s):
    return [t.strip() for t in s.split(",") if t.strip()]


def build():
    load = lambda p: json.loads((ROOT / p).read_text())
    offered = {a["slug"] for f in ("index", "library") for a in load(f"articles/{f}.json") if not a.get("unoffered")}
    poems = [p["slug"] for p in load("poems/poems.json")["poems"]]
    galleries = {g["slug"]: [f'{g["slug"]}/{w["slug"]}' for w in g["works"]] for g in load("paintings/paintings.json")["galleries"]}
    essay = {r[0]: split(r[1]) for r in rows("essays.tsv")}
    glimpse = {(r[0], r[1]): split(r[2]) for r in rows("glimpses.tsv")}
    words = {r[0]: split(r[1]) for r in rows("words.tsv")}
    themes = sorted({t for v in [*essay.values(), *glimpse.values()] for t in v})
    for t, ws in words.items():
        assert t in themes, f"words.tsv: no essay, poem or painting has the theme {t!r}"
        for w in ws:
            assert len(w) == 6 == len(set(w)), f"words.tsv: {w!r} needs six different letters"
    at = {t: i for i, t in enumerate(themes)}
    ids = lambda ts: sorted({at[t] for t in ts})
    # a gallery is four paintings by one painter: it belongs to a theme when at least two of them do
    def gallery(works):
        n = collections.Counter(t for w in works for t in set(glimpse.get(("painting", w), [])))
        return ids(t for t, k in n.items() if k >= 2)
    out = {"themes": themes,
           "articles": {s: ids(essay[s]) for s in sorted(offered) if s in essay},
           "poems": {s: ids(glimpse[("poem", s)]) for s in poems if ("poem", s) in glimpse},
           "galleries": {s: g for s, ws in galleries.items() if (g := gallery(ws))},
           "words": {at[t]: ws for t, ws in words.items()}}
    (ROOT / "articles/tags.json").write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")) + "\n")
    print(f"articles/tags.json  ({len(themes)} themes)")
    missing = sorted(offered - essay.keys()) + [f"poem {s}" for s in poems if ("poem", s) not in glimpse] + \
        [f"painting {w}" for ws in galleries.values() for w in ws if ("painting", w) not in glimpse]
    if missing:
        print("NO TAGS (add a line in content/tags):", ", ".join(missing))


if __name__ == "__main__":
    build()
