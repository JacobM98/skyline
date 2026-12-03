# Skyline

*Part of Strivium. The daily puzzle alternates between **Skyline** (odd-numbered days) and **Lamplight** (even-numbered days, at [/lamplight/](https://jacobm98.github.io/skyline/lamplight/)) – a Light Up puzzle: place lamps so every street is lit.*

A daily 3D skyscraper logic puzzle. Play it at **https://jacobm98.github.io/skyline/**

Build a tower of 1 to 5 storeys on every plot of a 5×5 city block:

- Each row and column has one tower of each height.
- A number on the kerb says how many towers you can see looking in from there – taller towers hide shorter ones behind them.

A new city arrives every day at midnight. Everyone gets the same puzzle, generated from the date, and each one is checked to have exactly one solution that can be reached by logic alone – no guessing needed.

## How it's built

One self-contained page, `index.html`, using [three.js](https://threejs.org/) for the 3D city. Progress, best times and streaks are kept in each player's own browser.
