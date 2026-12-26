# The MCU Reel

An unofficial fan index of every Marvel Studios film and Disney+ series, the six Defenders series made for Netflix and the thirteen X-Men films of 20th Century Fox. Current to December 2026.

## Features

- **Cinematic intro (anime.js)**: a film-leader 3-2-1 countdown, then the camera flies forward through floating posters, speeding up, into a flash with a screen shake. The title assembles from glowing particles, gets a colour split and a light sweep, then flies into the header logo as the page appears. It plays in full on every load. You can skip it with a click, Esc or the Skip button, or replay the full version from the footer.
- **Floating pile**: a random 12 posters float in an overlapping, tilted pile with depth and mouse parallax. Back cards are smaller and darker. The pile is reshuffled on every visit.
- **Search that pulls titles forward**: type a title, hero, actor or director. Matches fly to the centre, with the best match largest, while everything else blurs away. Search covers all titles, not only the 12 in the pile, and knows characters by name, so "Tony Stark" finds the Iron Man films.
- **Watch path**: every title's detail panel has a **See the path** button that opens the road. Cards stand in 3D depth along a glowing string, gold on the way in and red on the way out, with pulses moving forward. You can drag, scroll or use the arrow keys to travel it, switch between _Essentials_ (direct prerequisites) and _Full road_ (everything leading up to it), and make any card the new destination.
- **Timeline tree (three.js)**: a 3D tree built from the _Luminous Timeline Tree_ concept model. 78 braided strands of woven dark-green thread twist up the trunk and curl out into three boughs, over 54 tangled roots, a breathing emerald heart glow and drifting ground mist. Each bough sits in its own nebula cloud: rose-emerald (Phase 4), aqua-emerald (Phase 5) and amber-chartreuse (Phase 6). Every title is a white-gold star: the Infinity Saga (Phases 1–3) around the trunk, the Multiverse Saga inside its bough's cloud. The first time you reach it, threads of light rush past, the camera zooms in, there's a flash and the tree grows from its roots. Later visits get a quick version, and a Replay button plays it again. Hover a light to see threads to everything you should watch before it. Pick a phase from its label or chip and the camera flies to that branch, its 3D emblem appears, and a themed panel lists its films and series. three.js only downloads when you scroll near the section.
- **Assembling (Phase 1)**: the word HEROES is built from metal pieces, one letter for each of the phase's six films, whose names appear as their letters lock. When the last one lands, the word turns gold. The letter shapes are this site's own, and the loop takes about 15 seconds.
- **The gathering (Phase 3)**: open the phase and six rough crystal stones float above the trunk, bobbing and spinning with sparkle trails. Every ten seconds they spiral together into a burst of white light. The stone models come from tools/blender/stones_src and are converted for the site in Blender.
- **Fracture (Phase 4)**: a mirror is struck, cracks and bursts, and every shard becomes a window into a different invented world, drawn in a shader. The shards snap back together with the cracks still glowing. The loop takes 14 seconds.
- **Incursions (Phase 6)**: open the Incursions phase and a 12-second loop plays above its branch. An alternate amber Earth drifts in from deep space toward our blue world, the sky turns red, lightning arcs between the atmospheres, and on contact there's a flash, a shake and a burst of fragments. The planet surfaces and clouds are rendered in Blender.
- **Detail panel**: release date, phase, director, cast, synopsis and previous/next navigation through the release timeline.
- **Archive**: a "Browse all" button opens the full list, sortable by phase, newest first or A–Z, with Movies / Series filters. The Defenders series and the X-Men films have their own sections below the phases.
- **Secret Wars**: the broken-metal tab opens a place of its own at `#secret-wars`, with a globe made of 41 lands held together by moving green energy. The first visit starts with a short opening: worlds crack, a voice says the multiverse has collapsed, and everything falls into one point. Then the globe's 41 lands drift in from the dark and lock together around the spark that is left. A voice hails God Emperor Doom, and with every line his castle rises further out of the ground. It can be skipped, muted and replayed. Click a land to fly down to it and read its story. All 41 lands have one. “More details” opens a full page with pictures of the land taken live from the globe, who you meet there and links to the real comics on marvel.com. Based on the 2015 comics.
- **Next up**: counts down to the nearest new title or new season.
- **Keyboard**: `/` to search, `Enter` to open the top match, `Esc` to clear.
- Respects `prefers-reduced-motion`.

## Getting started

Requires Node.js 18 or later.

```bash
npm install
npm run dev       # start the dev server at http://localhost:5173
npm run build     # production build into dist/
npm run preview   # serve the production build
npm run format    # format the code with Prettier
```

## Project structure

```
├── index.html                 # page markup (Vite entry)
├── public/
│   ├── favicon.svg
│   ├── models/stones.json     # Blender-modelled crystal stones (glTF, JSON form)
│   ├── models/battleworld-*.bin # the Secret Wars globe: light for everyone first, full afterwards on computers. shards.bin: the rough lands in the wait
│   └── textures/              # Blender-rendered smoke, mist, backdrop and planets (WebP)
├── src/
│   ├── main.js                # wires everything together
│   ├── data/
│   │   ├── titles.js          # all films and series: edit here to add titles
│   │   ├── heroes.js          # characters, their other names and their titles (for search)
│   │   ├── connections.js     # what to watch before each title
│   │   ├── links.js           # why each connection exists
│   │   └── phases.js          # phase names, taglines and colours for the tree
│   ├── lib/
│   │   ├── data.js            # normalises titles, filters, timeline helpers
│   │   ├── state.js           # shared app state
│   │   └── utils.js           # DOM, escaping, dates, seeded random
│   ├── components/
│   │   ├── timeline.js        # three.js timeline tree, opening sequence, phase panels
│   │   ├── incursion.js       # Phase 6 incursion: two Earths colliding
│   │   ├── assembling.js      # Phase 1: HEROES, one letter per film
│   │   ├── fracture.js        # Phase 4: a mirror breaking into windows on other worlds
│   │   ├── gathering.js       # Phase 3: floating crystal stones
│   │   ├── path.js            # 3D watch-path road with the glowing string
│   │   ├── intro.js           # anime.js opening sequence and page reveal
│   │   ├── pile.js            # floating pile layout, parallax, search placement
│   │   ├── search.js          # ranking and search UI
│   │   ├── detail.js          # detail dialog
│   │   ├── archive.js         # archive grid and sorting
│   │   ├── nextUp.js          # countdown card
│   │   ├── ambient.js         # swaying spotlight beams
│   │   └── card.js            # poster card markup
│   └── styles/
│       ├── main.css           # imports every stylesheet below
│       ├── base.css           # colour tokens, typography, resets
│       ├── ambient.css  intro.css  header.css  hero.css
│       └── card.css  pile.css  archive.css  dialog.css  footer.css  path.css  timeline.css
├── tools/blender/             # Blender scripts that render the tree and planet textures
├── .github/workflows/deploy.yml   # builds and deploys to GitHub Pages
├── vite.config.js
└── package.json
```

## Adding or editing a title

Open `src/data/titles.js` and add an object:

```js
{ "title": "Blade", "release": "2027-11-05", "type": "film", "phase": 6,
  "director": "TBA", "cast": "Mahershala Ali", "synopsis": "Your own one-line summary.", "hue": 0 },
```

`type` is `"film"` or `"series"`. `hue` (0–360) sets the colour of the generated poster. Titles with a future `release` date are marked "Coming soon" automatically, and the nearest one appears in the "Next up" countdown.

A title from outside the MCU's phases has a `group` (`'defenders'` or `'xmen'`, see `src/data/groups.js`) instead of a `phase`. It appears everywhere except on the timeline tree. If two titles have the same name, give one of them an `id` and use that in the other data files.

For a returning series, add `nextSeason: { number: 2, release: '2027-01-13' }` to its entry. If the exact day isn't known, use `'2027-03'` or `'2027'`. The timeline tree covers Phases 1–6, so Phase 7 titles appear in search and the archive only.

## Posters

Before every build, `tools/posters/fetch.mjs` looks up the official poster of every title on [TMDB](https://www.themoviedb.org) and writes the list to `src/data/posters.json`. The pictures are loaded from TMDB's own servers. It needs a free key:

1. Make an account on themoviedb.org, then open **Settings → API** and ask for a key.
2. On Vercel, open the project's **Settings → Environment Variables** and add `TMDB_API_KEY`. On GitHub Pages, add it as a repository secret with the same name. On your own computer, put `TMDB_API_KEY=...` in a file called `.env`.
3. Deploy again.

If TMDB writes a title differently, add `tmdb: 'Their title'` to it in `src/data/titles.js`.

The key is only used while building and is never part of the site. Do not commit it, and do not give it a name that starts with `VITE_`, because Vite would publish it. Without a key, every title shows its drawn card.

## Editing the watch path

A title that needs nothing else watched first can have a `standalone: '...'` note, shown in its details.

In `src/data/connections.js`, each title lists the titles to watch before it (and `links.js` holds the note for each pair, most important first):

```js
'Avengers: Endgame': ['Avengers: Infinity War', 'Ant-Man and the Wasp', 'Captain Marvel'],
```

"Leads to" is built automatically from these lists, and _Full road_ follows them all the way back.

## Deploying to GitHub Pages

The workflow in `.github/workflows/deploy.yml` builds and publishes the site on every push to `main`. To turn it on once, open the repo's **Settings → Pages** and set **Source** to **GitHub Actions**. The site then goes live at `https://<user>.github.io/<repo>/`.

## Blender textures

The tree's canopy smoke, ground mist and nebula backdrop are rendered in Blender (Cycles, procedural volumes, no reference images) by `tools/blender/render_textures.py`, then saved as WebP in `public/textures/`. To re-render:

```bash
pip install bpy        # Blender as a Python module
python tools/blender/render_textures.py            # full quality, into ./tools/blender/out
python tools/blender/render_textures.py --quick    # fast low-res preview
python tools/blender/render_planets.py             # planet surfaces + clouds for the Phase 6 incursion
python tools/blender/import_stones.py              # Phase 3 stones from the supplied OBJs in tools/blender/stones_src -> public/models/stones.json
python tools/blender/model_stones.py               # (alternative) procedurally modelled rough crystals
```

## Notes

- Posters come from TMDB and belong to their studios. This product uses the TMDB API but is not endorsed or certified by TMDB. Titles without a poster show a drawn card. The site has to stay non-commercial, or TMDB needs a licence.
- Upcoming release dates can change.
- This is a fan project and is not affiliated with Marvel or Disney.

## The Secret Wars globe

The whole globe is built by code: ground, cliffs, about 33,000 trees and buildings, and the golden wall. To change how a land looks, edit its few lines in `tools/world/lands.py`, then run:

```bash
pip install numpy scipy
python tools/world/build.py 95 public/models/battleworld-light.bin .5  # what everyone starts with, and shards.bin (1.4 MB)
python tools/world/build.py 170 public/models/battleworld-full.bin     # follows on computers (3.6 MB)
```

- `tools/world/doomstadt.py` builds the capital and its castle.
- `tools/world/map.npz` holds the shape of every land.
- `src/components/globeWorld.js` reads the file and draws only the lands that can be seen. `globeShapes.js` has the small shapes: trees, towers, roofs.
- `src/components/globe.js` has the green energy, the lamps and the camera, including the flight down to a land.
- `src/components/lands.js` is the panel of a land. `src/components/landDetails.js` is its “More details” page. The stories of all 41 lands live in `src/data/lands.js`, and their comic artwork, visual world guides, landmarks and character portraits/profiles live in `src/data/landVisuals.js` with local WebP images in `public/images/lands/` and `public/images/characters/`.

## The Secret Wars opening

It has two halves, both drawn with code, so there are no image files:

- `src/components/opening.js`: the multiverse collapses. Its sound, `public/audio/multiverse-collapsed.mp3`, is made by `tools/audio/make_opening.py`. The voices come from [Kokoro](https://huggingface.co/hexgrad/Kokoro-82M) (Apache 2.0), a free text-to-speech model.
- `src/components/assembly.js`: the globe is put together. It takes the real globe apart and puts it back, so a rebuilt globe works too. Its sound, `public/audio/battleworld-assembles.mp3`, is made by `tools/audio/make_assembly.py`, with one stone hit for every landing. The voice at the end is made by `tools/audio/make_hail.py`. While it speaks, the castle of Doomstadt rises out of the ground in 12 pieces, and `tools/audio/make_castle.py` adds the stone for them. After the voice the Shield rises around the south, with the sound from `tools/audio/make_wall.py`.

If you make a new recording, update the moments at the top of the matching file.
