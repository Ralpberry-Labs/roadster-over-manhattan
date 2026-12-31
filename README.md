# Uptown & Straight Up

![The Roadster passes the Statue of Liberty on its way to Manhattan](docs/harbour.jpg)

Elon Musk drives, Jensen Huang waves, and a gas-thruster Roadster flies them over all of Manhattan. Two friends ride in the rear seats: one in red and gold, one in light blue. They are invented characters.

**Get out and walk.** Land anywhere, on a street, a roof, in the park or on a bridge, and press G. All four get out. Take any of them, walk the city, go into lobbies, pizzerias and coffee shops, order something, sit down and eat, buy a hot dog at a cart, rest on a park bench, ride the elevator up to the roof. The car waits where you left it. Call it from anywhere and it comes back at light speed and lands beside you.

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

On foot:

| Key | Does |
| --- | --- |
| G | Get out. Later: call the car, and get in when it is close |
| W, A, S, D or the left stick | Walk |
| E | Run |
| Mouse | Drag to look around, wheel to move closer |
| F or Enter | Do what the yellow button says: go inside, order, sit down, ride up |
| X | Lead with the next one of the four |
| V | Look at the group from the front |
| Z | Wave |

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

Then open `dist/index.html`. It is one file. `node tools/fly.mjs ram` runs the crash test: a robot flies at walls on purpose while a second check looks for contact. `node tools/crew-check.mjs` walks the four through the city (parts: places, street, rooms, roof, bridge) and `node tools/bridge.mjs FULL_PATH/dist/index.html` drives off the Brooklyn Bridge 240 times. `node tools/motor.mjs` writes a test drive of the engine to a sound file. `node tools/giveup.mjs` plays a phone whose graphics chip is slow or gives up while the game starts, and checks that it still comes up in 3D where it can.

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
| Walking, the car that comes when called, rooms, food | `src/walk.js`, `src/warp.js`, `src/room.js`, `src/meal.js` |
| Bridges as plain numbers: roadways, ramps, walkways | `src/decks.js` |
| The two in the back: skin, eyes, hair and dresses that move | `src/women.js`, `tools/women/` |
| The clothes and bodies of all four on foot | `src/crew.js` |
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
- The drawings of the two in the back. `tools/women/` measures them (put them in a folder and name it in `SHEETS`); `data/women.bin` is the finished result.
- The scripts that shaped the two heads. They measure reference photos that are not ours to share. `data/riders.bin` is the finished result: geometry only, no photos.

## Credits

- Map: [NYC Open Data](https://opendata.cityofnewyork.us/) (building footprints, PLUTO, streets, sidewalks, plazas, parks, water, street trees) and the NYC 3D Building Model.
- People: shaped from the [MakeHuman](https://static.makehumancommunity.org/) base body (CC0).
- Radio: song previews and links from [Apple Music](https://music.apple.com/us), live streams of [Hot 97](https://www.hot97.com) and [WFUV](https://wfuv.org).
- [earcut](https://github.com/mapbox/earcut), [esbuild](https://esbuild.github.io/), [puppeteer](https://pptr.dev/).

The talk is parody. Neither man said any of it. The voices are comic impressions: made-up computer voices, designed from a written description. No recording of either man is in here or was used as a voice.

Not made or endorsed by Elon Musk, Jensen Huang, Tesla or NVIDIA. The riders are 3D models built in code. The MIT license covers this code, not anyone's name, likeness or trademark.

Made by Ranju ([Static Voiddd](https://github.com/static-voiddd)) and Alps ([Alps-is-Core](https://github.com/Alps-is-Core)) at [Ralpberry Labs](https://github.com/Ralpberry-Labs).
