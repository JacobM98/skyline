# Skyline

*Part of Strivium. The daily puzzle alternates between **Skyline** (odd-numbered days) and **Lamplight** (even-numbered days, at [/lamplight/](https://strivium.app/lamplight/)) – one lamp in every row, column and city block, none touching (two each on the 10×10 Harder street). The home page, `index.html`, holds Daily (today's read and puzzle) and AntiFeed as two views of one page.*

A daily 3D skyscraper logic puzzle. Play it at **https://strivium.app/**

Build a tower of 1 to 5 storeys on every plot of a 5×5 city block:

- Each row and column has one tower of each height.
- A number on the kerb says how many towers you can see looking in from there – taller towers hide shorter ones behind them.

A new city arrives every day at midnight. Everyone gets the same puzzle, generated from the date, and each one is checked to have exactly one solution that can be reached by logic alone – no guessing needed.

## How it's built

One self-contained page, `skyline/index.html` (at [/skyline/](https://strivium.app/skyline/)), using [three.js](https://threejs.org/) for the 3D city. Progress, best times and streaks are kept in each player's own browser.
