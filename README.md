# Uptown & Straight Up

![The Roadster passes the Statue of Liberty on its way to Manhattan](docs/harbour.jpg)

Elon Musk drives, Jensen Huang waves, and a gas-thruster Roadster flies them over all of Manhattan. A fan-made tribute that runs in your browser and is drawn entirely by code: no game engine and no photo textures.

The streets, the buildings and their heights come from New York City's own open data. Everything on top of that is made here: the light, the clouds, the harbour and its ferries, the traffic, the New Yorkers, the leaves on the grass.

| | |
| --- | --- |
| ![SoHo](docs/soho.jpg) | ![Washington Square](docs/arch.jpg) |
| ![One World Trade Center](docs/tower.jpg) | ![The Chrysler Building](docs/spire.jpg) |

![The two riders](docs/riders.jpg)

These pictures are film frames: the same code, drawn slowly at full quality. The live flight is softer.

## Fly it

Play it at **[roadster-ny.pages.dev](https://roadster-ny.pages.dev)**: in Google Chrome or Microsoft Edge 159 or newer on a computer, or in the browser of a recent phone.

There is no start button. A short film of the first seconds plays while the city is being built, then the live flight takes over in mid-air, on autopilot, like the real thing. Take the wheel whenever you like and hand it back with P. The car looks a few seconds ahead all the time and steers around buildings, bridges, trees, traffic, people and the ground, whoever is flying, so you can aim it at anything.

| Key | Does |
| --- | --- |
| W or ↑ | Go forward |
| S or ↓ | Brake, then back up |
| A, D or ←, → | Steer |
| Space | Up: tap for a little, hold to climb |
| Shift or X | Down: tap for a little, hold to sink and land |
| Tap, then hold | Full speed, for up, down and forward |
| E | Nitro |
| P | Autopilot on or off |
| Mouse | Drag to look around, wheel to move closer or farther |
| C, T, Q | Camera, time of day, quality |
| R, M | Radio station, sound |
| 1 to 9 | Jump to a landmark |
| H, ? | Hide everything, show places and keys |

Let go of everything and it slows down and floats. Hold down until it stands on the street, and press up to lift off again. It looks for a free spot and keeps away from people. On a phone the picture always lies on its side: steer with the left thumb, and go, brake, sink and use the nitro with the right one.

The two of them talk while you fly, some of it only over Central Park or the harbour. They also have opinions about your driving. On autopilot the camera swings round to their faces for every other conversation.

The car radio plays quietly: songs about New York as 30-second previews streamed from Apple Music, then the live streams of Hot 97 and WFUV. No music is stored here, so the radio needs a connection. Everything else works offline.

### Quality

Every device starts at Best, phones and tablets too. While you fly it measures how long a picture really takes. If the device cannot keep up, the city is first drawn with fewer dots and built up to full sharpness over several pictures; only then does it drop to High, Medium or Light, and it climbs back when there is room. To choose for yourself, open the menu and pick a level under Picture quality, or press Q. It is remembered. `?q=0` (Light) to `?q=3` (Best) in the address does the same for one visit.

Phones load a lighter set of the riders, the street cars and the statue, and phones with little memory also get smaller shadow maps and pictures.

### Loading, the open-world way

The flight starts before the city is complete. The first file holds everything within two kilometres of Times Square and every tower over a hundred metres; the rest of Manhattan (`data/city2.bin`) and the landmarks, bridges and boats arrive in the background once you are in the air, a slice per picture, unpacked by a worker thread (`src/cityworker.js`). The talk comes line by line as it is needed. A service worker (`dist/site/sw.js`) keeps the files on the device, so the next visit opens from the kept copy and needs almost nothing from the network.

It is a heavy page: up to about 3 GB of graphics memory at Best on a large screen, a few hundred MB on a phone. Phones were only tested in Chrome's phone mode on a Mac, not on real ones yet. Safari and Firefox on computers are turned away, because a Mac crashed during testing while the page was open in Safari's engine; the cause is not proven.

### Build it

You need Node 20.11 or newer.

```bash
npm install
npm run build
```

Then open `dist/index.html`. It is one file. `node tools/fly.mjs ram` runs the crash test: a robot flies at walls on purpose while a second check looks for contact.

## How it is made

| Part | File |
| --- | --- |
| Buildings, streets and trees from public city data | `tools/prep.mjs`, `data/city.bin`, `data/city2.bin`, `src/citydata.js`, `src/city.js`, `src/cityworker.js` |
| Renderer in plain WebGL2: traced bounce light, reflections, sun shafts, soft shadows | `src/render.js`, `src/lib.glsl.js` |
| Sky and clouds | `src/sky.js` |
| Windows with rooms behind them, brick, stone, shopfronts | `src/facade.glsl.js`, `src/signs.js` |
| Landmarks and bridges | `src/marks.js`, `src/arch.js`, `src/flat.js`, `src/times.js`, `tools/liberty.py` |
| Harbour: islands, shores, ferries, tugs, sailboats, gulls | `src/shore.js`, `src/boats.js` |
| Grass, fallen leaves and trees | `src/grass.js`, `src/trees.js` |
| Traffic and New Yorkers | `src/sim.js`, `src/cars.js`, `src/folk.js`, `tools/cars.py`, `tools/folk.py` |
| Street and roof furniture | `src/life.js`, `src/props.js` |
| The car, its thrusters and the two riders | `src/roadster.js`, `src/gas.js`, `src/people.js`, `src/riders.js`, `src/hero.js` |
| Flying, autopilot and keeping clear of everything | `src/pilot.js`, `src/solid.js`, `src/fly.js` |
| Page, controls, cameras, radio | `src/game.js`, `src/index.html`, `src/sound.js`, `data/radio.json` |
| What they say next, remarks about your driving, lips that follow the sound | `src/talk.js`, `data/talk.json` |
| Parody script, voices, mix | `tools/voice/` |
| Film shots, for the video tools only | `src/film.js` |
| Score and sound effects for the film, synthesised | `tools/score.mjs` |

## Make a video

Rendered from the same code. Needs `ffmpeg` and about 7 GB of free memory, so close other 3D pages first.

```bash
# the 68 second film with its own score
node tools/cues.mjs && node tools/score.mjs
node tools/film.mjs all 2560 1440 24 30
sh tools/join.sh

# the story cut: eight long takes
sh tools/story.sh
```

## Change what they say

Edit `tools/voice/script.txt`. Record every line with a speech model of your choice, let a speech recogniser write down when each word starts, and then:

```bash
python tools/voice/build.py TAKES_DIR PICK.json   # joins the lines, works out pauses and lips
npm run build
```

`TAKES_DIR` holds one WAV per line and `heard.json` with the word times, `PICK.json` names the take to use for each line.

The tools start a hidden Chrome and stop it if the computer runs low on memory. Set `CHROME` if yours is not in the usual macOS place. The picture tools in `tools/*.sh` also need Python with NumPy and OpenCV.

## What is not in here

- The raw city downloads, about 1 GB, and the MakeHuman base body. `data/city.bin` and `data/folk.bin` are the finished results.
- The scripts that shaped the two heads. They measure reference photos that are not ours to share. `data/riders.bin` is the finished result: geometry only, no photos.

## Credits

- Map: [NYC Open Data](https://opendata.cityofnewyork.us/) (building footprints, PLUTO, streets, sidewalks, plazas, parks, water, street trees) and the NYC 3D Building Model.
- People: shaped from the [MakeHuman](https://static.makehumancommunity.org/) base body (CC0).
- Radio: song previews and links from [Apple Music](https://music.apple.com/us), live streams of [Hot 97](https://www.hot97.com) and [WFUV](https://wfuv.org).
- [earcut](https://github.com/mapbox/earcut), [esbuild](https://esbuild.github.io/), [puppeteer](https://pptr.dev/).

The talk is parody. Neither man said any of it. The voices are comic impressions: computer voices designed from a written description. No recording of either man is in here or was used as a voice.

Not made or endorsed by Elon Musk, Jensen Huang, Tesla or NVIDIA. The riders are 3D models built in code. The MIT license covers this code, not anyone's name, likeness or trademark.

Made by Ranju ([Static Voiddd](https://github.com/static-voiddd)) and Alps ([Alps-is-Core](https://github.com/Alps-is-Core)) at [Ralpberry Labs](https://github.com/Ralpberry-Labs).
