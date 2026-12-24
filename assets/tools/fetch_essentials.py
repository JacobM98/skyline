#!/usr/bin/env python3
"""Download the essential paintings from Wikimedia Commons, slowly and under Strivium's own name (Jacob agreed, 24 Dec 2026).

    python3 fetch_essentials.py [output folder]     needs only Python 3; safe to stop and run again

For each painting it asks Commons for matching photographs, keeps those at least 3,500px on the long side, and saves the two best
as <painter>--<work>--1.jpg and --2.jpg, up to 3,840px wide. found.json records where each came from and its licence.
One request at a time, with a pause between them; it waits when Wikimedia asks it to, and stops if Wikimedia refuses it.
"""
import json, os, re, sys, time, urllib.error, urllib.parse, urllib.request
from pathlib import Path

OUT = Path(sys.argv[1] if len(sys.argv) > 1 else '~/Downloads/strivium-paintings').expanduser()
AGENT = 'StriviumGalleryBot/1.0 (https://strivium.app; hello@strivium.app)'
API = 'https://commons.wikimedia.org/w/api.php?'
MIN_SIDE, KEEP, PAUSE = 3500, 2, 1.0
# painter | slug: words to search for; ...
WORKS = """
leonardo | mona-lisa: Mona Lisa Leonardo da Vinci C2RMF; the-last-supper: Leonardo da Vinci Last Supper; lady-with-an-ermine: Lady with an Ermine Leonardo da Vinci
michelangelo | the-creation-of-adam: Michelangelo Creation of Adam; the-last-judgment: Michelangelo Last Judgment Sistine Chapel; the-delphic-sibyl: Michelangelo Delphic Sibyl; doni-tondo: Michelangelo Doni Tondo
van-eyck | the-arnolfini-portrait: Van Eyck Arnolfini Portrait; the-ghent-altarpiece: Ghent Altarpiece open Lamgods; portrait-of-a-man: Jan van Eyck Portrait of a Man Self Portrait
bosch | the-garden-of-earthly-delights: Bosch Garden of Earthly Delights; the-haywain: Bosch Haywain Triptych; ship-of-fools: Bosch Ship of Fools
bruegel | hunters-in-the-snow: Bruegel Hunters in the Snow; the-tower-of-babel: Bruegel Tower of Babel Vienna; netherlandish-proverbs: Bruegel Netherlandish Proverbs; the-triumph-of-death: Bruegel Triumph of Death
durer | self-portrait-1500: Durer Self-Portrait 1500 Alte Pinakothek; adam-and-eve: Durer Adam and Eve Prado; the-four-apostles: Durer Four Apostles; self-portrait-1498: Durer Self-portrait 1498 Prado
caravaggio | the-calling-of-saint-matthew: Caravaggio Calling of Saint Matthew; judith-beheading-holofernes: Caravaggio Judith Beheading Holofernes; the-supper-at-emmaus: Caravaggio Supper at Emmaus National Gallery London; david-with-the-head-of-goliath: Caravaggio David with the Head of Goliath Borghese
gentileschi | judith-slaying-holofernes: Artemisia Gentileschi Judith Slaying Holofernes; susanna-and-the-elders: Artemisia Gentileschi Susanna and the Elders; self-portrait-as-the-allegory-of-painting: Artemisia Gentileschi Self-Portrait Allegory of Painting
friedrich | wanderer-above-the-sea-of-fog: Caspar David Friedrich Wanderer above the Sea of Fog; the-monk-by-the-sea: Caspar David Friedrich Monk by the Sea; the-sea-of-ice: Caspar David Friedrich Eismeer; the-abbey-in-the-oakwood: Caspar David Friedrich Abtei im Eichwald
klimt | the-kiss: Klimt The Kiss Google Art Project; adele-bloch-bauer: Klimt Adele Bloch-Bauer I; judith: Klimt Judith Belvedere; death-and-life: Klimt Death and Life
munch | the-scream: Munch The Scream 1893; the-sick-child: Munch The Sick Child; madonna: Munch Madonna National Gallery Oslo; the-dance-of-life: Munch Dance of Life
millais | ophelia: Millais Ophelia; mariana: Millais Mariana; christ-in-the-house-of-his-parents: Millais Christ in the House of His Parents; autumn-leaves: Millais Autumn Leaves
van-gogh-3 | the-starry-night: Van Gogh Starry Night Google Art Project; sunflowers: Van Gogh Sunflowers National Gallery; cafe-terrace-at-night: Van Gogh Terrasse des Cafes Kroller-Muller; the-bedroom: Van Gogh The Bedroom Google Art Project
vermeer-3 | girl-with-a-pearl-earring: Girl with a Pearl Earring Vermeer; the-milkmaid: Vermeer Milkmaid Rijksmuseum; view-of-delft: Vermeer View of Delft; the-art-of-painting: Vermeer Art of Painting
rembrandt-3 | the-night-watch: Rembrandt Night Watch; the-anatomy-lesson: Rembrandt Anatomy Lesson Nicolaes Tulp; the-jewish-bride: Rembrandt Jewish Bride; self-portrait-with-two-circles: Rembrandt Self-Portrait with Two Circles
velazquez-2 | las-meninas: Velazquez Las Meninas Prado; the-rokeby-venus: Velazquez Rokeby Venus; innocent-x: Velazquez Innocent X; the-waterseller-of-seville: Velazquez Waterseller of Seville
goya-2 | the-third-of-may: Goya Third of May 1808 Prado; saturn: Goya Saturn Devouring His Son; the-dog: Goya Perro semihundido; witches-sabbath: Goya Witches Sabbath Lazaro Galdiano
botticelli-2 | the-birth-of-venus: Botticelli Birth of Venus; primavera: Botticelli Primavera; venus-and-mars: Botticelli Venus and Mars; pallas-and-the-centaur: Botticelli Pallas and the Centaur
raphael-2 | the-school-of-athens: Raphael School of Athens; sistine-madonna: Raphael Sistine Madonna; the-transfiguration: Raphael Transfiguration; baldassare-castiglione: Raphael Baldassare Castiglione
turner-2 | the-fighting-temeraire: Turner Fighting Temeraire; rain-steam-and-speed: Turner Rain Steam and Speed; the-slave-ship: Turner Slave Ship; the-burning-of-the-houses: Turner Burning of the Houses of Lords and Commons
david-2 | the-death-of-marat: David Death of Marat; oath-of-the-horatii: David Oath of the Horatii; napoleon-crossing-the-alps: David Napoleon Crossing the Alps; the-sabine-women: David Intervention of the Sabine Women
delacroix-2 | liberty-leading-the-people: Delacroix Liberty Leading the People; the-death-of-sardanapalus: Delacroix Death of Sardanapalus; women-of-algiers: Delacroix Women of Algiers; the-massacre-at-chios: Delacroix Massacre at Chios
manet-2 | a-bar-at-the-folies-bergere: Manet Bar at the Folies-Bergere; olympia: Manet Olympia; le-dejeuner-sur-lherbe: Manet Dejeuner sur l'herbe
monet-2 | impression-sunrise: Monet Impression Sunrise; gare-saint-lazare: Monet Gare Saint-Lazare; water-lilies: Monet Water Lilies Google Art Project
renoir-2 | bal-du-moulin-de-la-galette: Renoir Bal du moulin de la Galette; luncheon-of-the-boating-party: Renoir Luncheon of the Boating Party; the-swing: Renoir La Balancoire; the-umbrellas: Renoir The Umbrellas
single | the-raft-of-the-medusa: Gericault Raft of the Medusa; the-ambassadors: Holbein Ambassadors; la-grande-jatte: Seurat Sunday on La Grande Jatte; the-hay-wain: Constable Hay Wain; whistlers-mother: Whistler's Mother Arrangement in Grey and Black; the-swing: Fragonard The Swing
"""


def fetch(url):
    for turn in range(4):
        time.sleep(PAUSE)
        try:
            return urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': AGENT}), timeout=120).read()
        except urllib.error.HTTPError as e:
            said = e.read().decode('utf-8', 'ignore')
            if 'robot policy' in said:
                sys.exit('Wikimedia refuses these downloads (robot policy). Stopping here; do not work around it.')
            if e.code not in (429, 503) or turn == 3:
                raise
            time.sleep(min(int(e.headers.get('Retry-After') or 30), 300))


def matches(words):
    q = {'action': 'query', 'format': 'json', 'generator': 'search', 'gsrnamespace': 6, 'gsrlimit': 25, 'gsrsearch': words + ' filetype:bitmap',
         'prop': 'imageinfo', 'iiprop': 'url|size|mime|extmetadata', 'iiurlwidth': 3840, 'iiextmetadatafilter': 'LicenseShortName|Artist|Credit'}
    pages = json.loads(fetch(API + urllib.parse.urlencode(q))).get('query', {}).get('pages', {}).values()
    good = []
    for p in pages:
        i = (p.get('imageinfo') or [{}])[0]
        if i.get('mime') != 'image/jpeg' or max(i['width'], i['height']) < MIN_SIDE:
            continue
        name = p['title'].lower()
        score = -p['index'] + 8 * ('google art project' in name) - 12 * bool(re.search(r'detail|crop|frame|copy|after |museum visit|x-ray|infrared', name))
        good.append((score, p['title'], i))
    return sorted(good, key=lambda g: -g[0])[:KEEP]


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    log = OUT / 'found.json'
    found = json.loads(log.read_text()) if log.exists() else {}
    for line in WORKS.strip().splitlines():
        painter, works = line.split(' | ')
        for work in works.split('; '):
            slug, words = work.split(': ', 1)
            key = f'{painter}--{slug}'
            if key in found:
                continue
            try:
                kept = []
                for n, (_, title, i) in enumerate(matches(words), 1):
                    (OUT / f'{key}--{n}.jpg').write_bytes(fetch(i.get('thumburl') or i['url']))
                    meta = i.get('extmetadata', {})
                    kept.append({'file': f'{key}--{n}.jpg', 'title': title, 'page': i['descriptionurl'], 'w': i['width'], 'h': i['height'],
                                 'licence': meta.get('LicenseShortName', {}).get('value')})
            except (urllib.error.URLError, OSError, KeyError, ValueError) as e:
                print('FAILED', key, e, flush=True)
                continue
            found[key] = kept
            log.write_text(json.dumps(found, indent=1, ensure_ascii=False))
            print(key, len(kept), 'found', flush=True)
    print('Done. Nothing large enough for:', [k for k, v in found.items() if not v])


if __name__ == '__main__':
    main()
