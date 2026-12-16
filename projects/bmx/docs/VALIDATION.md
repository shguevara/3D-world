# Arroyo Open · Verification

15 December 2026 · [Review the captures](Review.html) · [Watch the race](../evidence/arroyo-open.webm) · [Reproduce a moment](../README.md)

**The release passed the local 60-rider target.** The finished model ran for 300.015 seconds at 41.04 FPS. The 95th percentile frame interval was 33.4 ms. The three-lap races ran at 1×, recorded 180 finishes, restarted three times and entered heat four. The 46 falls and 46 remounts include the initial advance to a busy part of the first heat. No heat hit the safety timeout.

## Measured rendering performance

Windows desktop, Intel Core i7-8550U, 16 GiB RAM, integrated Intel UHD Graphics 620 using ANGLE Direct3D 11. In-app Chromium identified as Chrome 159.0.0.0. The drawing buffer was 1,280 × 720 at pixel ratio 1 with balanced graphics. Runs used the release application code at `7ce5ae0` served through Vite to enable instrumentation. Seed 431, 1× playback, 49-second initial advance, three seconds warm-up per population. The camera spent 20 seconds each on the overview, east bend and trackside crossing, including the transitions. The 60-rider test continued directly into Cinema for four more minutes. The one-minute sample is included in the five-minute run.

| Riders and raw data | Seconds | Frames | FPS | Median ms | p95 ms | p99 ms | Worst ms | Tick ms | CPU ms/frame | Draws | Triangles | JS MiB |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| [1](../evidence/run-1.json) | 60.03 | 2,806 | 46.74 | 16.7 | 33.4 | 33.4 | 33.5 | 0.017 | 2.63 | 73 | 839,707 | 73 |
| [10](../evidence/run-10.json) | 60.02 | 2,780 | 46.32 | 16.7 | 33.4 | 33.4 | 66.5 | 0.052 | 2.97 | 75 | 862,564 | 73 |
| [30](../evidence/run-30.json) | 60.03 | 2,691 | 44.83 | 16.7 | 33.4 | 33.5 | 33.6 | 0.114 | 3.24 | 77 | 929,605 | 72 |
| [60](../evidence/run-60.json) | 60.03 | 2,514 | 41.88 | 16.7 | 33.4 | 33.5 | 66.6 | 0.295 | 5.26 | 80 | 1,014,290 | 99 |
| [100](../evidence/run-100.json) | 60.02 | 2,519 | 41.97 | 16.7 | 33.4 | 33.5 | 49.9 | 0.399 | 6.62 | 81 | 1,151,421 | 75 |
| [60](../evidence/soak-60.json) | 300.015 | 12,313 | 41.04 | 16.8 | 33.4 | 33.5 | 66.7 | 0.297 | 5.88 | 86 | 1,125,297 | 81 |

The test recorded zero frames while the document was hidden. The reported simulation rate rounded to 1.00× at each population. Frame intervals use animation timestamps. CPU time covers simulation, pose generation, scene updates, UI and draw submission. Tick time covers one fixed simulation step. Draws and triangles are frame averages from Three.js renderer counters. The final JavaScript heap snapshot is a coarse browser estimate and fluctuates with garbage collection. GPU time, VRAM, whole-process memory, clock throttling and power state were unavailable. These are single-machine runs. Some cold-restore work ran during the longer Cinema segment. Other desktop activity and different refresh intervals affect comparisons.

### Cost of the visual changes

| 12-second overview | FPS | Median / p95 ms | Draws | Triangles |
| --- | ---: | ---: | ---: | ---: |
| [First populated version](../evidence/first-pass.json) | 47.24 | 17.9 / 35.6 | 80 | 1,090,535 |
| [Simplified distant rigs and reduced shadow work](../evidence/base-revised-overview.json) | 48.75 | 17.9 / 35.6 | 73 | 881,273 |
| [Release with denser foliage, spectators and service details](../evidence/revised-overview.json) | 40.49 | 16.8 / 33.4 | 81 | 981,348 |

The first optimization removed about 19% of the submitted triangles. The added details brought the final count to about 10% below the first version. The [earlier five-minute run](../evidence/base-soak-60.json) averaged 46.96 FPS. The final build averaged 41.04, with lower p95 time and a higher average frame interval. I kept the added detail because the 30 FPS, 42 ms p95 and 0.65 ms per tick targets still held. The change in browser timing cadence and scene workload preclude assigning an exact cost to an individual feature. The earlier matched tests are preserved as `base-run-*.json`.

## Race verification

**Nine automated checks passed**, including a clean install in a separate directory. Run `npm test` to check wraparound coordinates, grid separation up to 100 bikes, equivalent state after 1,680 ticks at each of five playback rates with pauses, four automatic solo heats, gravity and jump range, 15,505 steering and contact configurations, race events and recovery, a late-finisher regression and a deliberate stall that exercises the watchdog.

`npm run simulate` also runs the [population sweep](../tests/sweep.mjs) and [crossing trials](../tests/lines.mjs). The [saved sweep](../evidence/simulation.json) covers 15 complete heats, with 603 finishes from 603 starters, 176 falls and remounts, 15 automatic restarts and zero timeouts. No rider was immobile below 0.25 m/s for 15 seconds after launch. The longest measured stop was 10.517 seconds at 100 riders on seed 912.

| Field | Winning plates for seeds 431, 912, 4107 | Persistent passes per heat | Falls per heat | Contacts per heat |
| ---: | --- | ---: | ---: | ---: |
| 1 | 1, 1, 1 | 0 | 0–1 | 0 |
| 10 | 7, 9, 6 | 28–39 | 1–3 | 4–5 |
| 30 | 27, 26, 29 | 229–292 | 5–12 | 41–57 |
| 60 | 59, 39, 28 | 655–779 | 13–20 | 154–197 |
| 100 | 91, 13, 60 | 1,402–1,477 | 32–35 | 426–933 |

A counted pass begins with two active, upright riders on the same lap exchanging order within 5.5 m laterally. The new leader of the pair must still be ahead after a second, with both upright. A pair has a two-second cooldown. Several individual passes can arise in a single pack maneuver. Contact counts reflect filtered proximity impulses, including glancing touches. They can recur, especially in 100-rider congestion. The jump counter includes short hops over 0.15 s and rollouts after the finish. The [solo trace](../evidence/solo-trace.csv) records four complete heats with pitch, speed, support height, flight and fall state by tick.

### Wheel support and alternate routes

- On 358,491 grounded, upright samples from the 60-rider heat, the original support estimate exceeded 20 mm on 8,216 samples with 347 runs of three or more. Refitting the two hubs after steering brought the maximum measured residual to 0.227 mm. This measures the analytical axle support targets. Tire tread, lean, interpolation, the metal deck and a triangulated surface add visible deviations.
- The separate [mesh check](../evidence/lines.json) samples centroids and edge midpoints of triangles reconstructed from the driving strip. Across 232,960 samples, the 99th percentile was 9.76 mm. Redistributing lateral samples changed the [original](../evidence/lines-initial.json) maximum of 22.23 mm to 18.32 mm and reduced the number above 20 mm from 47 to zero. The decorative raised boards are outside that measurement.
- Two riders started side by side 2 m before the lip. They held their lines through 15 m beyond it, then swapped sides in a repeat trial. Both could roll across at 3 m/s. At 8 m/s the inside took 2.217 s and the high route took 2.333–2.350 s. At 10 m/s the high route won, 1.750 s against 1.800 s, and also won both 12 m/s runs. These are controlled trials. Free racing also involves traffic, individual power and braking.

## What the camera showed

The image supplied with the brief set the footprint, camera angle, warm neutral background, earth palette and location of the major landmarks. The [video reference](https://x.com/loktar00/status/2132715665010090450/video/1) suggested a wide survey, a close contest and a return to the model. The live director selects from the current race, so the subject and precise shot timing can vary. The [silent recording](../evidence/arroyo-open.webm) is a browser capture of the running canvas at 1,280 × 720. The recorder requested 30 FPS for 25 seconds. The resulting VP9 WebM has 527 frames over 24.42 seconds between the first and last timestamps, about 21.54 FPS. Capture and real-time rendering have different costs.

All stills below are actual WebGL output at 60 riders, seed 431. Times are seconds since staging. The initial countdown covers 150 ticks. Tick is rounded elapsed seconds × 60 minus 150, for heat one. Balanced frames are 1,280 × 720, high frames 1,600 × 900. Raw captures exclude the HTML overlay. Pairs in the [gallery](Review.html) use matched times, seed and camera preset. The early race tuning and the height of the trackside camera changed during refinement.

| Frame | Camera and subject | Seconds | Tick | Quality |
| --- | --- | ---: | ---: | --- |
| [opening](../evidence/opening.jpg) | Overview | 64 | 3690 | High |
| [overview](../evidence/overview.jpg) | Overview | 49 | 2790 | Balanced |
| [aerial](../evidence/aerial.jpg) | Three-quarter | 22 | 1170 | High |
| [reverse](../evidence/reverse.jpg) | Overview turned 180° | 49 | 2790 | High |
| [tactical](../evidence/tactical.jpg) | Tactical | 30 | 1650 | Balanced |
| [pack](../evidence/pack.jpg) | Follow 40 | 2.6 | 6 | High |
| [rider](../evidence/rider.jpg) | Inspect 40, approach | 17.11 | 877 | Balanced |
| [air](../evidence/air.jpg) | Inspect 40, flight | 17.475 | 899 | High |
| [landing](../evidence/landing.jpg) | Inspect 40, landing | 17.95 | 927 | High |
| [crossing](../evidence/crossing.jpg) | Trackside | 19.92 | 1045 | Balanced |
| [fall](../evidence/fall.jpg) | Inspect 28, slide | 29.8 | 1638 | High |
| [remount](../evidence/remount.jpg) | Inspect 28, reach | 31.38 | 1733 | High |
| [seat](../evidence/seat.jpg) | Inspect 28, seat | 31.81 | 1759 | High |
| [rejoin](../evidence/rejoin.jpg) | Inspect 28, rejoin | 33 | 1830 | High |
| [paddock](../evidence/paddock.jpg) | Development pit camera | 48 | 2730 | High |

The front edge, far stands, padded fencing, raised double and worn turns remain legible from the opening and reverse angles. In the follow shots the wheels remain open, numbers are readable and riders tuck during flight. The low view exposed weak grip alignment and a disconnected remount. The [decision log](LOG.md) links the before and after frames. The audience and vehicles retain miniature proportions and become visibly simpler than the racing rigs when examined closely.

## Interaction and packaging checks

I opened the gallery in the desktop browser, moved the comparison slider, played the WebM and jumped from the flight frame into the same paused 3D scene. In the standalone build I orbited behind plate 40, resumed at 0.5×, switched to follow, moved to 2×, hid and restored the overlay, and followed the rider back around to the jump. I also exercised the gate restart, camera menu, standings, diagnostics, 100-rider configuration, 0.25× and 4× during development. The standalone page ran from the local HTTP preview. The in-app browser blocked direct file URLs, so direct disk launch remains unverified. The release audit checks that the standalone HTML contains its scripts and assets and that the rebuilt file matches the saved digest.

## Coverage and limits

| Area | Status | Scope |
| --- | --- | --- |
| Three-dimensional world and assets | Implemented | Full cutaway with a sealed base, two banked bends, tabletop, raised double, rolling inside route, rear rhythm section, gantry, grid, stands, paddock, vegetation, spectators, flags, wear and dust. |
| Competition | Implemented | 1–100 riders, persistent identities per seed, reaction and skill variation, line choices, attempts to defend or pass, contact, falls, variable recovery, timed finishes and automatic restarts. |
| Viewer | Implemented | Free orbit, pan, zoom, seven camera modes, rider picking, standings, pause, replay, five speeds, field and seed controls, quality presets, diagnostics and hidden interface. Full-screen access depends on browser policy. |
| Contact and animation fidelity | Partial | Course-coordinate movement, analytical support, simplified traction and impact response, articulated poses and procedural falls. Dense contact can produce temporary wheel, frame or limb intersections. Feet and hands can slide during release and recovery. |
| Camera and environmental fidelity | Partial | Camera lifting handles the terrain and large structures. A nearby rider, rail, flag or tree can cross the sightline. Picking uses projected rider position and can select a visually occluded rider. Crowd reactions are local gestures. Workers use designated paths. Fine mechanical work at each station is implied by the props. |
| Optional techniques absent | Unimplemented | No rigid-body ragdolls, individual spoke collision, deforming clay, volumetric atmosphere, screen-space ambient occlusion pass or real-time global illumination. Lighting uses shadow maps, local shading and contact patches. |
| Platform coverage | Limited | Desktop WebGL 2 on the tested Chromium and Intel system. Other browsers, phones, remote GPUs, long background suspension, every possible seed and sustained 4× performance on other devices remain unverified. |

[Source and controls](../README.md) · [Architecture and asset report](PRODUCTION.md)
