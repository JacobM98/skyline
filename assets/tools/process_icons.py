"""Turn the Gemini icon masters (transparent 2048px renders) into web icons,
animation layers and the measurements the animations need.

usage (from the repo root):  python3 assets/tools/process_icons.py
needs: pip install pillow numpy scipy

Reads   assets/source/icons/<name>-gemini.webp and its extra copies
        (<name>-off / -lit / -nosprout / -sprout / -top / -bottom / -unlit / -base / -page / -ribbon)
Writes  assets/icons/{categories,games}/<name>-{512,256}.{png,webp}   the still icons
        assets/icons/motion/<name>-<layer>.webp                       animation layers (512px)
        assets/icons/motion/geometry.json                             measurements for assets/icon-motion.js
Each pair is cropped and scaled with the same box, so layers line up pixel for pixel.
"""
import json, os
import numpy as np
from PIL import Image
from scipy.ndimage import label, binary_opening, binary_closing, binary_dilation, binary_fill_holes, gaussian_filter

SRC = "assets/source/icons"
OUT = "assets/icons"
CATS = ["nature", "history", "philosophy", "places", "people", "science", "culture"]
GAMES = ["skyline", "lamplight", "woodcut"]
EXTRA = {"lamplight": ["off"], "skyline": ["lit"], "woodcut": ["bare"], "nature": ["nosprout", "sprout"],
         "philosophy": ["top", "bottom"], "science": ["unlit"], "culture": ["base", "page", "ribbon"]}
C = 1024          # working canvas
SIZE = 0.70       # sqrt(width*height) of the artwork as a share of the canvas
MAXDIM = 0.88     # but never wider or taller than this
M = 512           # size of the motion layers
NO_LAYER = {"top", "bottom"}   # copies used only to make other layers, not shipped
SCALE = {}        # per-icon size adjustment, if one looks too big or small beside the others

def load(name):
    return Image.open(f"{SRC}/{name}-gemini.webp").convert("RGBA")

def alpha(im):
    return np.asarray(im)[..., 3] > 40

def frame(ims, name=None):
    """One crop box and scale for a set of aligned images."""
    a = np.zeros_like(alpha(ims[0]))
    for im in ims:
        a |= alpha(im)
    ys, xs = np.where(a)
    x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
    w, h = x1 - x0, y1 - y0
    s = min(SIZE * C / np.sqrt(w * h), MAXDIM * C / max(w, h)) * SCALE.get(name, 1)
    return (x0, y0, x1, y1), s

def place(im, box, s, size=C, cx=None):
    """cx: a master x coordinate to centre on, instead of the artwork's middle"""
    x0, y0, x1, y1 = box
    w, h = x1 - x0, y1 - y0
    k = s * size / C
    obj = im.crop(box).resize((max(1, round(w * k)), max(1, round(h * k))), Image.LANCZOS)
    out = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    left = (size - obj.width) // 2 if cx is None else round(size / 2 - (cx - x0) * k)
    out.alpha_composite(obj, (left, (size - obj.height) // 2))
    return out

def to_canvas(pt, box, s, size=1):
    """Master pixel coordinates -> share of the output icon (0..1)."""
    x0, y0, x1, y1 = box
    w, h = round((x1 - x0) * s), round((y1 - y0) * s)
    ox, oy = (C - w) // 2, (C - h) // 2
    return ((pt[0] - x0) * s + ox) / C, ((pt[1] - y0) * s + oy) / C

def edges(im):
    """Where the artwork starts and ends on the homepage path line (the icon's centre column)."""
    a = np.asarray(im)[..., 3] > 60
    n = a.shape[1]
    band = a[:, int(n * .47):int(n * .53)].any(1)
    ys = np.where(band)[0] if band.any() else np.where(a.any(1))[0]
    return [round(ys.min() / a.shape[0], 3), round((ys.max() + 1) / a.shape[0], 3)]

def save_still(im, folder, name):
    os.makedirs(f"{OUT}/{folder}", exist_ok=True)
    for size in (512, 256):
        r = im.resize((size, size), Image.LANCZOS)
        r.save(f"{OUT}/{folder}/{name}-{size}.png", optimize=True)
        r.save(f"{OUT}/{folder}/{name}-{size}.webp", quality=88, method=6)

def save_layer(im, name):
    os.makedirs(f"{OUT}/motion", exist_ok=True)
    im.resize((M, M), Image.LANCZOS).save(f"{OUT}/motion/{name}.webp", quality=88, method=6)

def diff(a, b, t=60):
    A = np.asarray(a).astype(int); B = np.asarray(b).astype(int)
    return (np.abs(A[..., :3] - B[..., :3]).sum(-1) > t) & ((A[..., 3] > 128) | (B[..., 3] > 128))

def comp(*ims):
    out = ims[0].copy()
    for im in ims[1:]:
        out.alpha_composite(im)
    return out

def share(pt, box, s):
    c = to_canvas(pt, box, s, 1)
    return [round(c[0], 4), round(c[1], 4)]

def keep_mask(m, feather=6):
    """a soft-edged alpha mask from a boolean one"""
    return np.clip(gaussian_filter(m.astype(float), feather) * 1.6, 0, 1)

def masked(im, m):
    A = np.asarray(im).copy()
    A[..., 3] = (A[..., 3] * m).astype("uint8")
    return Image.fromarray(A, "RGBA")

geo = {}
for name in CATS + GAMES:
    main = load(name)
    extras = {k: Image.open(f"{SRC}/{name}-{k}-gemini.webp").convert("RGBA") for k in EXTRA.get(name, [])}
    box, s = frame([main, *extras.values()], name)
    P = lambda im: place(im, box, s)
    # the still: Gemini's picture, or for icons whose moving parts are separate layers, those layers put together,
    # so the still and the first frame of the animation are the same picture
    if name == "nature":
        main = comp(extras["sprout"], extras["nosprout"])   # the sprout grows from behind the acorn
    if name == "culture":
        main = comp(extras["base"], extras["page"], extras["ribbon"])
    # Science's still is the unlit copy: the orb is plain brass, with no glow (Jacob, 19 Dec 2026). The lit picture
    # is still kept as a motion layer, since the armillary animation cuts its fixed rings and arrow out of it.
    still = P(extras["unlit"]) if name == "science" else P(main)
    save_still(still, "games" if name in GAMES else "categories", name)
    if name == "science":
        save_layer(P(main), "science-lit")
    g = {"edges": edges(still)}
    for k, im in extras.items():
        if k not in NO_LAYER:
            save_layer(P(im), f"{name}-{k}")

    if name == "skyline":
        # windows that light up in the "lit" copy: each becomes its own little light
        d = binary_opening(diff(main, extras["lit"], 90), iterations=2)
        lab, n = label(binary_closing(d, iterations=2))
        wins = []
        for i in range(1, n + 1):
            ys, xs = np.where(lab == i)
            if len(xs) < 150 or np.ptp(xs) < 20 or np.ptp(ys) < 20:
                continue
            p0 = to_canvas((xs.min() - 4, ys.min() - 4), box, s, 1)
            p1 = to_canvas((xs.max() + 5, ys.max() + 5), box, s, 1)
            wins.append([round(p0[0], 4), round(p0[1], 4), round(p1[0] - p0[0], 4), round(p1[1] - p0[1], 4)])
        g["windows"] = wins

    if name == "nature":
        # the sprout sways from the bottom of its stem
        a = np.asarray(extras["sprout"])[..., 3] > 128
        ys, xs = np.where(a)
        g["pivot"] = share((xs[ys >= ys.max() - 6].mean(), ys.max() - 10), box, s)

    if name == "philosophy":
        # sand: what the all-on-top copy has and the all-at-the-bottom copy lacks, and the other way round.
        # The page builds an empty hourglass (top half of one, bottom half of the other) and lays the two heaps
        # of sand and the falling stream over it, each wiped in or out by a soft line.
        T, B, Mn = (np.asarray(extras["top"]).astype(int), np.asarray(extras["bottom"]).astype(int), np.asarray(main).astype(int))
        d = np.abs(T[..., :3] - B[..., :3]).sum(-1) > 70
        d = binary_opening(d & (T[..., 3] > 100) & (B[..., 3] > 100), iterations=3)
        lab, n = label(d)
        parts = sorted(range(1, n + 1), key=lambda i: -(lab == i).sum())[:2]   # the two heaps
        heaps = sorted([lab == i for i in parts], key=lambda m: np.where(m)[0].mean())
        st, sb = (binary_fill_holes(binary_closing(h, iterations=8)) for h in heaps)
        sb &= B[..., :3].sum(-1) > 330   # not the dark stand seen through the empty glass
        yt, ybt = np.where(st)[0], np.where(sb)[0]
        neck = (yt.max() + ybt.min()) // 2
        cx = int(np.where(st)[1].mean())
        rows = np.arange(T.shape[0])[:, None, None]
        empty = np.where(rows < neck, B, T)
        save_layer(P(Image.fromarray(empty.astype("uint8"), "RGBA")), "philosophy-empty")
        save_layer(P(masked(extras["top"], keep_mask(binary_dilation(st, iterations=3), 3))), "philosophy-topsand")
        save_layer(P(masked(extras["bottom"], keep_mask(binary_dilation(sb, iterations=3), 3))), "philosophy-botsand")
        # the middle: the neck and the stream, lifted straight from the main picture. It is whatever differs from
        # the empty-topped copy, starting where the funnel of sand above the neck narrows, down to the lower heap.
        dm = binary_opening(np.abs(Mn[..., :3] - B[..., :3]).sum(-1) > 45, iterations=1)
        sandy = (Mn[..., 0] - Mn[..., 2] > 25) & (Mn[..., 0] > 120)
        foot = neck + 1
        while foot < T.shape[0] and np.count_nonzero(sandy[foot, cx - 120:cx + 120]) < 60: foot += 1   # top of the lower heap
        width = lambda y: np.count_nonzero(dm[y, cx - 200:cx + 200])
        ya = neck
        while ya > yt.min() and width(ya - 1) < 200: ya -= 1      # up the funnel until it opens into the bowl
        ya -= 30
        loose = binary_opening((Mn[..., 0] - Mn[..., 2] > 18) & (Mn[..., 0] > 110), iterations=1)
        ext = {}
        for y in range(ya, foot):
            row = loose[y, cx - 200:cx + 200]
            lab1, n1 = label(row)
            if not n1: continue
            k = lab1[200] or np.bincount(lab1[lab1 > 0]).argmax()   # the run through the centre
            xs = np.where(lab1 == k)[0] + cx - 200
            ext[y] = (xs.min(), xs.max())
        ws = [b - a for y, (a, b) in ext.items() if y > neck + 30]
        wmed = np.median(ws)
        yb = next((y for y in sorted(ext) if y > neck + 30 and ext[y][1] - ext[y][0] > 2.5 * wmed), foot) - 6   # where it meets the heap
        ys = [y for y in sorted(ext) if y < yb]
        e0 = {y: ext[y] for y in ys}
        for y in ys:   # a running median over a few rows irons out stray glints and rows a highlight eats into
            near = [e0[j] for j in range(y - 5, y + 6) if j in e0]
            ext[y] = (int(np.median([e[0] for e in near])), int(np.median([e[1] for e in near])))
        X = np.arange(Mn.shape[1])
        lay = np.zeros(Mn.shape, "uint8"); lay[..., :3] = Mn[..., :3]
        for y in ys:
            x0, x1 = ext[y]
            m = np.clip(np.minimum(X - x0 + 1.5, x1 + 1.5 - X), 0, 1.5) / 1.5 * min(1, (y - ya) / 30)
            lay[y, :, 3] = (m * 255).astype("uint8")
        yb = ys[-1] + 1
        # below that the main picture's heap hides it, so carry it on down to the floor of the glass;
        # the page trims it to wherever the lower heap has risen to
        last = lay[yb - 1].copy()
        for y in range(yb, ybt.max()):
            lay[y] = last
        # below the neck it narrows to a fine point about halfway down the lower bowl
        y_s, y_e = neck + 30, (neck + ybt.max()) // 2
        for y in range(y_s, lay.shape[0]):
            xs = np.where(lay[y, :, 3] > 0)[0]
            if not len(xs): continue
            f = max(0., 1 - (y - y_s) / (y_e - y_s)) ** .85
            c, hw = (xs.min() + xs.max()) / 2, (xs.max() - xs.min() + 1) / 2 * f
            m = np.clip(hw + .5 - np.abs(X - c), 0, 1) * min(1, f / .2)
            lay[y, :, 3] = (lay[y, :, 3] * m).astype("uint8")
        stream_top = ya
        save_layer(P(Image.fromarray(lay, "RGBA")), "philosophy-stream")
        g["sand"] = {"x": share((cx, neck), box, s)[0], "top": [share((cx, yt.min()), box, s)[1], share((cx, yt.max()), box, s)[1]],
                     "bottom": [share((cx, ybt.min()), box, s)[1], share((cx, ybt.max()), box, s)[1]],
                     "stream": share((cx, stream_top), box, s)[1]}

    if name == "science":
        # the glowing centre: the lit picture, only around the sphere (what differs from the unlit copy)
        d = binary_opening(diff(main, extras["unlit"], 80), iterations=3)
        lab, n = label(d)
        big = max(range(1, n + 1), key=lambda i: (lab == i).sum())
        ys, xs = np.where(lab == big)
        cx, cy, r = xs.mean(), ys.mean(), (np.ptp(xs) + np.ptp(ys)) / 4
        Y, X = np.mgrid[0:d.shape[0], 0:d.shape[1]]
        dist = np.hypot(X - cx, Y - cy)
        save_layer(P(masked(main, np.clip((r * 1.9 - dist) / (r * .6), 0, 1))), "science-glow")
        g["centre"] = share((cx, cy), box, s)

    if name == "history":
        # a small chip of stone, cut from the pebble at the foot of the column, falls now and then behind the
        # capital and the broken stump: it starts hidden behind one and lands hidden behind the other
        A = np.asarray(main)
        a = A[..., 3] > 128
        lab, n = label(a)
        sizes = sorted(((lab == i).sum(), i) for i in range(1, n + 1))
        small = [i for sz, i in sizes if 300 < sz < 20000]
        i = min(small, key=lambda i: (lab == i).sum())   # the smallest loose stone
        ys, xs = np.where(lab == i)
        chip = Image.fromarray(A[ys.min() - 4:ys.max() + 5, xs.min() - 4:xs.max() + 5].copy(), "RGBA")
        k = s * M / C
        os.makedirs(f"{OUT}/motion", exist_ok=True)
        chip.resize((max(1, round(chip.width * k)), max(1, round(chip.height * k))), Image.LANCZOS).save(f"{OUT}/motion/history-chip.webp", quality=90, method=6)
        # where it starts (behind the right-hand scroll of the capital) and lands (behind the stump), picked by eye on this master
        g["chip"] = {"w": round(chip.width * s / C, 4), "h": round(chip.height * s / C, 4), "from": [.523, .219], "to": [.596, .645]}

    if name == "culture":
        # the top right page lifts from the book's spine; the ribbon sways from where it leaves the spine
        a = np.asarray(extras["page"])[..., 3] > 128
        ys, xs = np.where(a)
        left = xs.min()
        g["page"] = share((left, ys[xs <= left + 8].mean()), box, s)
        a = np.asarray(extras["ribbon"])[..., 3] > 128
        ys, xs = np.where(a)
        g["ribbon"] = share((xs[ys <= ys.min() + 8].mean(), ys.min()), box, s)

    geo[name] = g

with open(f"{OUT}/motion/geometry.json", "w") as f:
    json.dump(geo, f, indent=1)
with open(f"{OUT}/motion/geometry.js", "w") as f:
    f.write("/* made by assets/tools/process_icons.py – don't edit by hand */\nwindow.STRIVIUM_ICON_GEO=" + json.dumps(geo, separators=(",", ":")) + ";\n")
print(json.dumps(geo, indent=1))

# Explore-only icons (quiz, poem, article): stills only, no animation, in icons/antifeed/
for name in ["quiz", "poem", "article"]:
    if os.path.exists(f"{SRC}/{name}-gemini.webp"):
        im = load(name)
        save_still(place(im, *frame([im])), "antifeed", name)
