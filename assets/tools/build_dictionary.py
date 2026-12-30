#!/usr/bin/env python3
"""Builds assets/dictionary/: the meanings readers see when they select a word in an essay or a poem (assets/words.js)
when there's no exact one and the Simple English Wiktionary hasn't got the word. Run build_simple.py after it, to put that one back.

    python3 assets/tools/build_dictionary.py <english-wordnet json folder> <webster .txt> <wordnet 3.1 dict folder>

Sources, all free to reuse (credited on /dictionary/):
  - Open English WordNet 2025 (CC BY 4.0), the main one:
    github.com/globalwordnet/english-wordnet/releases, english-wordnet-2025-json.zip
  - Webster's Unabridged Dictionary, 1913 (out of copyright), for words WordNet hasn't got: old words like "betwixt" and
    small ones like "whence". gutenberg.org/ebooks/29765, plain text
  - Princeton WordNet 3.1 (free licence; npm package wordnet-db), for names of people and places, which the newer one dropped,
    and for how common each meaning is, so the usual one comes first

One file per first two letters (three for the prefixes in BIG in assets/words.js), so looking a word up loads only a few kilobytes:
  {"w": {"betwixt": [[part of speech, how common, capitalised form or 0, meaning, meaning...], ...]},
   "f": {"ran": [["run", "v"]]}}      irregular forms; regular endings are worked out in words.js
"""
import collections, glob, json, pathlib, re, sys, unicodedata

ROOT = pathlib.Path(__file__).resolve().parents[2]
OUT = ROOT / "assets/dictionary"
MOST = 8  # meanings kept per part of speech
# small words, and old forms of them, in our own words: WordNet leaves them out, or knows them only as something else ("in" the inch)
OURS = """
a|c|one, or any one
an|c|one, or any one
the|c|used before a particular person or thing
and|c|as well as; also
or|c|used between choices
nor|c|and not
but|c|yet; however|except
if|c|supposing that|whether
in|p|inside; during
on|p|resting on top of; about
at|p|used for a place, a time or a target
by|p|next to|through the action of|no later than
to|p|towards; as far as
of|p|belonging to; made from; about
off|p|away from; no longer on
for|p|meant to help or go to|because of|during
for|c|because
from|p|starting at; out of
with|p|together with; using
who|o|which person
whom|o|which person
whose|o|belonging to whom
what|o|which thing
which|o|what one
when|r|at what time
where|r|in or to what place
why|r|for what reason
how|r|in what way
he|o|the man or boy already mentioned
him|o|the man or boy already mentioned
his|o|belonging to him
she|o|the woman or girl already mentioned
her|o|the woman or girl already mentioned, or belonging to her
hers|o|belonging to her
it|o|the thing already mentioned
its|o|belonging to it
i|o|the person speaking or writing
me|o|the person speaking or writing
my|o|belonging to me
we|o|the speaker and others
us|o|the speaker and others
our|o|belonging to us
ours|o|belonging to us
you|o|the person or people spoken to
your|o|belonging to you
yours|o|belonging to you
they|o|the people or things already mentioned
them|o|the people or things already mentioned
their|o|belonging to them
theirs|o|belonging to them
this|o|the one here
that|o|the one there, or the one already mentioned
these|o|the ones here
those|o|the ones there
as|c|in the same way that|because|while
than|c|used to compare two things
so|r|to such a degree|for that reason
no|r|not any; the opposite of yes
not|r|used to make something negative
such|a|of that kind; so great
some|a|an amount or number of
any|a|one or some, no matter which
all|a|every one of; the whole of
into|p|to the inside of
onto|p|to a place on top of
upon|p|on
while|c|during the time that|although
whilst|c|while
though|c|although; even so
although|c|even if; in spite of the fact that
because|c|for the reason that
until|p|up to the time that
till|p|until
unless|c|except if
whether|c|if; used between two possibilities
can|v|is able to
could|v|was able to; might
may|v|is allowed to; will perhaps
might|v|will perhaps
must|v|has to
shall|v|will
should|v|ought to
would|v|was willing to; used for what is imagined
ere|c|before
unto|p|to
thou|o|you (one person)
thee|o|you (one person)
thy|o|your
thine|o|yours; your
ye|o|you (more than one person)
hath|v|has
hast|v|have (used with “thou”)
doth|v|does
dost|v|do (used with “thou”)
shalt|v|shall (used with “thou”)
wilt|v|will (used with “thou”)
canst|v|can (used with “thou”)
didst|v|did (used with “thou”)
hadst|v|had (used with “thou”)
quoth|v|said
methinks|v|it seems to me
wherefore|r|why; for which reason
whence|r|from where
whither|r|to where
thence|r|from there
hence|r|for this reason; from now, or from here
lest|c|for fear that; in case
albeit|c|although
save|p|except
nay|r|no; or rather
yea|r|yes; indeed
prithee|i|please (short for “I pray thee”)
'tis|v|it is
'twas|v|it was
tis|v|it is
twas|v|it was
etc|r|and other things of the same kind
eg|r|for example
e.g|r|for example
ie|r|that is; in other words
i.e|r|that is; in other words
circa|p|about; used before a date
others|o|other people or things
yourselves|o|you, the people spoken to
"""
# whose dictionary entries are other words, or never what's meant in a sentence; the rest keep theirs below ours
ALONE = set("""a an the and or nor but if in on at by to of for from with who what he him his she her it i me my we us our as than so no
not such some any all must may might can could shall should would thou thee ye while till why how when where am""".split())
KEEP = {"might": "n", "can": "n", "must": "n", "till": "v", "while": "v"}


def shard(word, big):
    a = unicodedata.normalize("NFD", word.lower()).replace("æ", "ae").replace("œ", "oe")
    a = re.sub(r"[^a-z]", "", a)
    return (a[:3] if a[:2] in big else a[:2]) or "0"


def wordnet(folder, princeton):
    index = f"{princeton}/index.sense"
    rank, common = {}, collections.Counter()
    for line in open(index, encoding="utf-8"):
        key, _, number, count = line.split()
        rank[key] = int(number)
        lemma, rest = key.split("%")
        common[lemma, {"1": "n", "2": "v", "3": "a", "4": "r", "5": "a"}[rest[0]]] += int(count)
    meaning = {}
    for f in glob.glob(f"{folder}/**/*.json", recursive=True):
        if re.search(r"/(noun|verb|adj|adv)\.", f):
            for k, v in json.load(open(f)).items():
                meaning[k] = re.sub(r"; (?:entity, singular|quantifier),.*$", "", v["definition"][0])
    words, forms = collections.defaultdict(list), collections.defaultdict(list)
    for f in glob.glob(f"{folder}/**/entries-*.json", recursive=True):
        for word, entry in json.load(open(f)).items():
            if " " in word:
                continue
            low = word.lower()
            for part, e in entry.items():
                p = {"s": "a"}.get(part[0], part[0])
                senses = sorted(enumerate(e["sense"]), key=lambda s: (rank.get(s[1]["id"], 99), s[0]))
                texts = list(dict.fromkeys(meaning[s["synset"]] for _, s in senses))[:MOST]
                if low not in ALONE or p == KEEP.get(low):
                    words[low].append([p, common[low, p], word if word != low else 0, *texts])
                for form in e.get("form", []):
                    if " " not in form and form.lower() != low and [low, p] not in forms[form.lower()]:
                        forms[form.lower()].append([low, p])
    # names: "Plato", "England", and "Mercury" the god beside mercury the metal
    names, order = collections.defaultdict(list), {}
    for line in open(f"{princeton}/index.noun", encoding="utf-8"):
        order[line.split(" ")[0]] = re.findall(r"\b\d{8}\b", line)
    for line in open(f"{princeton}/data.noun", encoding="utf-8"):
        if line.startswith(" "):
            continue
        data, _, gloss = line.partition(" | ")
        bits = data.split()
        for name in bits[4 : 4 + 2 * int(bits[3], 16) : 2]:
            low = name.lower()
            if "_" in name or name == low or low in ALONE and low != "may":
                continue
            if not any(g[0] == "n" and g[2] for g in words.get(low, [])):
                names[low, name].append((order[low].index(bits[0]), re.split(r'; "', gloss.strip())[0]))
    for (low, name), found in names.items():
        words[low].append(["n", common[low, "n"], name, *dict.fromkeys(t for _, t in sorted(found))][: MOST + 3])
    return words, forms


PARTS = [(r"v\. ?[ti]|v\.|imp|p\. p", "v"), (r"n\.|pl\.", "n"), (r"a\.|adj|p\. a", "a"), (r"adv", "r"), (r"prep", "p"), (r"conj", "c"),
         (r"pron", "o"), (r"interj", "i")]


def tidy(text):
    """Webster's meaning without its labels, quotations and examples, cut to something short enough to read at a glance."""
    t = " ".join(text.split())
    t = re.sub(r"\[[^\]]*\]|\{|\}|\([A-Z][a-z]+\.(?: ?& ?[A-Z][a-z]+\.)?\)", "", t)
    t = re.split(r"; (?:-- )?(?:as|hence|--)[,;:]| -- |\s\"|(?<=[a-z\)]{2})\. ", t)[0]
    t = re.sub(r"\s+([,;:.])", r"\1", t).strip(" ;:,.-")
    while len(t) > 170 and ";" in t:
        t = t.rsplit(";", 1)[0]
    if len(t) > 220:
        t = t[:200].rsplit(" ", 1)[0].rstrip(",;") + "…"
    return t[:1].lower() + t[1:] if t[1:2].islower() or t[1:2] == " " else t


def webster(path, wanted):
    """Every headword wanted() asks for, in WordNet's shape."""
    text = open(path, encoding="utf-8-sig").read().split("*** START")[1].split("*** END")[0]
    out = collections.defaultdict(list)
    for m in re.finditer(r"^([A-Z][A-Z'\-; ]*)\n(?=\S)(.*?)(?=^[A-Z][A-Z'\-; ]*\n\S|\Z)", text, re.M | re.S):
        heads = [h.strip().lower() for h in m[1].split(";")]
        heads = [h for h in heads if h and " " not in h and wanted(h)]
        if not heads:
            continue
        top, *rest = m[2].split("\n\n")
        line = re.sub(r"\[.*?\]", "", top.split("Etym:")[0].split(", ", 1)[-1], flags=re.S)
        part = next((p for r, p in PARTS if re.match(rf"\W*(?:{r})", line)), "")
        found = [tidy(b) for b in re.findall(r"^(?:Defn: |\d+\. (?:\([A-Z]\w+\.\) )?(?:Defn: )?)(?!\()(.+?)(?=\n\n|\Z)", "\n\n".join(rest), re.M | re.S)]
        # not a bare pointer to another entry, or a scrap of grammar
        found = [f for f in dict.fromkeys(found) if len(f) > 3 and not re.match(r"(etym|imp|obs|see|same as|of) ?[^ ]*$|an obs$", f, re.I)][:4]
        for h in heads if found else []:
            same = next((g for g in out[h] if g[0] == part), None)
            if same:
                same.extend(f for f in found[: max(0, 6 - len(same))] if f not in same)
            else:
                out[h].append([part, 0, 0, *found])
    return out


def main():
    folder, web, princeton = sys.argv[1:4]
    words, forms = wordnet(folder, princeton)
    for w, groups in webster(web, lambda h: h not in words and h not in forms and h not in ALONE and "'" not in h).items():
        words[w] = groups
    for line in reversed(OURS.strip().splitlines()):
        w, p, *means = line.split("|")
        words[w] = [[p, 999, 0, *means]] + words.get(w, [])
    big = set(re.search(r"const BIG='([^']*)'", (ROOT / "assets/words.js").read_text())[1].split())
    files = collections.defaultdict(lambda: {"w": {}, "f": {}})
    for w in sorted(words):
        files[shard(w, big)]["w"][w] = words[w]
    for f in sorted(forms):
        files[shard(f, big)]["f"][f] = forms[f]
    OUT.mkdir(exist_ok=True)
    for old in OUT.glob("*.json"):
        old.unlink()
    for name, data in files.items():
        (OUT / f"{name}.json").write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")))
    print(len(words), "words,", len(forms), "irregular forms,", len(files), "files")


if __name__ == "__main__":
    main()
