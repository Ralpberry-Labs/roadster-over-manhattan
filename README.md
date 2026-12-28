# Uptown & Straight Up

![The Roadster passes the Statue of Liberty on its way to Manhattan](docs/harbour.jpg)

Elon Musk drives, Jensen Huang waves, and a gas-thruster Roadster flies them over all of Manhattan. Two more passengers ride in the rear seats.

**Portrait assets** are included in `src/cast.bin`. Run `npm run build` to play and `node tools/check-heads.mjs` to verify the meshes. Press J for close-ups. The pack contains two rear head meshes with expression targets, a fabric swatch and the rigged wardrobe. Both front faces use the existing rider geometry and procedural skin shading.

To regenerate the rear heads, install the MakeHuman base mesh and expression targets (CC0) under `data/mh/makehuman/data` and run Blender 5.2 from the project root. Optional local files `likeness/ref0.png` and `likeness/ref1.png` supply skin pigment variation on the cheeks and forehead. The public build needs neither photo. Regenerating without them uses procedural colors.

```sh
blender -b --factory-startup --python-exit-code 1 -P tools/rear-heads.py
node tools/pack-rear.mjs
```

The outputs in dist are Atelier.blend, Atelier.glb and cast.bin. To use a revised pack, copy the generated portraits.bin to src before running npm run build. The game adds procedural hair, skin and cornea shading to the vertex colors. The Blender and glTF previews use vertex colors alone.

Press T once from dusk for Midnight, or open with ?night. V cycles through the rear seats, front seats and chase view. G parks nearby and brings the four riders out together. Walk with WASD or the left stick, run with E, drag to turn the view, and walk through all three flowers. V switches to a group camera and Z waves. G returns everyone to the car from anywhere. Space takes off. The new 3D characters and walks require WebGL2.

The map rotates with the camera on foot. The white dot marks the car. Pink dots are flowers and green dots are collected. At dusk, look for suspended lilies, a ringed planet and colored trim on the towers.

The streets, the buildings and their heights come from New York City's own open data. Everything on top of that is made here: the light, the clouds, the harbour and its ferries, the traffic, the New Yorkers, the leaves on the grass.

| | |
| --- | --- |
| ![SoHo](docs/soho.jpg) | ![Washington Square](docs/arch.jpg) |
| ![One World Trade Center](docs/tower.jpg) | ![The Chrysler Building](docs/spire.jpg) |

![The two riders](docs/riders.jpg)

These pictures are film frames: the same code, drawn slowly at full quality. The live flight is softer.

## Fly it

Play it at **[roadster-over-manhattan.pages.dev](https://roadster-over-manhattan.pages.dev)**, on any phone or computer, in any browser. Without a graphics chip the processor draws the city.

It starts at dusk and on autopilot. Touch any control and the car is yours; press P to hand it back. The car looks a few seconds ahead all the time and steers around buildings, bridges, trees, traffic, people and the ground, whoever is flying, so you can aim it at anything.

When you drive, nothing drives for you: the car goes where you point it and stops where it touches a building, a street object or another car. People are the one exception, they step aside with a little jump and nobody is ever run over. Going forward holds it in the air: let go of W and it sinks slowly and settles on whatever is below; once it stands, W drives it along the street like a car, Space or W, then W held lifts it off again. Autopilot still flies and dodges by itself.

| Key | Does |
| --- | --- |
| W or ↑ | Go forward and keep the height. Let go: it sinks slowly. Keep holding: it never stops getting faster. W, then W held: up |
| S | Down, fast. On the road: brake, then back up. B brakes in the air |
| A, D or ←, → | Steer |
| Space | Up: tap for a little, hold for more and more |
| ↓, Shift or X | Down, the same way, right where you are: it waits only for people and cars |
| Tap, then hold | Full speed at once: Space up, Shift down |
| E or N | Nitro |
| K | The controls on the screen, on or off; the Controls button does the same |
| P | Autopilot on or off |
| Mouse | Drag to look around, wheel to move closer or farther |
| C, T, Q | Camera, time of day, quality |
| R, M | Radio station, sound |
| 1 to 9 | Jump to a landmark |
| H, ? | Hide everything, show places and keys |

Let go of everything and it slows down and sinks. On a phone the left thumb is a stick (left, right, up, down) and the right thumb has Go, Brake, Nitro, Up and Down; all of it is always on the screen. On a computer the Controls button shows the same controls, and they work with the mouse too. Gamepads work too.

A full tank of nitro burns for seven seconds and fills up again in six. Flying close past something at speed tops it up. It works on autopilot too. If your device is set to reduce motion, the camera stays calm.

The Roadster is electric, but it sounds like a V8 with a turbo. No recording is involved: the engine, its backfires and the nitro are calculated on your device when you start.

The two of them talk while you fly, about cup holders, leather jackets and first principles. They react to your driving and to what is going by, from the banana taking selfies on Times Square to the tomatoes on the roofs. More than 140 short pieces, most of them only a few seconds long. On autopilot the camera swings round to their faces for every other conversation.

The car radio plays quietly: songs about New York, plus hits by Kanye West and Drake, as 30-second previews streamed from Apple Music, then the live streams of Hot 97 and WFUV. No music is stored here, so the radio needs a connection. Everything else works offline.

### Quality

Every computer starts at Best. If the measured speed says it cannot keep up, the picture first gets a little softer and only then drops to High, Medium or Light. Press Q, or add `?q=0` (Light) to `?q=3` (Best) to the address, to fix a level. Phones time a few frames while loading and start at the best level they can hold.

It is a heavy page: up to about 3 GB of graphics memory at Best, about 0.7 GB at Light. Phones were only tested in Chrome's phone mode on a Mac, not on real ones yet. Safari and Firefox on computers are turned away, because a Mac crashed during testing while the page was open in Safari's engine; the cause is not proven.

### Build it

You need Node 20.11 or newer.

```bash
npm install
npm run build
```

Then open `dist/index.html`. It is one file. `node tools/fly.mjs ram` runs the crash test: a robot flies at walls on purpose while a second check looks for contact. `node tools/motor.mjs` writes a test drive of the engine to a sound file.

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
| Nitro: the tank, the flames, light trails, camera kick | `src/nitro.js`, long-exposure blur in `src/render.js` |
| The engine sound: eight cylinders, two exhausts, a gearbox | `src/motor.js`, `tools/motor.mjs` |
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

# the story cut: eight long takes over a song you own
python tools/voice/story.py SONG 85.921
sh tools/story.sh
```

## Change what they say

Edit `tools/voice/script.txt`: who speaks, how it is played, the words. Record every line with a voice or a speech model of your choice, let a speech recogniser write down the words with their times, and put both in one folder: `s00_0.wav` and so on (`python tools/voice/talk.py` lists the numbers), plus `heard.json`. Then:

```bash
python tools/voice/build.py FOLDER PICK.json   # levels, the words on screen, the lips
npm run build
```

`PICK.json` says which recording to use for which line. Ours are not included.

The tools start a hidden Chrome and stop it if the computer runs low on memory. Set `CHROME` if yours is not in the usual macOS place. The picture tools in `tools/*.sh` also need Python with NumPy and OpenCV.

## What is not in here

- The raw city downloads, about 1 GB, and the MakeHuman base body. `data/city.bin` and `data/folk.bin` are the finished results.
- The scripts that shaped the two heads. They measure reference photos that are not ours to share. `data/riders.bin` is the finished result: geometry only, no photos.

## Credits

- Map: [NYC Open Data](https://opendata.cityofnewyork.us/) (building footprints, PLUTO, streets, sidewalks, plazas, parks, water, street trees) and the NYC 3D Building Model.
- People: shaped from the [MakeHuman](https://static.makehumancommunity.org/) base body (CC0).
- Radio: song previews and links from [Apple Music](https://music.apple.com/us), live streams of [Hot 97](https://www.hot97.com) and [WFUV](https://wfuv.org).
- [earcut](https://github.com/mapbox/earcut), [esbuild](https://esbuild.github.io/), [puppeteer](https://pptr.dev/).

The talk is parody. Neither man said any of it. The voices are comic impressions: made-up computer voices, designed from a written description. No recording of either man is in here or was used as a voice.

Not made or endorsed by Elon Musk, Jensen Huang, Tesla or NVIDIA. The riders are 3D models built in code. The MIT license covers this code, not anyone's name, likeness or trademark.

Made by Ranju ([Static Voiddd](https://github.com/static-voiddd)) and Alps ([Alps-is-Core](https://github.com/Alps-is-Core)) at [Ralpberry Labs](https://github.com/Ralpberry-Labs).
