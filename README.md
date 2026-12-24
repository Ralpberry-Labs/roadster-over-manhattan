# Uptown & Straight Up

![The Roadster passes the Statue of Liberty on its way to Manhattan](docs/harbour.jpg)

Elon Musk drives, Jensen Huang waves, and a gas-thruster Roadster flies them over all of Manhattan. A fan-made tribute that runs in your browser and is drawn entirely by code: no game engine, no photo textures, no recorded sound.

The streets, the buildings and their heights come from New York City's own open data. Everything on top of that is made here: the light, the clouds, the harbour and its ferries, the traffic, the New Yorkers, the leaves on the grass.

| | |
| --- | --- |
| ![SoHo](docs/soho.jpg) | ![Washington Square](docs/arch.jpg) |
| ![One World Trade Center](docs/tower.jpg) | ![The Chrysler Building](docs/spire.jpg) |

![The two riders](docs/riders.jpg)

These pictures are film frames: the same code, drawn slowly at full quality. The live flight is softer.

## Fly it

Play it at **[roadster-over-manhattan.pages.dev](https://roadster-over-manhattan.pages.dev)**, in Google Chrome or Microsoft Edge 159 or newer on a computer.

To build it yourself you need Node 20.11 or newer, and Google Chrome or Microsoft Edge 159 or newer on a computer.

```bash
npm install
npm run build
```

Then open `dist/index.html` in Chrome or Edge. It is one file and works offline.

This is a work in progress. The live flight uses about 3 GB of graphics memory, and on an Apple M5 Pro it runs at about 30 frames a second at 1280 × 760, lowering its own sharpness to keep up.

There are four quality levels: Light, Medium, High and Best. The page guesses one from your computer and follows the measured speed from there. Press Q, or add `?q=0` to `?q=3` to the address, to fix one. Slow computers have not been tested yet.

Safari, Firefox, phones and browsers inside other apps are turned away before any 3D starts. The page is heavy, and a Mac crashed during testing while it was open in Safari's engine. The cause is not proven, so it stays off there.

## Controls

| Key | Does |
| --- | --- |
| Mouse, arrows or W A S D | Steer and climb |
| Space or click | Boost |
| Shift | Brake and hover |
| C, T, P, F, M | Camera, time of day, autopilot, film, sound |
| Q | Quality: automatic, or Light to Best |
| 1 to 9 | Jump to a landmark |
| H, ? | Hide everything, show places and keys |

## How it is made

| Part | File |
| --- | --- |
| Buildings, streets and trees from public city data | `tools/prep.mjs`, `data/city.bin`, `src/city.js` |
| Renderer in plain WebGL2: traced bounce light, reflections, sun shafts, soft shadows | `src/render.js`, `src/lib.glsl.js` |
| Sky and clouds | `src/sky.js` |
| Windows with rooms behind them, brick, stone, shopfronts | `src/facade.glsl.js`, `src/signs.js` |
| Landmarks and bridges | `src/marks.js`, `src/arch.js`, `src/flat.js`, `src/times.js`, `tools/liberty.py` |
| Harbour: islands, shores, ferries, tugs, sailboats, gulls | `src/shore.js`, `src/boats.js` |
| Grass, fallen leaves and trees | `src/grass.js`, `src/trees.js` |
| Traffic and New Yorkers | `src/sim.js`, `src/cars.js`, `src/folk.js`, `tools/cars.py`, `tools/folk.py` |
| Street and roof furniture | `src/life.js`, `src/props.js` |
| The car, its thrusters and the two riders | `src/roadster.js`, `src/gas.js`, `src/people.js`, `src/riders.js`, `src/hero.js` |
| Flying, autopilot, page | `src/game.js`, `src/fly.js`, `src/index.html` |
| The 13 film shots | `src/film.js` |
| Score and sound effects, synthesised | `tools/score.mjs` |
| Parody small talk: script, voices, mix | `tools/voice/` |

## Make the film

68.6 seconds, rendered from the same code. Needs `ffmpeg` and about 7 GB of free memory, so close other 3D pages first.

```bash
node tools/cues.mjs                  # flight data for the sound
node tools/score.mjs                 # score and sound effects
python tools/voice/base.py KOKORO    # base voices, blended from stock computer voices
python tools/voice/act.py FISH       # a speech model acts the lines
python tools/voice/mix.py WHISPER    # picks takes, mixes the talk under the picture
node tools/film.mjs all 2560 1440 24 30
sh tools/join.sh                     # film/uptown-and-straight-up.mp4 and a small copy
```

The tools start a hidden Chrome and stop it if the computer runs low on memory. Set `CHROME` if yours is not in the usual macOS place. The picture tools in `tools/*.sh` also need Python with NumPy and OpenCV.

## What is not in here

- The raw city downloads, about 1 GB, and the MakeHuman base body. `data/city.bin` and `data/folk.bin` are the finished results.
- The scripts that shaped the two heads. They measure reference photos that are not ours to share. `data/riders.bin` is the finished result: geometry only, no photos.

## Credits

- Map: [NYC Open Data](https://opendata.cityofnewyork.us/) (building footprints, PLUTO, streets, sidewalks, plazas, parks, water, street trees) and the NYC 3D Building Model.
- People: shaped from the [MakeHuman](https://static.makehumancommunity.org/) base body (CC0).
- [earcut](https://github.com/mapbox/earcut), [esbuild](https://esbuild.github.io/), [puppeteer](https://pptr.dev/).

The small talk is parody. Neither man said any of it, and the voices are comic impressions built from stock computer voices, not recordings or clones of theirs.

Not made or endorsed by Elon Musk, Jensen Huang, Tesla or NVIDIA. The riders are 3D models built in code. The MIT license covers this code, not anyone's name, likeness or trademark.

Made by Ranju ([Static Voiddd](https://github.com/static-voiddd)) and Alps ([Alps-is-Core](https://github.com/Alps-is-Core)) at [Ralpberry Labs](https://github.com/Ralpberry-Labs).
