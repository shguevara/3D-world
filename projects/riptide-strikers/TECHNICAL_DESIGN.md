# Technical design

## Runtime

The reference target is 60 FPS in desktop Chromium at a 1366 × 768 viewport, DPR 1, on the Cloud VM described in [BENCHMARK.md](BENCHMARK.md). The game uses ES modules, Canvas 2D, DOM controls and Web Audio. There are no runtime package dependencies or external requests. A fixed 1600 × 900 backing store bounds fill cost on high-DPI displays. CSS fits the entire field to the viewport with a 16:9 aspect ratio.

| Module | Responsibility |
|---|---|
| `src/main.js`, `input.js`, `menus.js` | UI transitions, per-tick input, keyboard and gamepad mapping, preferences, animation loop |
| `roster.js`, `match.js` | Constants, seeded random stream, runner states, contact resolution, game clock and scoring |
| `ball.js` | Dribble, lead pass, shot integrator, volley, keeper and board responses |
| `practice.js` | Four controlled scenarios using Match movement, shot and keeper logic with per-drill success conditions |
| `highlights.js` | Bounded goal history, sampling and interpolation |
| `replay.js`, `replay-scene.js` | Playback controls, orbit camera, perspective projection and depth ordering |
| `tide.js` | Sweep phase, acceleration field, wake capture, steering, chain transfer and release |
| `venues.js`, `cup.js` | Shared bank and vortex rules, round progression, guarded local storage |
| `panorama.js`, `venue-art.js` | Cached sunset and night vistas, live rails, landing cues, rain and lights |
| `movie.js` | Local canvas capture and audio mix, download lifecycle, still fallback |
| `ai.js` | Per-side pursuit, support, attack plans and goalkeeper decisions |
| `render.js`, `draw.js`, `arena.js` | Projection, scene composition, static stadium cache and changing atmosphere |
| `actors.js`, `effects.js`, `hud.js` | Articulated limbs, face atlas, trail and particle systems, indicators and match UI |
| `audio.js` | Oscillator envelopes, filtered noise, events and the 16-step rhythm pattern |
| `server.js`, `build.js` | Minimal static server and optional esbuild single-file packaging |

## Simulation contract

One animation frame consumes a time accumulator in 1/120 s steps. Elapsed time per frame is capped at 100 ms to bound catch-up after a stall. Losing focus pauses live play. Edge events persist until consumed by a step. Held movement and aiming carry over. Opening a modal clears pending controls. Resume keeps the match, while restart and rematch construct new match and effects state. Sound and accessibility preferences persist when storage is available.

State flows from ready to play to goal and the next kickoff, or to results. Ties extend live play. A tick updates the sea, picks primary defenders, moves the eight bodies, resolves pair contacts, advances the ball and tests the clock. The ball is carried, free, riding a wake or crossing the pitch in a Skyway. Only one mode may control its motion at a time. Events report outcomes to visual and audio consumers. Simulation decisions use a seeded generator, separate from cosmetic randomness. Identical commands are repeatable in one engine. Floating-point differences can change the later course of play across engines.

The world is 1300 × 760 units with height as an independent axis. A free ball integrates velocity, vertical gravity of 1,010 units/s², drag, lateral acceleration, bounce and contact. A scripted parabolic segment gives Skyfall its abrupt landing. Goal lines are at ±650. A crossing inside ±122 and below 96 scores. Misses rebound. A carried ball can also be run over the line. Special shots and AI use the same integration as human play.

Wakes retain ordered world points with cumulative distance. A point-to-segment query finds a capture position. Travel interpolates by arc length and follows the moving end while a slide continues. A consumed flag, minimum transfer distance and finite lifetimes bound relays. The projected outlet and release velocity share a tangent. A full surge cycle is 12 seconds of game time.

The one-two stores a return target on the ball. The original passer changes their support run while it is set. Only the targeted receiver can trigger the return. A wake finish stores its aim and timing on the current ride. At release the route must still belong to the active slider. A transfer discards the previous rider’s request. Both paths use the existing pass and shot rules.

Bank aim solves two legs with the vertical speed after reflection at 82% of the incoming value. A powered rail scales the reflected vector uniformly, preserving its angle. The orb travels a continuous parabolic path between vortex mouths. On the landing tick a wake takes priority, then the game checks nearby bodies. Gate cooldown prevents a two-way loop. The AI directs its closest challenger toward an incoming exit using the same geometry as the landing preview.

The cup stores completed winning scores and title count in `riptide-cup-1`. Result handling is idempotent within one match. The next stop derives from the number of cleared venues. Storage failures fall back to in-memory play. The game does not restore a partly played match.

## Goal history and perspective

During a match the recorder samples world space at 60 Hz, keeping up to 3.8 seconds before a goal. The final sample uses the goal-line crossing. Each snapshot keeps the visible length of each append-only wake, preventing its future geometry from appearing early. Up to 16 clips stay in memory until the next match. Practice bypasses recording.

Replays pause simulation and interpolate recorded movement. After the crossing, a procedural 0.8-second tail animates the ball settling in the net. Camera yaw, pitch and distance transform the world into eye space. Field polygons and line segments clip at a near plane before perspective division. Painted, articulated runners face the camera as depth-sorted billboards. The ball, trail, goals and field use world coordinates including height. The background is a painted panorama with limited parallax. An extreme side angle can show overlap. Reduced effects starts in the aerial view. The camera works without recording support. Event names are sampled alongside the position history. Each goal is available for the rest of the match.

**Save clip** draws the entire clip at the selected orbit and speed to a separate 1280 × 720 canvas. The target is 30 frames/s. Web Audio routes a new mix to a media stream for export. MediaRecorder prefers VP8/Opus WebM, then browser-supported WebM or MP4. Exports run in real time and can drop frames on busy devices. Closing the replay, cancelling or hiding the tab stops the recorder and releases its tracks. Unsupported encoders offer PNG capture. In Chromium, the export test reads downloaded video and audio using ffprobe and FFmpeg. The game itself needs neither tool.

## Art and sound pipeline

A shallow trapezoidal projection keeps both goals visible. Height offsets the ball from its ground shadow. The stadium painter caches crowd, surface texture, lines, nets and boards once per venue. The cup posters and perspective renderer share the panorama cache. Flags, gulls, glints and waves animate over the cache. Runner proportions, stride phase, joint transforms, slide, charge, dive, impact and goal poses are generated in code. Only the heads are sprite images. The ball is procedural. Trails are bounded to 31 samples and the spray/confetti pool to 215 active particles.

`assets/surf.png`, `bay.png` and `heads.png` are original generated illustrations. The wordmark is a hand-built SVG alphabet. Barlow and Barlow Condensed are local WOFF2 resources with both licenses bundled. Web Audio starts on a user gesture. A compressor caps the mixed percussion, melody, ambient surf and action cues. Muting, disabling music and reducing movement are independent controls.

## Reproduction and limits

The normal URL has no test interface. `?test=1` exposes `window.gameTest` for local automation. Headless scripts drive the same simulation. Some tests freeze the browser clock and supply ticks, others use live animation frames. See [PLAYTEST.md](PLAYTEST.md) for the distinction. The runtime revision digest includes the source, assets, shell, build and package files in the order defined by `tests/harness.js`. Evidence and docs are intentionally excluded to keep the digest stable when writing reports.

Bounded circle contact, a fixed camera, discrete shot aim on keyboard and matched pitch dimensions keep decisions legible. A defender can briefly obscure another in a scrum. The ball, indicators and score render after bodies. The HTML build duplicates some embedded assets to stay portable. Browser policy may prevent fullscreen, local-file navigation, storage or gamepad access. The local HTTP edition is the primary tested path.
