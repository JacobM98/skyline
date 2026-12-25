#!/usr/bin/env python3
"""Make the gallery's pictures from the Met's and the National Gallery of Art's own photographs (both Open Access, CC0),
or, where a work has a "url", from there: the famous paintings no open museum has are Wikimedia Commons' public-domain photographs.

    python3 assets/tools/process_paintings.py [gallery-slug ...]

Reads paintings/paintings.json. For each work it fetches the full-size photograph once (kept in a cache folder outside
the repo, or PAINTINGS_CACHE), trims the canvas edge, and writes
    paintings/img/<gallery>/<work>.webp        what hangs on the wall (1,600px on its long side)
    paintings/img/<gallery>/<work>-small.webp  in a reader's own gallery (/gallery/), 640px
    paintings/img/<gallery>/<work>-zoom.webp   the close look: every pixel the photograph has, up to 4,096px
and fills in w and h, the size of the zoom picture.

Quality rule (Jacob, 22 Dec 2026: "I don't want to select images that we don't have quality images for"): a photograph
under MIN_SIDE pixels on its long side is refused. Pick another painting instead.
"""
import io, json, os, sys, tempfile, urllib.request
from pathlib import Path
from PIL import Image, ImageCms, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parents[2]
DATA = ROOT / 'paintings/paintings.json'
CACHE = Path(os.environ.get('PAINTINGS_CACHE', Path(tempfile.gettempdir()) / 'met-originals'))
URL = 'https://storage.googleapis.com/gcs-public-data--met/%s/0.jpg'
NGA = 'https://api.nga.gov/iiif/%s/full/full/0/default.jpg'  # Washington; at most 4,096px. uuids: published_images.csv in github.com/NationalGalleryOfArt/opendata
MIN_SIDE, ZOOM, WALL, SMALL = 3500, 4096, 1600, 640
AGENT = 'StriviumGalleryBot/1.0 (https://strivium.app; hello@strivium.app)'  # Wikimedia asks who is downloading (Jacob agreed, 24 Dec 2026)
CROP = [0.012, 0.012, 0.012, 0.012]
NGA_CROP = [0.005, 0.005, 0.005, 0.005]  # already trimmed close by the museum


def srgb(im):
    """The pictures are saved without a colour profile, so one photographed in a wider colour space is converted first."""
    icc, im = im.info.get('icc_profile'), im.convert('RGB')
    if icc:
        profile = ImageCms.ImageCmsProfile(io.BytesIO(icc))
        name = ImageCms.getProfileDescription(profile).strip()
        if 'sRGB' not in name and name != 'c2':  # c2 is a very small sRGB
            im = ImageCms.profileToProfile(im, profile, ImageCms.createProfile('sRGB'))
    return im


def original(gallery, work):
    nga, url = work.get('nga'), work.get('url')
    f = CACHE / f"{nga or work.get('id') or gallery['slug'] + '--' + work['slug']}.jpg"
    if not f.exists():
        CACHE.mkdir(parents=True, exist_ok=True)
        tmp = f.with_suffix('.part')
        req = urllib.request.Request(url or (NGA % nga if nga else URL % work['id']), headers={'User-Agent': AGENT if url else 'gallery-image-fetch/1.0'})
        with urllib.request.urlopen(req) as res:
            tmp.write_bytes(res.read())
        tmp.rename(f)
    return srgb(Image.open(f))


def fill_white(im, colour):
    """Paint over the white that reaches the edge of the photograph, and the pale line where it meets the picture."""
    w, h = im.size
    edge = [(x, y) for x in range(0, w, 10) for y in (0, h - 1)] + [(x, y) for y in range(0, h, 10) for x in (0, w - 1)]
    filled = im.copy()
    for at in edge + [(0, h - 1), (w - 1, 0), (w - 1, h - 1)]:
        if min(filled.getpixel(at)) > 235:
            ImageDraw.floodfill(filled, at, (255, 0, 255), thresh=60)
    white = Image.new('L', im.size)
    white.putdata([255 if p == (255, 0, 255) else 0 for p in filled.getdata()])
    im.paste(Image.new('RGB', im.size, colour), mask=white.filter(ImageFilter.MaxFilter(9)))
    return im


def make(gallery, work):
    im = original(gallery, work)
    if max(im.size) < (3000 if work.get('smaller') else MIN_SIDE):  # 'smaller': one of the famous few Jacob allowed from 3,000px (24 Dec 2026)
        sys.exit(f"{work['title']} ({work.get('nga') or work.get('id') or work['url']}) is only {im.width}x{im.height}: too small, choose another")
    l, t, r, b = work.get('crop', NGA_CROP if 'nga' in work else CROP)
    w, h = im.size
    im = im.crop((round(w * l), round(h * t), round(w * (1 - r)), round(h * (1 - b))))
    out = ROOT / 'paintings/img' / work.get('in', gallery['slug'])  # 'in': the gallery it first hung in, so saved copies and picture links still work
    out.mkdir(parents=True, exist_ok=True)
    if 'corners' in work:  # an arched or round picture, or one in several panels, photographed on white
        im = fill_white(im, work['corners'])
    im.thumbnail((ZOOM, ZOOM), Image.LANCZOS)
    im.save(out / f"{work['slug']}-zoom.webp", quality=74, method=4)
    work['w'], work['h'] = im.size
    im.thumbnail((WALL, WALL), Image.LANCZOS)
    im.save(out / f"{work['slug']}.webp", quality=82, method=5)
    im.thumbnail((SMALL, SMALL), Image.LANCZOS)
    im.save(out / f"{work['slug']}-small.webp", quality=80, method=5)


def dump(data):
    """One line per work, so the file stays easy to read and edit."""
    j = lambda x: json.dumps(x, ensure_ascii=False, separators=(',', ':'))
    rows = []
    for g in data['galleries']:
        head = j({k: v for k, v in g.items() if k != 'works'})[:-1]
        rows.append('  ' + head + ',"works":[\n   ' + ',\n   '.join(j(w) for w in g['works']) + ']}')
    frames = ',\n'.join('  ' + j(k) + ':' + j(v) for k, v in data['frames'].items())
    return '{\n "_": ' + j(data['_']) + ',\n "frames": {\n' + frames + '\n },\n "galleries": [\n' + ',\n'.join(rows) + '\n ]\n}\n'


if __name__ == '__main__':
    data, only = json.loads(DATA.read_text()), set(sys.argv[1:])
    for g in data['galleries']:
        if only and g['slug'] not in only:
            continue
        for w in g['works']:
            make(g, w)
            print(g['slug'], w['slug'], w['w'], w['h'])
    DATA.write_text(dump(data))
