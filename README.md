# The MCU Reel

An unofficial fan index of every Marvel Studios film and Disney+ series, from *Iron Man* (2008) to *Avengers: Secret Wars* (2027), current to December 2026.

## Features

- **Floating pile**: 12 poster cards drift in an overlapping, tilted pile with depth and mouse parallax. A different random dozen is picked on every page load.
- **Search that pulls titles forward**: type a title, hero, actor or director. Matches fly out of the pile to the centre, with the best match largest, while the rest blur away. Search covers all 62 titles, not only the 12 in the pile.
- **Detail panel**: release date, phase, director or lead creative, cast, a short synopsis, and previous/next release navigation.
- **Filters and archive**: Movies / Series toggle, a "Next up" countdown, and a full archive grid sortable by phase, newest first or A–Z.
- **Keyboard**: `/` to search, `Enter` to open the top match, `Esc` to clear.

## Run it

It's a single self-contained `index.html` with no build step and no dependencies apart from Google Fonts. Open it in a browser, or serve the folder:

```bash
npx serve .
```

To host it free, enable **GitHub Pages** (Settings → Pages → Deploy from branch → `main` / root).

## Notes

- Poster tiles are original generated designs, not studio artwork.
- The data lives in the `RAW` array inside `index.html`. Add a row there to add a title.
- Upcoming release dates can change.
