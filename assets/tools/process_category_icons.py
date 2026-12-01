"""Turn Gemini's category icon renders (1024px JPG on light grey) into
transparent web icons with a soft shadow, all on the same scale and baseline.

usage (from the repo root):
  python3 assets/tools/process_category_icons.py assets/source/categories assets/icons/categories
  python3 assets/tools/process_category_icons.py assets/source/games assets/icons/games skyline
needs: pip install "rembg[cpu]" scipy pillow numpy
SRC_DIR holds <name>-gemini.jpg; OUT_DIR gets <name>-{512,256}.{png,webp}
Names after OUT_DIR pick which icons to process (default: the seven categories).
"""
import sys, os
import numpy as np
from PIL import Image, ImageFilter, ImageDraw
from scipy.spatial import ConvexHull
from scipy.ndimage import distance_transform_edt, gaussian_filter, binary_fill_holes, binary_closing, binary_opening, label
from rembg import new_session, remove

CATS = ["nature", "history", "philosophy", "places", "people", "science", "culture"]
CANVAS = 1024          # working size
BLOCK_W = 0.74         # block width as a share of the canvas
BASELINE = 0.86        # where the bottom of the block sits
SIZES = [512, 256]

src, out = sys.argv[1], sys.argv[2]
CATS = sys.argv[3:] or CATS
os.makedirs(out, exist_ok=True)
session = new_session("isnet-general-use")


def fit_background(rgb, keep):
    """Quadratic surface per channel through the background pixels."""
    h, w, _ = rgb.shape
    yy, xx = np.mgrid[0:h, 0:w] / np.array([h, w]).reshape(2, 1, 1)
    feats = lambda x, y: np.stack([np.ones_like(x), x, y, x * x, y * y, x * y], -1)
    A = feats(xx[keep], yy[keep])
    full = feats(xx, yy)
    bg = np.zeros_like(rgb)
    for c in range(3):
        coef, *_ = np.linalg.lstsq(A, rgb[..., c][keep], rcond=None)
        bg[..., c] = full @ coef
    return bg


def process(path):
    im = Image.open(path).convert("RGB")
    rgb = np.asarray(im).astype(np.float64) / 255
    # object matte (block + props)
    a_obj = np.asarray(remove(im, session=session, only_mask=True,
                              post_process_mask=True)).astype(np.float64) / 255
    # pale coloured parts (e.g. the light-blue Places block) can slip past the
    # cutout model, so also keep anything clearly tinted against the grey
    chroma = lambda x: x / np.maximum(x.sum(-1, keepdims=True), 1e-6)
    border = np.concatenate([rgb[:40].reshape(-1, 3), rgb[-40:].reshape(-1, 3)])
    d = np.linalg.norm(chroma(rgb) - chroma(np.median(border, 0)), axis=-1)
    tinted = binary_fill_holes(d > 0.042)
    lab, _ = label(tinted)
    keep_ids = np.unique(lab[(a_obj > 0.5) & tinted])
    tinted = np.isin(lab, keep_ids[keep_ids > 0])
    missed = (tinted & (a_obj < 0.5)).sum() / max(tinted.sum(), 1)
    if missed > 0.15:
        # the cutout missed most of the block: rebuild it from colour.
        # The block is convex, so take the hull of its clearly tinted pixels
        # (props are already covered by the cutout) for a clean outline
        block = binary_opening(tinted & (a_obj < 0.5), structure=np.ones((7, 7)))
        lab, n = label(block)
        block = lab == (np.argmax(np.bincount(lab.ravel())[1:]) + 1)
        ys, xs = np.where(block)
        pts = np.column_stack([xs, ys])
        hull = pts[ConvexHull(pts).vertices]
        big = Image.new("L", (rgb.shape[1] * 4, rgb.shape[0] * 4), 0)
        ImageDraw.Draw(big).polygon([(x * 4 + 2, y * 4 + 2) for x, y in hull], fill=255)
        hull_a = np.asarray(big.resize((rgb.shape[1], rgb.shape[0]), Image.LANCZOS)) / 255
        a_obj = np.maximum(a_obj, hull_a)
        print(f"  colour rebuild used ({missed:.0%} of block missed)")
    dist = distance_transform_edt(a_obj <= 0.02)
    near = dist < 60
    bg = fit_background(rgb, ~near)

    # shadow: how much darker than the background each pixel is
    lum = lambda x: x @ np.array([0.2126, 0.7152, 0.0722])
    a_sh = np.clip(1 - lum(rgb) / np.maximum(lum(bg), 1e-3), 0, 1)
    a_sh = np.where(a_sh < 0.025, 0, a_sh)
    shadow_zone = gaussian_filter((dist < 80).astype(np.float64), 25)
    a_sh = a_sh * shadow_zone * (1 - a_obj)

    # remove the background tint from soft object edges
    ao = a_obj[..., None]
    col = np.where(ao > 0.05, (rgb - bg * (1 - ao)) / np.maximum(ao, 1e-3), rgb)
    col = np.clip(col, 0, 1)

    alpha = a_obj + a_sh * (1 - a_obj)
    out_rgb = col * a_obj[..., None] / np.maximum(alpha, 1e-6)[..., None]
    rgba = np.dstack([out_rgb, alpha])
    rgba = Image.fromarray((rgba * 255).round().astype(np.uint8), "RGBA")

    # object bbox drives scale and position, so blocks line up across the set
    ys, xs = np.where(a_obj > 0.5)
    x0, x1, y1 = xs.min(), xs.max(), ys.max()
    s = BLOCK_W * CANVAS / (x1 - x0)
    rgba = rgba.resize((round(rgba.width * s), round(rgba.height * s)), Image.LANCZOS)
    cx, by = (x0 + x1) / 2 * s, y1 * s
    canvas = Image.new("RGBA", (CANVAS, CANVAS), (0, 0, 0, 0))
    canvas.alpha_composite(rgba, (round(CANVAS / 2 - cx), round(BASELINE * CANVAS - by)))
    top = (ys.min() * s) - by + BASELINE * CANVAS
    return canvas, top


for cat in CATS:
    canvas, top = process(os.path.join(src, f"{cat}-gemini.jpg"))
    print(f"{cat:11s} top of artwork at {top/CANVAS:.0%} of height")
    for size in SIZES:
        img = canvas.resize((size, size), Image.LANCZOS)
        img.save(os.path.join(out, f"{cat}-{size}.png"), optimize=True)
        img.save(os.path.join(out, f"{cat}-{size}.webp"), quality=90, method=6)
