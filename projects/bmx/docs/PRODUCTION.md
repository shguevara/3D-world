# How the miniature is built

[Run and control the race](../README.md) · [Test report](VALIDATION.md) · [Development log](LOG.md)

## Build and asset ownership

The asset library is a set of TypeScript generators. Each page load builds the meshes, paints the maps into canvas textures, uploads them to the GPU and reuses them through successive heats. Rebuild with `npm ci` and `npm run build`, then open the preview. To regenerate the single-file edition, run `node tools/portable.mjs` after the build. The same generators run there. All geometry, artwork, simulation and rigging for this event were created for this project. The supplied image and [video](https://x.com/loktar00/status/2132715665010090450/video/1) guided composition and camera rhythm. Neither is embedded.

The only runtime package is Three.js 0.187.0, distributed under the MIT license, included in the standalone document. TypeScript 5.9.3, @types/three 0.187.0 and Vite 8.4.2 are development dependencies. Exact transitive versions are in the lockfile. System fonts provide the small labels and plate numerals. There are no downloaded models, HDR environments, image textures or network API calls in the installed experience.

## Asset catalogue

| Source | Construction and regeneration |
| --- | --- |
| [model.ts](../src/model.ts) | Assemble rods between endpoints, volumes, surfaces and wheels in local space. Transform and batch fixed pieces into vertex-colored buffers. Draw signs with canvas. Repeated, moving parts use shared instanced geometry. |
| [land.ts](../src/land.ts) | Sample the course 1,120 times along the loop and 36 intervals across it, including the shoulders. Blend a separate ground grid into the margins. Build the exposed rim and underside, sediment veins and the base shadow. Noise seed 77413, painted grain 241, strata 692, marks 183. |
| [venue.ts](../src/venue.ts) | Fixed anchors and seed 625 place the railings, three banks of seating, advertising, tires, steel starting structure, gate, timber supports, crew areas, five main canopies, satellite tents, vans, stacked containers, repair wheels and tools. Seed 942 scatters additional spectators. Landmark bounds double as camera obstacles. |
| [nature.ts](../src/nature.ts) | Seed 116 grows grasses and scrub in clear areas, plants trees and scatters stone. Seed 413 creates clusters of folded leaves. Vertex displacement gives lightweight wind motion to foliage and fabric. |
| [bikes.ts](../src/bikes.ts) | Two levels of detail for frames, fittings, wheels, forks, limbs and heads. Detailed builds include open rims, spokes, crank arms, number boards, goggles and helmet trim. A 10-by-10 number atlas supplies the front and rear identifiers. A selected rider always keeps the detailed rig. |
| [life.ts](../src/life.ts) | Seed 29667 assigns the audience and crew appearance, gait and phase. Passes, jumps, finishes and falls within 12 course metres prompt a local cheer. Seed 1513 drives a recycled pool of 340 dust particles. Impact and slip increase emission. Airborne bikes stop emitting. |

The layer of clay uses course coordinates so wear follows the curvature of the racing line. The surrounding turf uses ground coordinates. Small bump variation, darkened grooves, scuffed walking paths, paler loose grains and the irregular apron break up the larger color fields. The bicycle and rider combine reflective fittings, dark tires, painted tubes, textured jersey, contrasting kit panels and helmet highlights. Cloth seams, structural posts, wheels and spare parts are visible in silhouette. Fine surface variation is concentrated in the terrain. Distant people and props intentionally have simpler finishes.

## From grid to finish

1. [track.ts](../src/track.ts) defines a 144 × 90 m cutaway. Distance `s` advances around a 306.50 m plan centreline. Lateral offset `d` is positive on the high outside. Two 26.5 m bends connect 70 m straights. Width, crossfall, the tabletop, four rear rollers, a low line and a raised double across the wash are continuous functions used by terrain, simulation and camera clearance.
2. [race.ts](../src/race.ts) separates rider traits from heat order. Seed and plate select the former. Each new heat offsets the grid seed by 7,919. The clock advances at 60 ticks per simulated second. The opening runs 64 seconds of actual ticks, including staging. Each rider passes a sequence of quarter-lap checkpoints. Results latch once per finish and stay on screen five seconds after the field finishes. A 230-second watchdog handles a stalled heat.
3. A linked list in each of 48 course bins limits neighbor checks. Riders compare five lateral choices using predicted separation, turn risk, an intended jumping line and their individual reaction delay. Close traffic also triggers immediate braking. Corner speed, inner-line distance, uphill work, drag and gravity influence progress. Crest release follows the changing support height. During flight vertical motion is ballistic, with horizontal progress constrained to track coordinates. Impact costs speed and compresses the rider.
4. Height-aware proximity tests apply lateral impulses and slow the following rider. Severe closing speeds, traction loss and poor landings can cause a fall. The stopped rider occupies extra space. The bike and rider rotate apart, slow down, then right themselves. Remount time varies with severity. A gap check can extend the wait by up to two seconds. The simulation remains independent of the camera and particle system.
5. [main.ts](../src/main.ts) accumulates elapsed time at the chosen playback rate. It limits a single frame contribution to 250 ms to avoid long catch-up loops after suspension. [bikes.ts](../src/bikes.ts) interpolates motion, fits front and rear support after steering, solves elbow and knee targets, and blends effort, preload, airtime, landing and recovery. Wind, dust and crowd use the race clock. Camera easing uses wall time so inspection works during a pause.

## Viewing and cost

[Camera direction](../src/camera.ts) opens at 46° elevation and roughly 8° yaw. A narrow field of view transitions into orthographic projection at the widest framing. Cinema alternates two action views with a wide survey, considering recent passes, approaching jumps, falls, leaders and packs. Terrain and landmark samples raise a close camera above obstacles. Pointer picking compares projected rider positions against the click. The [interface](../src/ui.ts) can be entirely hidden.

A warm directional light with a 2,048-pixel filtered shadow map and a hemisphere fill give the model its daylight. Tire patches and a diffused shadow under the base supplement dynamic shadows. Economy caps the pixel ratio at 0.8 and switches to simpler bikes beyond 18 m. Balanced and high use 35 m, with pixel ratio caps of 1 and 1.7. These are upper bounds, so a standard-density display can render both at the same resolution. [Monitoring](../src/monitor.ts) collects frame intervals, submission time, tick cost and renderer counters. The [local capture helper](../src/inspect.ts) is development-only.
