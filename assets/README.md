# Assets

Images used by the website, kept in one place so it's always clear what's live, where it came from and how to remake it.

## Folders

| Folder | What's in it | Used on the site? |
|---|---|---|
| `icons/categories/` | The seven article category icons, ready for the web | Yes |
| `icons/categories/drawn/` | The earlier hand-drawn SVG set, kept as a backup | No |
| `source/categories/` | Gemini's original renders, untouched | No – masters only |
| `tools/` | The script that turns the masters into web icons | No |

The favicon, home-screen icon and share image (`favicon.svg`, `apple-touch-icon.png`, `og.png`) stay in the site root, where browsers and link previews expect them.

## Naming

- Lower case, words joined with hyphens, no spaces.
- Name by what the file is for, not who made it: `nature-512.webp`, not `Gemini_Generated_Image_….jpeg`.
- Web files end with their pixel size: `<category>-<size>.<format>`.
- Masters end with their origin: `<category>-gemini.jpg`.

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

## Where they came from

- **Gemini renders** – made in Google Gemini on 30 November 2026: soft clay-style isometric blocks, one colour per category, 1024×1024 on a light grey background. Processed on the same day with `tools/process_category_icons.py`.
- **Drawn set** – made by Claude on 30 November 2026 as SVGs. Replaced by the Gemini set, kept as a backup.

## Adding or replacing an icon

1. Save the new master in `source/categories/` as `<category>-gemini.jpg` (or `-<origin>` if it came from somewhere else).
2. From the repo root, run:
   `python3 assets/tools/process_category_icons.py assets/source/categories assets/icons/categories`
3. Check the result on a light and a dark background before committing.
4. Update the tables above.
