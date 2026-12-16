# BMX-01 · Development log

15 December 2026 · Local source history on main

| Stage | Recoverable revision | Decision and evidence |
| --- | --- | --- |
| Set up | `cdf37ad` | Start from an empty directory. Keep scene generation in the project. Pin Three.js and isolate local development captures from production. |
| Course and rider | `8182bdf` | Build an analytical loop, a fixed-step race and a separately rendered articulated bike. Inspect [the unpopulated infield](../evidence/before-overview.jpg), [first approach](../evidence/before-rider.jpg) and [early crossing](../evidence/before-crossing.jpg). Keep a clear view of the near straight. |
| Race day | `e014ed7` | Put the gantry at the grid and the support crews inside the loop. Replace flat green patches with dry scrub, ruts, geology and cut banks. Reduce distant bike geometry and shadow work. Add the event camera, controls and benchmark sequence. |
| Verification | `382d554` | Sweep three seeds per population, sample wheel support, compare the two crossing lines and test automatic restarts. Fix premature results and tighten the track mesh near the landing. |
| Release application | `7ce5ae0` | Refine the helmets, grips, crowd, pit signs, creek, foliage and remount. Record the live browser. Build the portable edition. |
| Reproducible restore | `fe80da4` | A clean Windows archive converted the line endings. The first rebuild had identical JavaScript but a different HTML hash. Add project-local Git attributes, extract a fresh archive and repeat the installation, tests and production build. Check the complete standalone file against the original. |

## Changes that mattered

- **The reference used a dense field of motorbikes.** Use human-scale BMX bikes with open wheels, a small rigid frame and pedal power. Keep the 1.6 footprint, cutaway, three rear stands, white service vehicles, five bright tent roofs and the broken front edge. The bikes occupy fewer pixels at overview distance. Their kit, helmet and plate are easier to read in Follow and Inspect.
- **The crossing originally disappeared into the ground from low angles.** Give the camera a clear sightline, add a metal deck over a supported bank, lower the far crest and retain a low route. The wider shot now separates the silhouettes of a jumping rider and a rider pumping through. Compare [early](../evidence/before-crossing.jpg) and [revised](../evidence/crossing.jpg) views.
- **A centreline support estimate missed angled wheels.** At high steering angles or changing pitch, the wheelbase projects onto different parts of the bank. Resolve front and rear hub locations after interpolating the pose. Sample the mesh separately. Moving more of the existing vertices to the blend between routes removed the 47 sampled surface discrepancies above 20 mm.
- **The first timer declared results early.** At 100 riders, seed 431, the winner finished at 85.333 s and the last rider finished at 133.067 s. The initial 45-second allowance after the winner expired around 130.4 s. Wait for everyone, keep an independent safety timer, then hold the result five seconds. Compare [initial](../evidence/simulation-initial.json) and [corrected](../evidence/simulation.json) sweeps.
- **The infield looked empty at eye level.** Replace simple background silhouettes with capped spectators, colored sleeves, walking staff and cheering groups. Add spare wheels, truss details, bottles, labeled canopies, tool drawers and cooler hardware. Give scattered leaves their own wind response. Refine the creek bed and add contact shading beneath canopies and feet.
- **A rider stood beside the bike with hands in empty space.** The bike and torso occupy different coordinate frames after a fall. Transform each moving grip into the rider's local frame and fit the feet against the terrain before swinging a leg over. Compare [the original remount](../evidence/before-remount.jpg) and [the corrected pose](../evidence/remount.jpg) at staging time 31.38 s.

## Recover the project

The delivery includes a source ZIP and a Git bundle. Keep the bundle outside a build directory before rebuilding. For a separate working copy with full history, run these commands from the folder containing the bundle.

```sh
git clone Arroyo-Open.bundle arroyo-copy
cd arroyo-copy
git log --oneline
npm ci
npm test
npm run build
node tools/portable.mjs
```

To review an earlier checkpoint without changing the working files, use `git archive --format=zip --output=early-course.zip 8182bdf` and unpack that ZIP into another folder. Earlier revisions contain the tooling appropriate to that stage. Use the final revision for the complete package. In environments with a different Git directory owner, the bundle lets you clone under your own account.

The restore test used a fresh archive of `fe80da4` with a separate dependency directory, `npm ci --offline --no-audit --no-fund` from the local package cache, nine tests, the type-checked Vite build and the portable generator. The resulting HTML had the same SHA-256 digest as the working copy.

```text
905F621E93DC8DCCA13C04AE15560205C0E476CAFEC7A787EFD5F4355BDFEF07
```

[Controls and build instructions](../README.md) · [Visual review](Review.html) · [Validation results](VALIDATION.md)

## BMX-02 and Cantera del Cóndor · 16 December 2026

The new standalone edition contains both maps. Arroyo retains the original physics and opening sequence. Camera and model updates apply to both courses. The high route, two aerial tricks and Jump cam are specific to Cantera. See the [release review, flight measurements and reproduction steps](CANTERA.md).

Built with `npm run build` and `node tools/portable.mjs`. The standalone page is 638,062 bytes. Its SHA-256 digest is

```text
DD34EE49DCED14B361CC9D7008CC588F3E5B4E88EE24F47B5A19A8C94C7BE246
```
