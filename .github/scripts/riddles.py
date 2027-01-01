"""The riddles in /riddles/, in the order they're asked.

riddles/riddles.json keeps each answer and its hints scrambled (base64), so nobody reading the file, or a change to it, has a riddle
spoiled. To edit: unpack to a readable file outside the repo, change that, and pack it again.

    python .github/scripts/riddles.py unpack /tmp/riddles.json
    python .github/scripts/riddles.py pack /tmp/riddles.json

Each riddle: id (never changes or gets reused: readers' progress goes by it, so the order can change freely), level (0 easy, 1 medium,
2 hard), q, src, then the hidden part: a (the answer), also (other fair answers, shown), ok (more accepted answers and spellings, not
shown), note, h (two hints: whether thinking will get you there and what kind of thing it is, then a nudge).
"""
import base64, json, pathlib, sys

FILE = pathlib.Path(__file__).resolve().parents[2] / "riddles/riddles.json"
HIDDEN = ["a", "also", "ok", "note", "h"]


def pack(rows):
    assert len({r["id"] for r in rows}) == len(rows), "two riddles have the same id"
    assert [r["level"] for r in rows] == sorted(r["level"] for r in rows), "levels are out of order"
    lines = []
    for r in rows:
        assert r["a"] and len(r["h"]) == 2, r["id"]
        x = base64.b64encode(json.dumps({k: r[k] for k in HIDDEN}, ensure_ascii=False).encode()).decode()
        lines.append(json.dumps({"id": r["id"], "level": r["level"], "q": r["q"], "src": r["src"], "x": x}, ensure_ascii=False))
    FILE.write_text("[\n" + ",\n".join(lines) + "\n]\n")


def unpack():
    return [{**{k: r[k] for k in ("id", "level", "q", "src")}, **json.loads(base64.b64decode(r["x"]))} for r in json.loads(FILE.read_text())]


if __name__ == "__main__":
    what, path = sys.argv[1], pathlib.Path(sys.argv[2])
    if what == "pack":
        pack(json.loads(path.read_text()))
    else:
        path.write_text(json.dumps(unpack(), ensure_ascii=False, indent=1) + "\n")
