#!/usr/bin/env python3
"""Adds the Simple English Wiktionary to assets/dictionary/ (Jacob, 30 Dec 2026: modern wording only).

    python3 assets/tools/build_simple.py <raw-wiktextract-data.jsonl.gz>

Run it after build_dictionary.py, which writes the same files afresh. The data is kaikki.org/simplewiktionary/rawdata.html, made from
simple.wiktionary.org, CC BY-SA 4.0: credited on /dictionary/, and our cut-down copy is under the same licence.

Each file gets "s": {"abreast": [[part of speech, 0, capitalised form or 0, meaning, meaning...], ...]}, the shape build_dictionary.py
explains. Left out: phrases, bare pointers ("the plural of ox"), unfinished entries, and anything too long to read at a glance.
"""
import collections, gzip, json, re, sys

from build_dictionary import OUT, ROOT, shard

PARTS = {"noun": "n", "name": "n", "verb": "v", "adj": "a", "adv": "r", "prep": "p", "conj": "c", "pron": "o", "intj": "i", "det": "d"}
FORM = r"plural|singular|past|present|third|simple|superlative|comparative|possessive|gerund|participle|positive|contraction|abbreviation|short"
POINTER = re.compile(rf"^\W*(?:(?:the|a|an|is|it is|this is) )*(?:{FORM})\b[^.;]{{0,60}}\b(?:of|for|form|tense|participle)\b"
                     r"|^(?:an? |the )?(?:alternative|another|other|different|american|british|us|uk|old|archaic|obsolete)\b[^.;]{0,30}\b(?:spelling|form|word|way)\b"
                     r"|^(?:see|same as|synonym of|misspelling)\b", re.I)
BROKEN = re.compile(r"needs someone to add|\{\{|\}\}|\[\[|\]\]|<|https?:|^\W|\bsenses? \d|\bdefinition\b.*\b(?:add|missing|needed)\b")


def tidy(text):
    t = re.sub(r"[ .]+\.$", ".", " ".join(text.split()).replace("'", "’"))
    while len(t) > 200 and ". " in t:  # an extra sentence or two of detail
        t = t.rsplit(". ", 1)[0] + "."
    return t


def main():
    words = collections.defaultdict(list)
    left = collections.Counter()
    for line in gzip.open(sys.argv[1], "rt", encoding="utf-8"):
        e = json.loads(line)
        word, part = e.get("word", ""), PARTS.get(e.get("pos"))
        if e.get("lang_code") != "en" or not part or not re.fullmatch(r"[^\W\d_][^\W\d_'’-]*(?:['’-][^\W\d_]+)*", word):
            continue
        low, cap = word.lower().replace("’", "'"), word if word != word.lower() else 0
        found = []
        for s in e.get("senses", []):
            t = tidy((s.get("glosses") or [""])[-1])
            why = "short" if len(t) < 4 else "long" if len(t) > 240 else "pointer" if POINTER.search(t) else "broken" if BROKEN.search(t) else ""
            if why:
                left[why] += 1
            elif t not in found:
                found.append(t)
        if not found:
            continue
        same = next((g for g in words[low] if g[0] == part and g[2] == cap), None)
        if same:
            same.extend(t for t in found if t not in same)
        else:
            words[low].append([part, 0, cap, *found])
    big = set(re.search(r"const BIG='([^']*)'", (ROOT / "assets/words.js").read_text())[1].split())
    files = collections.defaultdict(dict)
    for w in sorted(words):
        if words[w]:
            files[shard(w, big)][w] = [g[:11] for g in words[w]]
    for name in {p.stem for p in OUT.glob("*.json")} | set(files):
        path = OUT / f"{name}.json"
        data = json.loads(path.read_text()) if path.exists() else {"w": {}, "f": {}}
        data["s"] = files.get(name, {})
        path.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")))
    print(sum(map(len, files.values())), "words; left out:", dict(left))


if __name__ == "__main__":
    main()
