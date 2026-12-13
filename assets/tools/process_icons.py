"""Turn the Gemini icon masters (transparent 2048px renders) into web icons,
animation layers and the measurements the animations need.

usage (from the repo root):  python3 assets/tools/process_icons.py
needs: pip install pillow numpy scipy

Reads   assets/source/icons/<name>-gemini.webp and its extra copies
        (<name>-off / -lit / -noring / -noneedle / -nobubbles / -plain)
Writes  assets/icons/{categories,games}/<name>-{512,256}.{png,webp}   the still icons
        assets/icons/motion/<name>-<layer>.webp                       animation layers (512px)
        assets/icons/motion/geometry.json                             measurements for assets/icon-motion.js
Each pair is cropped and scaled with the same box, so layers line up pixel for pixel.
"""
import json, os
import numpy as np
from PIL import Image
from scipy.ndimage import label, binary_opening, binary_closing, binary_dilation, gaussian_filter

SRC = "assets/source/icons"
OUT = "assets/icons"
CATS = ["nature", "history", "philosophy", "places", "people", "science", "culture"]
GAMES = ["skyline", "lamplight"]
EXTRA = {"lamplight": ["off"], "skyline": ["lit"], "philosophy": ["noring"],
         "places": ["noneedle"], "science": ["nobubbles"], "culture": ["plain"]}
C = 1024          # working canvas
SIZE = 0.70       # sqrt(width*height) of the artwork as a share of the canvas
MAXDIM = 0.88     # but never wider or taller than this
M = 512           # size of the motion layers
NO_LAYER = {"plain"}   # copies used only for measuring, not shipped

def load(name):
    return Image.open(f"{SRC}/{name}-gemini.webp").convert("RGBA")

def alpha(im):
    return np.asarray(im)[..., 3] > 40

SCALE = {"culture": .9}   # a solid square frame looks bigger than the other shapes at the same area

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

geo = {}
for name in CATS + GAMES:
    main = load(name)
    extras = {k: Image.open(f"{SRC}/{name}-{k}-gemini.webp").convert("RGBA") for k in EXTRA.get(name, [])}
    box, s = frame([main, *extras.values()], name)
    still = place(main, box, s)
    save_still(still, "games" if name in GAMES else "categories", name)
    g = {"edges": edges(still)}
    for k, im in extras.items():
        if k not in NO_LAYER:
            save_layer(place(im, box, s), f"{name}-{k}")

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

    if name == "philosophy":
        # fit an ellipse to the coral ring (pixels that differ from the ring-less copy)
        A = np.asarray(main).astype(int)
        coral = (A[..., 0] > 170) & (A[..., 1] < 140) & (A[..., 2] < 120) & (A[..., 3] > 128)
        ys, xs = np.where(coral)
        X = np.stack([xs * xs, xs * ys, ys * ys, xs, ys], 1).astype(float)
        sol, *_ = np.linalg.lstsq(X, np.ones(len(xs)), rcond=None)
        a_, b_, c_, d_, e_ = sol
        M2 = np.array([[a_, b_ / 2], [b_ / 2, c_]])
        cx, cy = np.linalg.solve(2 * M2, [-d_, -e_])
        f_ = 1 + a_ * cx * cx + b_ * cx * cy + c_ * cy * cy
        vals, vecs = np.linalg.eigh(M2)
        rx, ry = np.sqrt(f_ / vals)          # axis lengths along the eigenvectors
        ang = np.degrees(np.arctan2(vecs[1, 0], vecs[0, 0]))
        if rx < ry:
            rx, ry, ang = ry, rx, ang + 90
        # tube thickness: coral pixels per unit length of the ring
        per = np.pi * (3 * (rx + ry) - np.sqrt((3 * rx + ry) * (rx + 3 * ry)))
        thick = 1.25 * len(xs) / per   # part of the tube hides behind the solid, so pixels undercount it
        c = to_canvas((cx, cy), box, s, 1)
        k = s / C
        col = A[coral][:, :3].mean(0)
        g["ring"] = {"cx": round(c[0], 4), "cy": round(c[1], 4), "rx": round(rx * k, 4), "ry": round(ry * k, 4),
                     "angle": round(float(ang % 180), 2), "width": round(thick * k, 4),
                     "colour": "#%02x%02x%02x" % tuple(int(v) for v in col)}

    if name == "places":
        # the needle (and its glow) = what the needle-less copy lacks; it turns about the centre pin
        A = np.asarray(main).astype(float); B = np.asarray(extras["noneedle"]).astype(float)
        dd = np.abs(A[..., :3] - B[..., :3]).sum(-1)
        al = np.clip((dd - 12) / 60, 0, 1)
        lab, n = label(al > 0.3)
        big = max(range(1, n + 1), key=lambda i: (lab == i).sum())
        keep = binary_dilation(lab == big, iterations=6)
        al = al * keep
        needle = np.dstack([A[..., :3], al * 255]).astype("uint8")
        save_layer(place(Image.fromarray(needle, "RGBA"), box, s), "places-needle")
        # pivot: the small round pin is the darkest gold blob near the needle's middle
        ys, xs = np.where(lab == big)
        c = to_canvas((xs.mean(), ys.mean()), box, s, 1)
        g["pivot"] = [round(c[0], 4), round(c[1], 4)]

    if name == "nature":
        # the acorn sways from the tip of its stem
        a = np.asarray(still)[..., 3] > 128
        ys, xs = np.where(a)
        top = ys.min()
        g["hang"] = [round(xs[ys == top].mean() / C, 4), round(top / C, 4)]

    if name == "science":
        # the glowing liquid, as a mask the bubbles stay inside
        B = np.asarray(extras["nobubbles"]).astype(int)
        cyan = (B[..., 2] > 180) & (B[..., 1] > 170) & (B[..., 0] < 170) & (B[..., 3] > 200)
        lab, n = label(cyan)
        big = max(range(1, n + 1), key=lambda i: (lab == i).sum())
        m = binary_closing(lab == big, iterations=6)
        mask = np.zeros(B.shape, "uint8"); mask[..., 3] = m * 255; mask[..., :3] = 255
        save_layer(place(Image.fromarray(mask, "RGBA"), box, s), "science-liquid")
        ys, xs = np.where(m)
        p0 = to_canvas((xs.min(), ys.min()), box, s, 1); p1 = to_canvas((xs.max(), ys.max()), box, s, 1)
        g["liquid"] = [round(p0[0], 4), round(p0[1], 4), round(p1[0], 4), round(p1[1], 4)]


    if name == "culture":
        # The painting: the swirls and the moon are what the plain-sky copy lacks. The page warps the
        # painted canvas (inside the frame) with a small shader, so it needs the canvas's position and
        # a "flow" map of how much each pixel may move: R = swirls (feathered, 0 on the hills, the moon
        # and the edges of the canvas), G = the moon's halo, which glows a little.
        A = np.asarray(main).astype(int); P = np.asarray(extras["plain"]).astype(int)
        a = A[..., 3] > 128
        # the canvas is the dark painted square inside the frame: the run of dark pixels through the middle
        mid = A.shape[0] // 2
        dark = lambda v: (v[..., :3].sum(-1) < 330) & (v[..., 3] > 200)
        xs = np.where(dark(A[mid]))[0]; ys = np.where(dark(A[:, mid]))[0]
        x0, x1 = xs.min() + 4, xs.max() - 3; y0, y1 = ys.min() + 4, ys.max() - 3
        sw = np.abs(A[..., :3] - P[..., :3]).sum(-1) > 90
        inner = np.zeros_like(sw); inner[y0 + 20:y1 - 20, x0 + 20:x1 - 20] = True   # not the frame's bevel
        sw = binary_opening(sw & inner, iterations=2)
        # the moon: the biggest bright, warm round blob
        warm = (A[..., 0] > 200) & (A[..., 1] > 170) & (A[..., 2] < 150) & sw
        lab, n = label(binary_opening(warm, iterations=4))
        sizes = [(lab == i).sum() for i in range(1, n + 1)]
        # roundest big blob: area close to its bounding circle
        best, score = 0, 0
        for i in range(1, n + 1):
            if sizes[i - 1] < 3000: continue
            yy, xx = np.where(lab == i)
            r = max(np.ptp(xx), np.ptp(yy)) / 2
            sc = sizes[i - 1] / (np.pi * r * r)
            if sc > score: best, score = i, sc
        yy, xx = np.where(lab == best)
        mx, my, mr = xx.mean(), yy.mean(), max(np.ptp(xx), np.ptp(yy)) / 2
        Y, X = np.mgrid[0:A.shape[0], 0:A.shape[1]]
        dm = np.hypot(X - mx, Y - my) / mr
        # the hills: everything below the lowest swirl pixel in each column (in the lower half)
        hills = np.zeros_like(sw)
        for x in range(x0, x1):
            col = np.where(sw[y0 + (y1 - y0) // 2:y1, x])[0]
            if len(col): hills[y0 + (y1 - y0) // 2 + col.max() + 1:, x] = True
        flow = binary_dilation(sw, iterations=18).astype(float)
        flow[dm < 2.2] = 0; flow[hills] = 0
        flow = gaussian_filter(flow, 14)
        flow[hills] = 0
        flow = gaussian_filter(flow, 4) * (~hills)
        halo = np.clip(1 - np.abs(dm - 1.35) / .75, 0, 1) ** 1.5
        sq = lambda v: v[y0:y1, x0:x1]
        out = np.zeros((y1 - y0, x1 - x0, 3), "uint8")
        out[..., 0] = np.clip(sq(flow) * 255, 0, 255); out[..., 1] = np.clip(sq(halo) * 255, 0, 255)
        os.makedirs(f"{OUT}/motion", exist_ok=True)
        Image.fromarray(out, "RGB").resize((256, 256), Image.LANCZOS).save(f"{OUT}/motion/culture-flow.webp", quality=90, method=6)
        p0 = to_canvas((x0, y0), box, s, 1); p1 = to_canvas((x1, y1), box, s, 1)
        g["canvas"] = [round(p0[0], 4), round(p0[1], 4), round(p1[0], 4), round(p1[1], 4)]
        # the centres the two swirls turn about (picked by eye on this master), as shares of the canvas
        g["swirls"] = [[round((cx - x0) / (x1 - x0), 3), round((cy - y0) / (y1 - y0), 3), round(r / (x1 - x0), 3)]
                       for cx, cy, r in [(927, 1025, 230), (1207, 1139, 120)]]
        g["moon"] = [round((mx - x0) / (x1 - x0), 3), round((my - y0) / (y1 - y0), 3)]

    geo[name] = g

with open(f"{OUT}/motion/geometry.json", "w") as f:
    json.dump(geo, f, indent=1)
with open(f"{OUT}/motion/geometry.js", "w") as f:
    f.write("/* made by assets/tools/process_icons.py – don't edit by hand */\nwindow.STRIVIUM_ICON_GEO=" + json.dumps(geo, separators=(",", ":")) + ";\n")
print(json.dumps(geo, indent=1))

# AntiFeed-only icons (quiz, poem): stills only, no animation, in icons/antifeed/
for name in ["quiz", "poem"]:
    if os.path.exists(f"{SRC}/{name}-gemini.webp"):
        im = load(name)
        cx = None
        if name == "poem":
            # centre on the inkpot, not the leaning quill (Jacob)
            A = np.asarray(im).astype(int)
            pot = (A[..., 3] > 200) & (A[..., 1] > A[..., 2] - 30) & (A[..., 1] > A[..., 0] + 25) & (A[..., 2] > A[..., 0] + 15)
            xs = np.where(pot)[1]
            cx = (xs.min() + xs.max() + 1) / 2
        save_still(place(im, *frame([im]), cx=cx), "antifeed", name)
