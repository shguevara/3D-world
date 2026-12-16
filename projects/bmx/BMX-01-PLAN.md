# BMX-01 · The Arroyo Open

**Production plan · 15 December 2026**  
Interactive Three.js diorama for desktop browsers. The event name, dimensions, race format and performance budgets are design proposals. No application benchmarks have been run.

## The experience to aim for

Open on a sunlit model of a race already in progress. A rider in a yellow helmet carries speed around the high side of the west berm. A rival takes the shorter line and pumps through the creek crossing. They arrive at the next corner nearly together. From above, the viewer can follow both helmets. From the bank, they can see why one rider gained ground.

**That duel is the first racing test.** Build a stretch of course where both strategies can win. Give riders the means to choose between them. The example describes a possible outcome. Never assign the pass, winner or crash to a script.

After a minute, a viewer should recognize a rider by their kit, know where the next opportunity to pass is, and have found something worth inspecting off the track. After five minutes the race should still surprise them.

## 1. What to carry over from the references

The supplied still sets the visual standard. I also sampled the [30-second video by Loktar](https://x.com/loktar00/status/2132715665010090450/video/1) during browser playback. These are observations from the available frames. They do not establish the original scene's physical scale, speed, simulation model or individual jump timing.

| Reference observation | Production decision | How to check it |
| --- | --- | --- |
| The entire irregular soil block floats against a quiet, warm background. The far and near edges look almost parallel. | Start with an orthographic overview. Fit the corners, crowns of the trees, exposed strata and base shadow at every desktop aspect ratio. Use perspective for inspection and trackside views. | At thumbnail size, the loop, cutaway, tents and pack must remain distinct. Rotate through the opposite side and underneath to expose unfinished geometry. |
| Three low banks of spectators sit beyond the rear straight. White support vehicles and five bright roofs form two rows through the infield. | Use the stands as a scale reference. Put the paddock between two clear service paths. Keep tall structures away from the front edge and outside the main rider sightlines. | Compare grayscale captures from the opening angle and the reverse. The track should read first in both. |
| Dry gold grass and muted green trees surround baked red dirt. The loaded line darkens in the turns. Short shadows give the props weight. | Keep the ground low in saturation. Reserve strong colors for helmets, number plates, flags and canvas. Use a broad warm key from camera left, cool sky fill and anchored contact shadows. | Check the shaded sides of riders, tire contact and readable tent seams at noon-like brightness. Avoid blur that hides detail. |
| A steel launch ramp and a rocky wash break the near edge. Ridges on the far straight catch alternating bands of light. | Turn the crossing into a timber-supported dirt double with a lower, continuous inside line. Keep the exposed rock mouth, shaded supports and sunlit landing. Give the far rollers distinct spacing and profiles. | A rider must be able to cross slowly. At speed the flight must separate visibly from the ramp, then meet a downslope. |
| In the clip, the full course remains readable around 0–7 s. At 17–18 s the right bend fills the frame. Around 23 s the view opens out again. | Use a slow survey, a closer look at a developing contest, then a return to the whole race. Preserve the sense of place with a landmark in the frame. | Watch a full cinematic lap. A shot should last through the outcome, with no repeated cuts between the same two riders. |

**Camera estimate.** On the supplied image the long edge runs approximately 1,593 px across and 168 px down. The short edge runs 146 px left and 717 px down. An orthographic fit to a rectangular top gives about **46° elevation**, **8° off square** and a footprint roughly **1.60 times as wide as it is deep**. Use these as a first camera placement. Compare actual renders side by side with the still. The artwork, interface marks and watermark stay out of the runtime.

## 2. A circuit with two ways to win

Use metres. On the proposed **144 × 90 m** model, x increases to the right and z toward the viewer. Start with straights from x = 37 to 107 at z = 19 and 72, joined by two 26.5 m radius bends. That gives **306.5 m in plan** before sculpting. Break the symmetry with a sweeping west exit, a tighter east entry and uneven elevations. Measure the finished racing surface again.

| In race order | Shape and location | Decision for a rider |
| --- | --- | --- |
| Timing gantry and rear straight | Ride right to left. Put a retracting gate at x = 60 and a 12 m wide, 27 m long grid behind it. Leave the surface clear after launch. | Accelerate in space or tuck behind a faster starter. |
| Grandstand tabletop | Broad, rollable crest from x = 55 to 41. Ease the track from 12 m toward 9 m. | Stay low and pedal over the back or lift the front and carry speed. |
| West bowl | Long bank with a worn low groove, a higher sweeping groove and a clear exit onto the fast near straight. | Trade distance for exit speed. A low entry must leave room for a high pass. |
| Arroyo crossing | Travel left to right. Start the climb near x = 61. Place the outer lip near x = 71 and landing near x = 77. Span the wash with a rideable surface. | Commit to a jump early or pump the inside line. Preserve separate landing space before the lines merge. |
| East bend | Let the landing run out before braking. Make a broad entrance, a later apex and an open exit near the officials' tower. | Protect the inside, run wide to avoid traffic or take a late pass. Keep stalled riders visible to approaching competitors. |
| Rhythm section | Use the rear 18 m from x = 107 to 89 for staggered rollers and repeated whoops, followed by a fast run to the line. | Pump each crest, skim pairs at speed or use the less aggressive shoulder. |

**Grid fit.** Ten riders across at 1.1 m centres with 0.7 m handlebars occupy 10.6 m. At 2.7 m row spacing with a 1.6 m bike envelope, six rows need 15.1 m and ten need 25.9 m. This fits 60 and 100 riders geometrically. Test launch congestion before fixing the pitch or taper. Keep a clear sightline to the timing gantry from the stands.

**Jump fit.** For a first estimate, a point leaving at 18° and 10 m/s under gravity of 9.81 m/s² returns to launch height after 0.63 s and 5.99 m. At 8 m/s that distance falls to 3.83 m. At 12 m/s it grows to 8.63 m. Keep a forgiving trough, a lower through-line and a long landing slope. Test actual wheel clearance, pitch and impact across that range, including a rider who brakes before the lip. Solve clearance problems by shaping the earthwork.

## 3. Production sequence

Each stage ends with a runnable checkpoint, the exact configuration, a short decision log and any evidence needed to reproduce a defect. Keep a local Git history from project setup onward. Test a restore before delivery.

| Stage | Build | Evidence needed to advance |
| --- | --- | --- |
| 01 · Composition and cost | Set up TypeScript, Vite, Three.js, a fixed simulation clock, seed handling, camera bookmarks and instrumentation. Shape the whole slab, the loop and massing for stands, tents and trees. Render representative moving bike geometry at 60 and 100 riders. | Opening and reverse captures, actual WebGL renderer, frame timings and first cost breakdown. Resolve any obvious scale or performance failure now. |
| 02 · One finished corner | Finish the west exit, crossing and runout to final visual quality. Build one detailed BMX and one articulated rider. Add clay wear, strata, rocks, a marshal, fabric, dust and contact shadows here first. | Review a slow roll, clean jump and hard landing at normal and quarter speed. Inspect both sides of the bike, the view under the crossing and a paused close-up. |
| 03 · One complete lap | Complete the continuous course. Validate both tire contacts, banking, steering, weight transfer, crests, airborne motion and landing over repeated laps. | One rider completes ten laps without a stuck state, seam pop, unplanned reset or unexplained loss of contact. Save a trace of speed, pitch, contact and height. |
| 04 · A contested race | Start with two contrasting riders, then ten. Add passing, avoidance, collisions, falls, recovery, timing and automatic starts. Scale through 30, 60 and 100 before dressing the rest of the venue. | Reproduce a pass, a defended line, a failed landing and a safe rejoin. Verify different seeds change races and replaying a seed reproduces the race on the same build. |
| 05 · The full event | Expand the finished materials and asset families across the model. Add spectator groups, walking crews, pit activity, wind, dust and local reactions. Complete all exterior faces. | Inspect the back of every landmark. Watch the infield for 30 seconds with the race off screen. Check the cost after each asset family is added. |
| 06 · Spectator experience | Finish all camera modes, direct rider picking, standings and transport controls. Add event selection, occlusion handling and smooth handoffs. | Follow one rider through a jump, incident, recovery and finish. Pause in the air, orbit freely and resume without a camera snap or time jump. |
| 07 · Release | Run the full test matrix, fix the worst visual and behavioral defects, reprofile and repeat the same shots and seeds. Restore the source in a clean folder and run the documented build. | Supply matched before-and-after evidence, benchmark data, limitations and a reproducible application. No release claim rests on a still image alone. |

## 4. Engineering decisions that protect the result

### One surface for the mesh, wheels and race

- Define the track by distance along its centre and lateral offset. Store width, curvature, elevation, banking, grip and shaped features. Derive the mesh, surface normals, wheel tests, camera clearance and placement exclusions from the same evaluator. Match height and slope across the lap seam. Test the built mesh against the evaluator, especially at jump lips.
- Run a rendering-independent simulation at a proposed **60 fixed ticks per simulated second**. Interpolate the previous and current poses for display. Increase continuous contact testing around fast crests and landings. Changing playback speed changes the number of ticks. The camera keeps its own clock.
- During ground contact, resolve front and rear wheel support independently and respect the wheelbase. Apply pedaling, braking, grade, drag and available grip. Release from a crest when contact cannot be sustained. Integrate velocity and gravity in world space during flight. Sweep both tires back to the actual surface. Use normal impact speed, pitch error and lateral slip to drive compression or loss of control.

### Riders with memory

- Give each rider a stable number, recognizable helmet and kit, speed, power, braking, reaction delay, skill, risk tolerance, line bias and jump, landing and recovery traits. Split random streams for racing, scenery and cameras. Looking at a different rider must never change who wins.
- Partition nearby riders by course distance with wraparound and verify contact in world space, including height. At staggered decision intervals compare the current line with reachable alternatives using projected gaps, grip, speed, landing occupancy and likely exit. Penalize indecision, constrain steering and reserve space through touchdown. Do not force a pass with a speed boost.
- Use recoverable wobble, slide and fall states. Drive them from contact, traction and landing errors. Give affected riders a visible stop, righting motion, remount and gap check. Keep their actual footprint in avoidance until they move. Log prolonged stalls and exercise a last-resort race timeout during tests. Treat routine intervention as a defect.
- Start with three-lap heats. Use ordered checkpoints, forward crossings and unwrapped distance for placing. The initial gate crossing starts timing. Latch each finish once and let finishers clear the racing line. Show results briefly, then restage. Keep identities across heats. Offer same-seed restart and a fresh seed.
- For the first visit, test advancing a seeded heat offscreen to a fixed elapsed time so the opening view already has action around the course. Use the same simulation and no outcome filtering. Restart always shows the grid. If startup cost is excessive, open directly on the gate.

### Close-up craft and life at a distance

- Build a compact race frame, rigid fork, open spoked wheels, cranks, pedals, chain, grips, low saddle and readable plate. Preserve daylight inside both wheels and the frame at every detail level. Model helmet shell, visor, gloves, shoes and bent limbs. Use separated geometry and materials that hold up from behind.
- Drive wheel rotation by distance traveled. Separate coasting from pedaling. Lock hands to grips and shoes to moving pedals with two-bone inverse kinematics. Blend seated power, standing sprint, pumping, leaning, preload, flight and landing. Release contact deliberately during a fall and restore it in sequence during remount.
- Generate seeded clay, gravel, grass, layered soil, timber, metal, rubber and fabric maps. Blend broad drainage stains and compacted grooves with close grain, roughness and small normal variations. Use world scale for geology and align tread marks to travel. Break up repeats at seams, edges and under tires.
- Give each paddock bay a job. Put a spare wheel on a repair stand, a mechanic beside an open trailer, water jugs at the timing tent and a spotter facing the approach. Cluster scrub where feet and wheels seldom go. Keep paths visibly trampled. Let wind move flags before grass, and have nearby spectators turn toward actual passes and landings.
- Pool dust particles. Emit from grip loss, loose dirt and impacts. Cut emission in flight. Keep the suspended plume thin enough to see the next rider. Use static occlusion, moving contact shadows and selective dynamic shadows. Inspect for light leaking through the raised crossing.

### Directing the viewer

Default to an unobstructed overview. Drag to orbit, right-drag to pan and scroll to zoom. Select a bike in the world or a name in the standings to follow. Return home in one action. Include elevated three-quarter, overhead tactical, ground-level and close inspection presets. Smooth the follow target independently of wheel chatter. Test the sightline and shorten or lift the view when terrain or a tent intervenes.

In cinematic mode, score approaching jumps, closing gaps, passes, packs, falls, recoveries and the lead battle. Prefer a visible subject, hold through the outcome, cool down repeated subjects and return to a wide view when action disperses. Manual navigation immediately gives the viewer control.

Show lap, leader and selected rider in a small collapsible overlay. Provide pause, restart, 0.25×, 0.5×, 1×, 2×, 4×, camera choices and follow. Keep population, seed, quality and diagnostics in a drawer. Make it explicit when a change starts a new race. Allow an entirely clean view.

## 5. Performance and acceptance

The local system reports an Intel Core i7-8550U, Intel UHD Graphics 620 and 16 GiB of RAM. Edge, Node.js, npm and Git are present. Verify the actual browser renderer, hardware acceleration, resolution and power state at test time. The working directory began empty.

**Provisional local target** — 60 riders at 1280 × 720 internal resolution, 1× playback, at least 30 average FPS and 95th-percentile frame time under 42 ms. Aim for 60 FPS on capable hardware. Test 100 riders as a stress case. These are goals, and all performance results remain unmeasured.

Start with a 0.65 ms simulation budget per tick at 60 riders. At 4× and 30 FPS, eight ticks cost 5.2 ms at that budget. Instrument tick backlog and achieved simulation speed. If behind, lower visual cost, preserve tick order and report any shortfall. Never silently reduce the rider count.

Batch static geometry by material and area, instance repeated parts and crowd poses, use atlases, pool allocations and select detail by projected size. Preserve the followed rider. If GPU-limited, test shadow coverage, render scale and overdraw first. If CPU-limited, measure neighbor queries, pose updates and submission cost separately. Change one factor at a time and rerun the same recorded camera path.

| Riders | Validation pass |
| --- | --- |
| 1 | Ten-lap contact test, speed sweep through both crossing lines, lap seam and interrupted jump. |
| 10 | Paired passing scenarios, congestion, fall and rejoin, finishing order and deterministic restart. |
| 30 | Pack dispersal, alternative lines, crowd reactions, selection through occlusion and animation detail changes. |
| 60 | At least five uninterrupted wall-clock minutes in a foreground browser at 1×. Include race completion and automatic restarts. Run separate camera and speed stress passes. |
| 100 | Grid clearance, first-turn compression, sustained load, recovery, camera response and measured degradation. |

Use at least three saved seeds across populations. Run the same seed at all five speeds and compare state at equal tick counts. Pause for a camera move and verify the race state remains fixed. Record actual passes that persist, contact counts, time spent immobilized, recoveries, lap progress and finishes. Review outliers alongside the footage.

For comparable performance runs, warm up shaders, then repeat a common 60-second camera path for each population. Spend 20 seconds each on the overview, the east bend and the crossing. Log build, seed, browser, CPU, graphics adapter, viewport, render scale, quality, rider count and any throttling. Report mean FPS, median, p95 and p99 frame times, simulation time, draw calls and triangles across passes, and memory where supported. Label unavailable measurements. Keep estimates separate. Rerun after each significant fix under the same conditions.

**Regression checks**

- Flag grounded wheel gaps or penetrations over 2 cm lasting more than two ticks. Replay the flagged sequence from a side view with contact points visible. Treat this as a starting tolerance to calibrate against the tire geometry.
- Count a contested pass only after two active riders on the same lap exchange order and keep it for at least one second. Track position changes from falls and lapping separately.
- Swap the two test riders' starting sides, then vary entry speed and traffic. If a line always wins, inspect path length, exit speed and landing loss. Save a trace showing when each choice pays off.
- Fail a run for invalid coordinates, duplicate finishes, a missed lap, a permanent obstruction or a race that cannot restart. Review any rider immobilized for 15 simulated seconds. Record the underlying cause before changing the timeout.

**Required visual review** — capture the entire slab, three-quarter, reverse, trackside, individual bike and rider, takeoff through landing, dense pack, fall through remount, and close material and environment details. Save seed, tick, camera and quality with each. Inspect moving footage as well as paused frames. Log the defect, change and matched recapture. If a view or recording is unavailable, say which and why.

## 6. Delivery checklist

- [ ] Browser build, source, lockfile, documented local install, run, test and production build commands.
- [ ] Original geometry, materials, textures, asset generators, animation rigs and simulation code. Include a regeneration recipe, seeds, dependency versions and attribution for any external content.
- [ ] Architecture notes, controls, decision log, recoverable checkpoints and tested restore instructions.
- [ ] Representative runtime screenshots, matched corrections, recorded footage where supported, diagnostics, raw measurements and benchmark report.
- [ ] Visual and behavioral QA report, known limitations and a feature inventory marked complete, partial or missing against the brief.

**Final viewing test** — leave the application alone for five minutes. Then choose a rider, follow them for a lap, pause at the crossing and orbit down to the spokes. The wide race, individual decisions and physical construction should all reward the same inspection.
