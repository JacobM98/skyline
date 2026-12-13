# Assets

Images used by the website, kept in one place so it's always clear what's live, where it came from and how to remake it.

## Folders

| Folder | What's in it | Used on the site? |
|---|---|---|
| `icons/categories/` | The seven article category icons, ready for the web | Yes |
| `icons/categories/drawn/` | The earlier hand-drawn SVG set, kept as a backup | No |
| `icons/games/` | Puzzle icons (Skyline, Lamplight) for the homepage's "Today's puzzle" card, ready for the web | Yes |
| `photos/articles/` | Article photos, ready for the web | Yes |
| `source/categories/` | Gemini's original renders, untouched | No – masters only |
| `source/games/` | Gemini's original puzzle icon renders, untouched | No – masters only |
| `source/photos/` | Article photos as downloaded, untouched | No – masters only |
| `brand/` | The Strivium wordmark (SVG) | Yes – inlined in the homepage header |
| `tools/` | Scripts that turn the masters into web files | No |

The favicon, home-screen icon and share image (`favicon.svg`, `apple-touch-icon.png`, `og.png`) stay in the site root, where browsers and link previews expect them. The share image is drawn by `tools/share_image.html` (instructions at its top).

## Naming

- Lower case, words joined with hyphens, no spaces.
- Name by what the file is for, not who made it: `nature-512.webp`, not `Gemini_Generated_Image_….jpeg`.
- Web files end with their pixel size: `<category>-<size>.<format>`.
- Masters end with their origin: `<category>-gemini.jpg`, `<article-slug>-commons.jpg`.

## Category icons

| Day | Category | Web files | Master |
|---|---|---|---|
| Mon | Nature | `nature-512` / `nature-256` | `nature-gemini.jpg` |
| Tue | History | `history-512` / `history-256` | `history-gemini.jpg` |
| Wed | Philosophy | `philosophy-512` / `philosophy-256` | `philosophy-gemini.jpg` |
| Thu | Places | `places-512` / `places-256` | `places-gemini.jpg` |
| Fri | People | `people-512` / `people-256` | `people-gemini.jpg` |
| Sat | Science | `science-512` / `science-256` | `science-gemini.jpg` |
| Sun | Culture | `culture-512` / `culture-256` | `culture-gemini.jpg` |

Each icon comes as WebP (small, for the page) and PNG (fallback). All are square with a transparent background and a soft shadow, so they work on light and dark pages. Every icon is scaled so the blocks are the same width and sit on the same baseline, so they line up side by side.

Use 256 for anything shown up to 128px wide, and 512 above that:

```html
<picture>
  <source srcset="assets/icons/categories/nature-256.webp" type="image/webp">
  <img src="assets/icons/categories/nature-256.png" alt="" width="128" height="128">
</picture>
```

## Wordmark

`brand/strivium-wordmark.svg` – "Strivium" in Big Shoulders Display ExtraBold, turned into outlines, with each letter one step higher than the last (the word climbs) and coral (`#ff5a36`) dots on the two i's. The letters use `currentColor`, so they follow the text colour in light and dark mode. Chosen on 1 December 2026 from three climbing options.

The homepage has a copy inlined in its header (with "Strivium" as hidden text for screen readers and search engines). To rebuild it, or change the step size, edit and run `tools/build_wordmark.py` with the font file, then paste the new SVG into `index.html`.

## Puzzle icons

| Game | Web files | Master |
|---|---|---|
| Skyline | `skyline-512` / `skyline-256` | `skyline-gemini.jpg` |
| Lamplight | `lamplight-512` / `lamplight-256` | `lamplight-gemini.jpg` |

Made to match the category set: same clay style, scale and baseline. Skyline was made in Gemini on 1 December 2026 from the old Skyline share image (now `source/games/skyline-share-image.png`) and the History icon as references; Lamplight on 3 December 2026 in the same Gemini chat, from screenshots of the game plus the Skyline and History icons. To redo one, save the master in `source/games/` and run:
`python3 assets/tools/process_category_icons.py assets/source/games assets/icons/games skyline`

## Where they came from

- **Gemini renders** – made in Google Gemini on 30 November 2026: soft clay-style isometric blocks, one colour per category, 1024×1024 on a light grey background. Processed on the same day with `tools/process_category_icons.py`.
- **Drawn set** – made by Claude on 30 November 2026 as SVGs. Replaced by the Gemini set, kept as a backup.

## Adding or replacing an icon

1. Save the new master in `source/categories/` as `<category>-gemini.jpg` (or `-<origin>` if it came from somewhere else).
2. From the repo root, run:
   `python3 assets/tools/process_category_icons.py assets/source/categories assets/icons/categories`
3. Check the result on a light and a dark background before committing.
4. Update the tables above.

## Article photos

Each article can have one photo under its title.

Republished articles (for example from The Conversation) use the original publisher's own photo, loaded from their servers exactly as their republish code does, so nothing is stored here – the credit and licence go in the article's `photo_…` lines. Photos must be free to reuse – Wikimedia Commons is the first place to look – and every one is credited on the page.

| Article | Web files | Master | Credit | Licence |
|---|---|---|---|---|

To add one:

1. Download the original and save it in `source/photos/` as `<article-slug>-<origin>.jpg`.
2. From the repo root, run:
   `python3 assets/tools/make_article_photo.py assets/source/photos/<file> <article-slug>`
3. Add the `photo_…` lines to the top of the article's file in `content/articles/` (see the mantis shrimp article): name, alt text, caption, credit, source link, licence and licence link.
4. Add a row to the table above.

Avoid AI-generated pictures of real things, and don't use photos of real people without checking the licence and the person's rights.

## The satin icon set and its animations (December 2026)

On 11 December 2026 the clay icons above were replaced by a satin 3D set made in Gemini (Nano Banana 3), one floating object per icon with a thin coral ring. The masters are in `source/icons/` as `<name>-gemini.webp`. Some icons have a second, pixel-aligned copy for their animation, also from Gemini: `lamplight-off`, `skyline-lit`, `philosophy-noring`, `places-noneedle`, `science-nobubbles` and `culture-plain` (the painting with a plain sky, used only to find the swirls). On 13 December 2026 Culture's theatre mask was replaced by a framed painting of a swirling night sky.

`python3 assets/tools/process_icons.py` turns them into the stills in `icons/categories/` and `icons/games/` (same file names as before, so articles, emails and share images pick them up) and the animation layers in `icons/motion/`. It also measures the parts that move and writes `icons/motion/geometry.js`: the lit windows, the ring's ellipse, the needle's pivot, the acorn's stem, the flask's liquid, the painting's canvas and its flow map (`culture-flow.webp`), and where each icon's artwork starts and ends for the homepage path (`EDGES` in `index.html`; copy new values across after a remake).

`icon-motion.js` animates any `<span class="ic" data-icon="name"><img class="still" …></span>`: Lamplight flickers, Skyline's windows switch on and off, the acorn sways, History gets drifting dust and a passing light, People a passing light, the ring orbits the dodecahedron, the compass needle swings, bubbles rise in the flask, and the swirls in the painting slowly wind and drift while the moon's halo glows (a small WebGL shader warps the painted canvas by the flow map; the frame and hills never move). Without the script, or with reduced motion turned on, the still shows. The old clay masters stay in `source/categories/` and `source/games/`.
- `icons/antifeed/`: AntiFeed-only stills (quiz, poem), no animation, made by the same tool.
