"""Make web copies of an article photo.

usage (from the repo root):
  python3 assets/tools/make_article_photo.py assets/source/photos/<name>-<origin>.jpg <name>
writes assets/photos/articles/<name>-{680,1360}.{jpg,webp}
"""
import sys
from PIL import Image

src, name = sys.argv[1], sys.argv[2]
im = Image.open(src).convert("RGB")
for w in (680, 1360):
    h = round(im.height * w / im.width)
    out = im.resize((w, h), Image.LANCZOS)
    out.save(f"assets/photos/articles/{name}-{w}.jpg", quality=82, optimize=True, progressive=True)
    out.save(f"assets/photos/articles/{name}-{w}.webp", quality=80, method=6)
    print(f"{name}-{w}: {w}×{h}")
