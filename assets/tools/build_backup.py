#!/usr/bin/env python3
"""Adds the full English Wiktionary to assets/dictionary/, as the backup when the Simple English one has nothing that fits (Jacob, 30 Dec 2026).

    curl -s https://kaikki.org/dictionary/English/kaikki.org-dictionary-English.jsonl.gz | gunzip | python3 assets/tools/build_backup.py

Run it after build_dictionary.py and build_simple.py. The data is kaikki.org's copy of en.wiktionary.org, CC BY-SA 4.0: credited on
/dictionary/, and our cut-down copy is under the same licence. It is a 500 MB download, and takes a few minutes.

Each file gets "b", the same shape as "s" (build_simple.py). Only for words that are in the other dictionaries or in an essay or a
poem, and without meanings that are long, very technical, rude, or in stiff old wording: Jacob wants modern English.
"""
import collections, html, json, re, sys

from build_dictionary import OUT, ROOT, shard
from build_simple import PARTS

EACH, ALL = 14, 36  # most meanings for one part of speech, and for one word
TAGS = {"vulgar", "slur", "offensive", "derogatory", "ethnic", "Internet", "misspelling", "nonstandard", "no-gloss", "surname", "eye-dialect"}
TOPICS = {"mathematics", "computing", "programming", "video-games", "cryptocurrencies", "algebra", "chemistry", "organic-chemistry", "topology", "gaming", "wrestling",
          "cricket", "baseball", "golf", "poker", "card-games", "heraldry", "numismatics", "vulgarities"}
STIFF = re.compile(r"\b(?:betake|thereof|therein|thereto|whereof|wherein|whereby|whereto|thither|hither|whither|aforesaid|preternatural\w*|nigh|viz|superscribe|"
                   r"apprehension|appertain\w*|betoken\w*|besprinkle|draw nigh|render obscure|make suit|vouchsafe\w*|hath|doth|thou|invest(?:ed)? with|"
                   r"infuse|bereft|embodied in flesh|excluding the capital|constrain\w*|beget|partake|suffer(?:ing)? to|whilst|unto|upon which|in which sense)\b", re.I)
POINTER = re.compile(r"^(?:alternative|obsolete|archaic|dated|misspelling|synonym|plural|past|present|simple|comparative|superlative|initialism|abbreviation|acronym|ellipsis|clipping|"
                     r"short for|eye dialect|nonstandard|a surname|a male|a female|used other than|see |senses? )\b", re.I)


def tidy(text):
    t = html.unescape(" ".join(text.split())).replace("'", "’")
    t = re.sub(r"\s*\[[^\]]*\]", "", t).strip(" ;,:")
    if len(t) > 130 and ";" in t:  # the first of several ways of saying it
        t = t.split(";")[0].rstrip()
    return re.sub(r"\.$", "", t)


def corpus():
    found = set()
    for p in (ROOT / "articles").glob("*/index.html"):
        found |= set(re.findall(r"[^\W\d_]+(?:-[^\W\d_]+)*", re.sub(r"<[^>]+>", " ", html.unescape(p.read_text())).lower()))
    return found | set(re.findall(r"[^\W\d_]+(?:-[^\W\d_]+)*", (ROOT / "poems/poems.json").read_text().lower()))


def main():
    big = set(re.search(r"const BIG='([^']*)'", (ROOT / "assets/words.js").read_text())[1].split())
    files = {p.stem: json.loads(p.read_text()) for p in OUT.glob("*.json")}
    wanted = corpus() | {w for d in files.values() for k in ("w", "s") for w in d.get(k, {})}
    words = collections.defaultdict(list)
    left = collections.Counter()
    for line in sys.stdin.buffer:
        e = json.loads(line)
        word, part = e.get("word", ""), PARTS.get(e.get("pos"))
        low = word.lower().replace("’", "'")
        if not part or e["pos"] == "name" or low not in wanted or word != word.lower() or " " in word:
            continue
        for s in e.get("senses", []):
            if s.get("form_of") or s.get("alt_of") or not s.get("glosses"):
                continue
            t = tidy(s["glosses"][-1])
            tags = set(s.get("tags", []))
            why = ("rude" if tags & TAGS else "technical" if set(s.get("topics", [])) & TOPICS else "pointer" if POINTER.search(t) or len(t) < 3
                   else "long" if len(t) > 130 else "stiff" if STIFF.search(t) else "")
            if why:
                left[why] += 1
                continue
            g = next((g for g in words[low] if g[0] == part), None)
            if not g:
                words[low].append(g := [part, 0, 0])
            if len(g) < 3 + EACH and t not in g:
                g.append(t)
    for d in files.values():
        d["b"] = {}
    n = 0
    for w in sorted(words):
        groups = [g for g in words[w] if len(g) > 3]
        room = ALL
        for g in groups:
            del g[3 + max(room, 0):]
            room -= len(g) - 3
        groups = [g for g in groups if len(g) > 3]
        if groups:
            n += 1
            files.setdefault(shard(w, big), {"w": {}, "f": {}, "s": {}}).setdefault("b", {})[w] = groups
    for name, d in files.items():
        (OUT / f"{name}.json").write_text(json.dumps(d, ensure_ascii=False, separators=(",", ":")))
    print(n, "words; left out:", dict(left))


if __name__ == "__main__":
    main()
