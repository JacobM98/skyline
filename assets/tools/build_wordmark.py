"""Build the Strivium wordmark (assets/brand/strivium-wordmark.svg) from
Big Shoulders Display ExtraBold (800) outlines: each letter sits one step
higher than the last, and the dots on the two i's are coral.

usage (from the repo root):
  python3 assets/tools/build_wordmark.py <path to big-shoulders-display 800 .woff2 or .ttf>
needs: pip install fonttools brotli   (font: npm i @fontsource/big-shoulders-display)
"""
import sys
from fontTools.ttLib import TTFont
from fontTools.pens.recordingPen import RecordingPen
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.transformPen import TransformPen

F = TTFont(sys.argv[1])
gs, cmap, hmtx = F.getGlyphSet(), F.getBestCmap(), F["hmtx"]
WORD, TRACK = "Strivium", 40          # tracking in font units (2000 upm)
CORAL = "#ff5a36"

def contours(gname):
    """Split a glyph into contours, each as a RecordingPen value list."""
    rp = RecordingPen(); gs[gname].draw(rp)
    out, cur = [], []
    for op, args in rp.value:
        cur.append((op, args))
        if op in ("closePath", "endPath"): out.append(cur); cur = []
    return out

def path_of(contour_list, tf):
    sp = SVGPathPen(None); tp = TransformPen(sp, tf)
    for c in contour_list:
        for op, args in c: getattr(tp, op)(*args)
    return sp.getCommands()

def ybounds(c):
    bp = BoundsPen(None)
    for op, args in c: getattr(bp, op)(*args)
    return bp.bounds

def build(name, place, extra=lambda layout: "", pad=60):
    """place(i, n) -> (dy, sy): vertical lift and vertical scale for letter i."""
    x, ink, dots, layout = 0, [], [], []
    for i, ch in enumerate(WORD):
        g = cmap[ord(ch)]; dy, sy = place(i, len(WORD))
        tf = (1, 0, 0, -sy, x, -dy)        # flip y for SVG, lift by dy
        cs = contours(g)
        if ch == "i":                       # dot = the contour with the highest bottom
            top = max(cs, key=lambda c: ybounds(c)[1])
            stem = [c for c in cs if c is not top]
            ink.append(path_of(stem, tf)); dots.append(path_of([top], tf))
        else:
            ink.append(path_of(cs, tf))
        adv = hmtx[g][0]
        layout.append((x, adv, dy, sy)); x += adv + TRACK
    width = x - TRACK
    # vertical extent: ascender of tallest lifted letter to baseline of lowest
    cap = 1400
    top = max(dy + cap * sy for _, _, dy, sy in layout) + 260
    bottom = min(dy for _, _, dy, _ in layout)
    vb = f"{-pad} {-(top) - pad} {width + 2*pad} {top - bottom + 2*pad + extra_h.get(name,0)}"
    svg = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{vb}" role="img" aria-label="Strivium">'
           f'<title>Strivium</title>'
           f'<path fill="currentColor" d="{"".join(ink)}"/>'
           f'<path fill="{CORAL}" d="{"".join(dots)}"/>' + extra(layout) + '</svg>')
    open(name, "w").write(svg)

extra_h = {}
build("assets/brand/strivium-wordmark.svg", lambda i, n: (i * 80, 1))
print("built assets/brand/strivium-wordmark.svg")
