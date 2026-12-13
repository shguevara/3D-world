# Benchmark

Measured on 12 December 2026, on one computer. Every number here is **measured** unless it is marked otherwise. Raw data: [benchmark.json](benchmark.json) and [docs/evidence/browser-tests.json](docs/evidence/browser-tests.json).

**Result:** the three required views ran at 55 frames per second on integrated graphics, which is the most this computer allowed at the time: an empty page reached 56. One frame takes about 8 ms to draw. The specification proposed 60 as the aim and 30 as the minimum.

These numbers are for the version with the second pass on textures and lighting. They replace the earlier set.

## Environment

| | |
|---|---|
| Processor | Intel Core i7-8550U, 8 logical cores, 15.9 GB memory |
| Graphics used | Intel UHD Graphics 620, through ANGLE and Direct3D 11 |
| Graphics not used | NVIDIA GeForce MX150 (present, not selected by the browser) |
| System | Windows 10 Pro 10.0.19045 |
| Browser | Microsoft Edge 159.0.4402.55, started by Playwright 1.66.0 |
| Display | 1920 × 1080 at 60 Hz |
| Three.js / Vite / Node.js | 0.187.0 / 8.4.2 / 26.15.0 |
| Build | Production build, served from the same computer |

## Method

- Window 1672 × 941, device pixel ratio 1. The 3D canvas is 1672 × 684 at the default "Balanced" quality and 1337 × 547 at "Light".
- Each view: load, let the camera arrive, 5 s warm-up, then a 30 s sample with the watch running at 1×.
- A frame time is the gap between two animation frames. The scene was drawn on every frame, and the automatic resolution step described below was switched off so that each row describes one setting. In normal use the app skips frames where nothing moves.
- A stall is a gap longer than 50 ms.
- "Empty page" is the same measurement with nothing to draw. It shows the ceiling set by the browser and the display.
- "Cost" draws 100 frames back to back and forces each one to finish, without waiting for the display. It is the best guide to how much room is left.
- "Draw and wait" times single draws on 60 further frames. It includes the cost of waiting, so it overstates a normal frame.

Repeat it with `npm run benchmark`. Set `HEADED=1` for a visible window.

## Frame times, visible window

This is the closer match to what a visitor sees, because frames are tied to the real display. Empty page: 55.7 frames per second, 18.0 ms.

| View | Quality | Frames per second | Median | 95th percentile | Longest | Stalls | Cost | Draw and wait, median / 95th |
|---|---|---:|---:|---:|---:|---:|---:|---:|
| Opening | Balanced | 55.3 | 18.1 ms | 18.2 ms | 19.3 ms | 0 | 8.0 ms | 13.9 / 23.9 ms |
| Transmission | Balanced | 55.4 | 18.1 ms | 18.2 ms | 19.2 ms | 0 | 7.9 ms | 13.3 / 17.8 ms |
| Escapement | Balanced | 55.4 | 18.1 ms | 18.2 ms | 18.4 ms | 0 | 7.7 ms | 13.8 / 14.2 ms |
| Opening | Light | 55.3 | 18.1 ms | 18.2 ms | 19.4 ms | 0 | 8.6 ms | 15.0 / 16.5 ms |
| Transmission | Light | 55.4 | 18.1 ms | 18.2 ms | 19.2 ms | 0 | 6.4 ms | 12.1 / 12.3 ms |
| Escapement | Light | 55.3 | 18.1 ms | 18.2 ms | 19.3 ms | 0 | 5.7 ms | 10.9 / 11.1 ms |

## Frame times, no visible window

Empty page: 55.9 frames per second, 17.9 ms.

| View | Quality | Frames per second | Median | 95th percentile | Longest | Stalls | Cost | Draw and wait, median / 95th |
|---|---|---:|---:|---:|---:|---:|---:|---:|
| Opening | Balanced | 55.3 | 18.1 ms | 18.2 ms | 18.3 ms | 0 | 8.6 ms | 14.8 / 22.8 ms |
| Transmission | Balanced | 55.3 | 18.1 ms | 18.2 ms | 19.3 ms | 0 | 8.5 ms | 13.1 / 18.0 ms |
| Escapement | Balanced | 55.3 | 18.1 ms | 18.2 ms | 19.9 ms | 0 | 7.5 ms | 12.9 / 13.7 ms |
| Opening | Light | 55.3 | 18.1 ms | 18.2 ms | 18.4 ms | 0 | 8.5 ms | 15.3 / 15.7 ms |
| Transmission | Light | 55.3 | 18.1 ms | 18.2 ms | 18.4 ms | 0 | 6.4 ms | 11.0 / 11.3 ms |
| Escapement | Light | 55.4 | 18.1 ms | 18.2 ms | 18.5 ms | 0 | 5.6 ms | 9.7 / 10.6 ms |

**How to read this.** Frames per second cannot show a difference here, because every view reached the ceiling. The ceiling itself was about 56 in this session and 60 in an earlier one on the same computer; the reason is unknown. "Cost" is the useful column: 7.5 to 8.6 ms at Balanced, of the 16.7 ms that 60 frames per second allow. A larger window or a sharper display costs more, as the next table shows.

## Before and after the second visual pass

The earlier version and this one, measured in turn in the same session, three rounds each. Cost of one frame at 1672 × 941 with a device pixel ratio of 1.25, shadows redrawn every time. Middle value of the three rounds.

| View | Before | After |
|---|---:|---:|
| Opening | 14.1 ms | 10.2 ms |
| Watch, separated | 13.0 ms | 11.0 ms |
| Movement | 15.1 ms | 14.9 ms |
| Mainspring | 13.9 ms | 12.3 ms |
| Gear train | 11.3 ms | 8.0 ms |
| Escapement | 9.1 ms | 6.6 ms |
| Behind the hands | 14.5 ms | 12.3 ms |

The richer surfaces cost less because their patterns are drawn once into textures at the start, and one lamp replaced three. The price is a slower start: 2.2 s instead of 1.9 s until ready (middle of 21 loads each).

The movement view is the tightest, at 14.9 of 16.7 ms.

## Scene size

| View | Draw calls, Balanced | Triangles, Balanced | Draw calls, Light | Triangles, Light |
|---|---:|---:|---:|---:|
| Opening | 37 | 86,636 | 23 | 52,136 |
| Transmission | 45 | 146,878 | 24 | 73,470 |
| Escapement and linked view | 37 | 47,430 | 26 | 33,386 |

Counts include the shadow pass. Light turns shadows off.

## Loading

| | |
|---|---|
| From opening the page to ready, local server | 2.1 to 2.9 s, except the first load of each run: 5.7 and 6.1 s |
| Interface code | 114 kB, 41 kB compressed |
| 3D code including Three.js, loaded second | 659 kB, 171 kB compressed |
| All files in the build | 1.8 MB, mostly font files for languages the page does not use |
| Loading over a real network | Unavailable, not measured |

## If a computer is slower

When drawing stays below about 24 frames per second, the app lowers the picture's resolution in steps, down to about 61%. Visitors can also choose Light, or diagrams. Timing, labels and controls stay the same.

A browser check confirms this by blocking every frame for 60 ms: the resolution fell to its lowest step and the watch still kept real time within 5%. That imitates a slow computer. It has **not been tried** on a real one.

## Coverage

| Area | Result |
|---|---|
| Tests of the mechanism, geometry and rate formula | 52 of 52 pass |
| Checks of the finished app in the browser | 50 of 50 pass |
| Chapters | 6 of 6 built |
| Core controls in the specification's table | All built and exercised by the browser checks |
| Optional items | Rate experiment built and tested. Ticking sound built; its on/off setting is tested, but nobody has listened to it |
| Protected rules (one state, ratios, timing, alternation, winding, phase order, continuity) | Tested, see [EVIDENCE_REPORT.md](EVIDENCE_REPORT.md) |

Not measured: other browsers, other computers, phones, the NVIDIA chip, frame times at High quality, battery use, and sessions longer than about 40 s per view.

The timings and the test results are from the same, final version of the app.

## Pictures

Taken from the production build with `npm run screenshots`.

| Required view | File |
|---|---|
| Opening | [01-opening-hero.png](docs/evidence/01-opening-hero.png) |
| Revealed movement | [02-revealed-movement.png](docs/evidence/02-revealed-movement.png), [03-beneath-the-dial.png](docs/evidence/03-beneath-the-dial.png) |
| Mainspring cutaway | [04-mainspring-cutaway.png](docs/evidence/04-mainspring-cutaway.png) |
| Gear train | [05-gear-train.png](docs/evidence/05-gear-train.png) |
| Escapement, entry pallet | [06-escapement-entry-pallet.png](docs/evidence/06-escapement-entry-pallet.png) |
| Escapement, exit pallet | [07-escapement-exit-pallet.png](docs/evidence/07-escapement-exit-pallet.png) |
| Final complete watch | [08-final-complete-watch.png](docs/evidence/08-final-complete-watch.png) |
| Narrow layout | [11-narrow-layout.png](docs/evidence/11-narrow-layout.png), [12-narrow-opening.png](docs/evidence/12-narrow-opening.png) |

Also taken: [09-behind-the-hands.png](docs/evidence/09-behind-the-hands.png), [10-rate-experiment.png](docs/evidence/10-rate-experiment.png), [13-diagram-mode.png](docs/evidence/13-diagram-mode.png).
