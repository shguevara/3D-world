# BMX Racing · Arroyo Open and Cantera del Cóndor

A small model of a very busy race. Arroyo Open starts with 60 riders on red clay. **Maps** opens a second course, Cantera del Cóndor. Watch the field split between two dirt rollers and the steel ramp at La Cornisa. Riders choose whether to jump straight, fold the bike sideways in a tabletop or stretch a leg out in a one-footer.

[See the two jumps and the release tests](docs/CANTERA.md) · [Inspect the original race](docs/RETROSPECTIVA-BMX-01.md)

[Browse 15 scenes and the recording](docs/Review.html) · [Watch the 25-second film](evidence/arroyo-open.webm) · [Read the test report](docs/VALIDATION.md)

## Run

**Offline** — Open [Arroyo-Open.html](Arroyo-Open.html) in a current desktop browser with WebGL 2 hardware acceleration. The standalone edition contains Three.js and all asset generators. It uses no network resources.

**Development** — The tested local toolchain is Node.js 26.15.0 and npm 11.21.3 on Windows. Use Node 24 or newer with native TypeScript support for the simulation tests.

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite, normally [127.0.0.1 on port 5173](http://127.0.0.1:5173/). Use Ctrl+C to stop it. In PowerShell, use `npm.cmd` in place of `npm` if script execution is restricted.

## Watching a heat

Arroyo starts 64 seconds into a seeded race. Opening `?map=cantera` starts with 10 riders at 10.5 seconds, just before the first descent. The **Maps** button switches courses with the current rider count, seed and graphics quality. Race settings let you change all three and start a fresh heat.

Press **R** to watch the same field launch from the starting grid. The first gate crossing begins lap one. Finishers roll on while the remaining riders finish. A new heat reshuffles the grid after a short result hold. Plate numbers, colors and rider characteristics follow the rider across heats.

| Action | Control |
| --- | --- |
| Orbit, pan, zoom | Left drag, right drag or Shift-drag, mouse wheel |
| Follow | Click a rider, or select their row in the standings |
| Examine a rider | Follow, then press **5**. Orbit and zoom while paused. |
| Return to overview | Click the event logo or press **Home** |
| Switch cameras | **1** overview, **2** diagonal, **3** tactical, **4** trackside, **5** inspect, **6** follow, **7** cinema |
| Jump cam | **8** in Cantera follows the high line through the landing |
| Change course | **M** or the map button |
| Toggle cinema | **C** or the video camera button |
| Pause or resume | **Space** or the transport button |
| Replay from the gate | **R** or the restart arrow |
| Slow down or speed up | Speed menu, from 0.25× to 4× |
| Show standings | **L** or the podium button |
| Configure a heat | **S** for rider count, race seed, graphics and diagnostics |
| Hide or restore the interface | **H** or the eye button. Move to the lower right to find it when hidden. |
| Full screen | **F** or the expand button, where the browser permits it |
| Dismiss panels or release follow | **Esc** |

For a closer look at the competition, try the trackside camera at 0.5× as the field reaches the creek. Look for a rider staying low inside the ramp while another lifts off from the deck.

## Reproduce a scene

URL query options work on the standalone and Vite editions. Times include the 2.5-second countdown. Rider indices begin at zero, one less than the displayed plate. Use the default seed 431 unless specified.

| View | Query to append |
| --- | --- |
| Two riders in the air | `?map=cantera&n=10&seed=431&start=16.95&still` |
| La Cornisa from the side | `?map=cantera&n=60&view=Trackside&start=17.15` |
| Straight jump | `?map=cantera&view=Follow&r=1&start=24.5&still` |
| Starting pack | `?n=100&seed=912&start=0&still` |
| Crossing from the bank | `?view=Trackside&start=19.92&still&clean` |
| Midair inspection | `?view=Inspect&r=39&start=17.475&still` |
| Fall, recovery and rejoin | `?view=Follow&r=27&start=27.4` |
| Other side of the venue | `?reverse&start=49&still` |
| Automatic direction | `?view=Cinema` |

Use `quality=0` for economy, `quality=1` for balanced and `quality=2` for high. Omit `still` to let time run. Press **H** to restore controls after a clean start.

## Build and verify

```sh
npm test
npm run simulate
node tests/quarry-sweep.mjs
npm run build
node tools/portable.mjs
npm run preview
```

The production directory is `dist/`. The standalone generator creates `dist/Arroyo-Open.html`. Copy that file to the project root to refresh the included edition. The test suite imports the simulation directly. The longer sweep writes JSON reports and a four-heat trace under `evidence/`. Keep the gallery in `docs/` beside the original folder structure. Open it directly or use [the local review page](http://127.0.0.1:5173/docs/Review.html) on the development server.

Run `node tools/audit.mjs` to validate the supplied release package, its local links, the portable file digest, the saved media and the frame statistics. The audit expects the original release digest in the log. An intentional change to the application will produce a new digest.

With the development server running, open [the benchmark sequence](http://127.0.0.1:5173/?suite). Leave the tab visible and do not interact during the run. It takes about nine minutes. Each population gets a three-second warm-up and one minute on the same camera path. The initial 60-rider run continues to five minutes. Results are saved locally under `evidence/`. The in-app diagnostics display a live snapshot. The benchmark report uses all recorded frames.

Development-only queries `capture=example` and `film=25` save a first-frame JPEG named `example.jpg` and a 25-second canvas-only WebM respectively. The bench, capture and recording hooks are disabled in production. The Vite middleware accepts only local same-origin inspection requests, fixed extensions and restricted names. Reusing an evidence name replaces its file.

## Raspberry Pi

The [release instructions](pi/README.md) describe the dedicated BMX service on port 4300. It serves the same self-contained HTML at `/demo/bmx/`.

## Project material

- [Retrospectiva de BMX-01 y devolución del usuario (ES)](docs/RETROSPECTIVA-BMX-01.md)
- [Production plan](BMX-01-PLAN.md)
- [Runtime architecture and asset production](docs/PRODUCTION.md)
- [Testing, benchmarks and limitations](docs/VALIDATION.md)
- [Execution log and checkpoints](docs/LOG.md)
- [Rendered frames and raw measurements](evidence/)
