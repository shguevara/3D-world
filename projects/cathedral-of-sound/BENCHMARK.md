# Cathedral of Sound · benchmark

[Rising voices](evidence/resonance.mp4) · [Listening room](evidence/index.html) · [Opening view](evidence/opening.png) · [All five Revelations](evidence/revelations.mp4) · [Uncut 20-second change](evidence/transformation.mp4)

## Celestial Choir · rising voices

The eight entries use the existing fundamentals and octave partials. Each entry samples the chord strength at its onset and uses a 48 ms attack and a 3.9 s envelope. The Web Audio gain automation and the vertex shader share that onset and envelope. The clock uses the device output timestamp when the browser supplies a valid one, with reported base and output latencies as a fallback. The image estimates the next refresh independently on each draw. With sound disabled from the start, a monotonic clock keeps the score running.

At each sounding pillar a wave expands on the water and an illuminated crest ascends at 58–86 metres per second, depending on pitch. The strands open and damp back to rest. Attached ribs receive waves from both sides, which strengthen at crossings. Octaves and fifths respond more softly. The arrival at the Crown depends on the distance travelled. These are artistic propagation speeds. Only the attack at the base is intended to coincide with the start of the note.

[Watch the ten-second passage](evidence/resonance.mp4) or [listen to the complete cycle](evidence/score-1.m4a). The clip begins at score time 55.75 seconds, with the right-hand entry at 1.00 s and the left-hand response at 2.875 s. The film uses 960 × 540 frames at 24 fps stepped from the same timeline as the stereo synthesis. The two older films and the transition stills document the original edition.

### Synchronization measurements

[The timing test](tests/sync.cjs) renders each attack twice, suppressing just that voice's accent in one run. It compares stereo PCM at 48 kHz and changes in the pixels around a column in the WebGL drawing buffer. It leaves a 315 ms gap in synthesizer updates spanning the attack. The scheduled note still sounds during that gap. The two adjacent test frames are 1/60 second apart with a different alignment for each voice.

| Measurement | Result |
| --- | --- |
| First PCM difference greater than 0.000001 | Sample 19,441 or 19,442 for a scheduled onset at 19,440, within 0.042 ms |
| Frame before the attack | Zero pixels exceeded a summed RGB change of 12 in each of eight comparisons |
| First frame after the attack | All eight changed, with test frames sampled 2–16 ms after onset |
| Direction of travel | The centre of the pixel differences rose by 24.7–54.5 pixels by 250 ms |
| Seek across a scheduled attack | The cancelled entry at 300 ms stayed silent. The replacement began at sample 33,601 for an onset at 33,600 |
| Variable clock and dropped frames | 24,000 simulated steps of 7–325 ms preserved the position of the notes on the audio clock. Tests also cover the output timestamp, fallback latency, suspension, resume and seeking |

These checks establish the relationship between the generated samples and the rendered frames. A 60 Hz test grid is independent of live rendering speed. Actual end-to-end synchronization depends on the display, the audio output device and the browser. Physical latency was unavailable here.

## Scope and environment

The checks below were performed on 12 December 2026. The main constraint was software rendering. The browser exposed ANGLE and SwiftShader on the CPU. Hardware-accelerated desktop FPS, physical loudspeaker levels and headphone listening quality were unavailable.

| Item | Test configuration |
| --- | --- |
| Host | Debian GNU/Linux 13, x86-64, AMD EPYC 9V74 host, cgroup quota equivalent to two CPUs, 8 GiB memory limit |
| Browser | Chromium 156.0.8078.79, headless through Playwright 1.62.1 |
| Graphics | WebGL 2, SwiftShader over Vulkan, device pixel ratio 1, four samples for Balanced |
| Audio | Stereo Web Audio, 44.1 kHz live context, 32 kHz full-cycle offline captures, 44.1 kHz short videos and spatial probes |
| Tools | Node.js 24.22.3, FFmpeg 7.1.5, Python 3 standard library |
| Runtime dependencies | Browser APIs only. No loaded music, textures, models, fonts or third-party scripts |

## Frame timing

The updated choir ran at **5.10 fps** on this software renderer. With audio active, the interface visible, Auto selected and a 1280 × 720 viewport, the internal drawing buffer settled at 973 × 547. Over 60 animation-frame intervals in the choir, the mean was 196.1 ms, median 183.4 ms and 95th percentile 250.0 ms. This is browser callback cadence during normal playback. It does not measure physical display presentation.

The original edition measured 8.09 fps in the same live test on this software renderer. The following table preserves the separate **original edition** benchmarks, which forced each render to finish before the next sample.

| Field | Setting | Drawing buffer | Frames | FPS | Mean ms | Median ms | 95th percentile ms |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Celestial Choir | Balanced | 1280 × 720 | 10 | 0.92 | 1088.2 | 1032.4 | 1353.9 |
| Celestial Choir | Low | 883 × 497 | 32 | 8.88 | 112.7 | 108.3 | 146.9 |
| Primordial Resonance | Low | 883 × 497 | 32 | 8.64 | 115.7 | 110.5 | 153.2 |
| Crystal Harmonics | Low | 883 × 497 | 32 | 8.13 | 123.0 | 119.0 | 159.3 |
| Cosmic Drift | Low | 883 × 497 | 32 | 8.37 | 119.4 | 114.4 | 161.4 |
| Sacred Organ | Low | 883 × 497 | 32 | 9.36 | 106.9 | 102.3 | 135.8 |
| Choir and Drift transition | Low | 883 × 497 | 32 | 5.62 | 177.8 | 174.8 | 204.8 |

**Software rendering remained below 30 fps.** A hardware-accelerated browser is recommended for walking. The local recordings are available for systems that cannot sustain interactive motion.

The timing harness uses a 1280 × 720 CSS viewport, a stationary listener, the same camera as the opening, three warm-up frames per row and no audio or interactive HUD refresh. It advances the score in 100 ms increments beginning at 123 seconds. The transition test draws both full fields with varying weights. Each sample waits for the next animation frame and reads back one pixel after rendering, forcing completion. This captures browser scheduling and a GPU synchronization cost. FPS is 1000 divided by mean elapsed milliseconds. Percentiles use nearest ranks. These short samples characterize this host. They do not establish a minimum or a sustained frame rate on another machine.

The low setting draws a second index list over the same vertices. It reduces the number of filaments, subsamples the long curves, reduces the membrane mesh and runs the environmental pass at half resolution before restoring the strands. It retains the five distinct Crown shapes, full spatial mix, phase timing and camera. Thin curves can shimmer at low resolution. Auto starts with the complete lattice and steps down based on observed frame intervals. It can take a few frames to respond to a slow device. High favours extra pixels and has no separate timing claim.

## What was verified

| Requirement | Implementation and check |
| --- | --- |
| Human-scale opening | The camera starts at (0, 1.68, 98) metres during Awakening at 00:57. Two ranks on each side span nine bays. Tests check resting mesh heights of 164–170 metres. Camera height stays fixed while walking and in the cinematic path. See [opening](evidence/opening.png) and [side aisle](evidence/aisle.jpg). |
| Actual three-dimensional space | World-space vertices form hanging membranes, ribbed vaults and multiple shells around a point at (0, 80, −27). Perspective projection and fragment summation reveal parallax and overlap. Compare the [front of the flower](evidence/revelation-1.jpg), [underside](evidence/canopy.jpg) and [pillar base](evidence/pillar.jpg). |
| Shared audiovisual control | Eight resonators per piece drive frequency, detune, amplitude and phase drift. Frequency ratios determine node spacing and the spatial wave number. The shader moves positions and deforms shells, while the same amplitude and synchronization values change oscillator gains and tuning. Phase shifts separate and reconnect the filaments. Both renderers sample the same score without reading a microphone or audio spectrum. |
| Autonomous rhythm | Tests sampled every 0.1 seconds through two complete cycles for each score, including all phase boundaries. Lock and peak envelopes remained at 1 for the full 115–145 second interval. Every voice's modulation phase matched during that interval. Successive cycles differed at 57 seconds. [Latent Field](evidence/first-light.jpg), [Confluence](evidence/confluence.jpg) and [Dissolution](evidence/dissolution.jpg) are captured separately. |
| Exploration | Real browser inputs exercised forward and lateral walking, dragging to look, cinematic movement, cancellation on movement and a return to the opening position. All states stay on the ground. There are no physical collisions with light. |
| Interface | The [menu](evidence/sound-experiences.png), manual selection, Continuous Journey, sound activation, mute, volume, Low quality, reduced motion, fullscreen, view reset, hide, restore and cycle seeking were exercised in Chromium. Audio was absent until a user gesture. The visual clock advanced while muted. |
| Unattended use | A 30-minute simulated run at 0.1-second steps made 15 automatic changes, in order, back to the choir. Hiding the interface keeps the clock and rendering running. Putting the browser tab in the background intentionally pauses the score and fades the audio. |
| Local use | The single-file edition was loaded in an offline Chromium document. All five meshes built, the audio context ran, the interface hid and an organ transition began. Zero requests, JavaScript errors or GL errors were observed. The managed browser prohibited direct file URL navigation, so the file-manager double-click path itself remains unverified. |

## The five pieces

The original instrument is Celestial Choir. All variants share its spatial field, clock, light transport approximation and controls. Each variant defines its own chord cycle, spectral weights, register envelopes, column profiles, vault equations and Crown generator.

| View at 02:08 | Sound and motion | Architectural event |
| --- | --- | --- |
| [Celestial Choir](evidence/revelation-1.jpg) | 73.416 Hz root, two synthetic vowel spectra, slight vibrato, 15-second harmonic measures | Violet braided nodes and illuminated ribs gather into gold and ivory petals on opposing shells. An outer wreath opens at the summit. |
| [Primordial Resonance](evidence/revelation-2.jpg) | 41.203 Hz root, low octave divisions, narrow width and slow 20-second measures | Wide bronze antinodes and suspended tori surround a pulsing core. Expanding fronts travel beyond the pillars. |
| [Crystal Harmonics](evidence/revelation-3.jpg) | 98 Hz root, successive glass strikes, inharmonic high partials and short decays | Branching cyan edges and triangular faces align as five nested double-ended jewels. |
| [Cosmic Drift](evidence/revelation-4.jpg) | 55 Hz root, drifting near-unisons, the widest stereo motion and longest chord changes | Asymmetric ribs and five wound spirals meet tilted orbital tracks with outer radii exceeding 100 metres. |
| [Sacred Organ](evidence/revelation-5.jpg) | 65.406 Hz root, octave ranks, slowly admitted upper stops, 12-second harmonic measures | Vertical ranks, pointed arches and repeating lancets unfold into concentric gold rosettes against burgundy. |

## Spatial sound and level checks

The renderer groups contributions from 64 fixed emitters into eight resonators. Each group accumulates distance-weighted level, projection onto the listener's right vector, nearest-column strength and overhead energy. Panning uses the Web Audio stereo panner. Near a column the corresponding body and upper partials become more prominent. Moving under a vault adds high-frequency detail. A deterministic stereo noise impulse and early reflections create a shared reverberant tail. Each piece scales the stereo movement and the send differently.

The following are measured output samples from four fresh offline renders of the **same** choir passage beginning at 02:02. Every render used the same oscillator initialization and 57% volume. RMS is measured over seconds 1–4. The fundamental column is the right-channel projection onto 73.416 Hz over that window. It is a narrowband comparison of detuned sounds.

| Listener, in metres | Left RMS dBFS | Right RMS dBFS | Right fundamental dBFS |
| --- | ---: | ---: | ---: |
| Entrance, x 0, z 98 | −22.86 | −22.51 | −42.83 |
| Right pillar, x 28, z 65 | −21.56 | −20.94 | −32.23 |
| Same position, turned 180° | −20.70 | −22.92 | −47.37 |
| Beneath Crown, x 0, z −27 | −21.96 | −23.08 | −40.69 |

Moving near the pillar increased the paired resonator's direct weight from 0.0097 to 0.9673. Turning changed the sign of its lateral projection from +0.741 to −0.741. The highest voice's overhead weight rose from 0.101 at the entrance to 1.364 beneath the Crown. These weights are model values before gain scaling. The table measures the resulting samples. [Listen to a 44-second walk](evidence/walk.m4a) from the opening, past the pillar, around the turn and into the nave.

Full-cycle stereo runs used a stationary listener, 57% master volume and 20 control updates per second. These are sample measurements before encoding. The final output passes through a smooth waveshaper with a digital ceiling below 0.56 of full scale. Perceived loudness depends on the playback system.

| Complete recording | Strongest peak dBFS | First 15 s RMS dBFS | 120–135 s RMS dBFS | Last 15 s RMS dBFS |
| --- | ---: | ---: | ---: | ---: |
| [Choir](evidence/score-1.m4a) | −9.7 | −43.8 | −23.5 | −37.7 |
| [Primordial](evidence/score-2.m4a) | −11.5 | −41.7 | −24.4 | −34.1 |
| [Crystal](evidence/score-3.m4a) | −12.8 | −45.3 | −27.8 | −41.0 |
| [Cosmic](evidence/score-4.m4a) | −11.7 | −43.9 | −23.1 | −36.8 |
| [Organ](evidence/score-5.m4a) | −9.4 | −42.2 | −21.1 | −34.9 |

## Transitions

Each destination has an independent local clock. Selection takes a snapshot of the current weight vector and interpolates from that mix to the destination over 20 seconds. A nonlinear visual weight thins the outgoing and incoming filaments near the midpoint. The audio uses the smooth weights with additional envelope slew. The room tail continues across the change. Initial selections made before generation completes keep the existing field alive and wait for the destination mesh before starting the full blend.

The core test interrupted 100 transitions, verified unchanged weights at each retarget, bounded the values, and checked that the last change was incomplete at 19.99 s and complete at 20.01 s. In the real browser, a manual selection turned off Continuous Journey. Walking continued through the change, two subsequent selections retained the earlier layers, and the live graph returned to one bank. Under heavy software rendering, using the device clock for the transition itself stretched one blend to 26.19 s. The mix now advances on elapsed foreground time while the individual notes keep following the audio clock. The repeat test finished 20.21 s after the last keydown, including polling and scheduler latency.

The [20-second video](evidence/transformation.mp4) shows the choir giving way to orbits at a moving listener. Compare [5 seconds](evidence/transition-05.jpg), [10 seconds](evidence/transition-10.jpg) and [15 seconds](evidence/transition-15.jpg). A second transition shows [bronze chambers and crystal facets at 11 seconds](evidence/bronze-to-glass.jpg).

## Runtime resources and errors

| Piece | Vertices | Full line segments | Low line segments | Full membrane triangles |
| --- | ---: | ---: | ---: | ---: |
| Choir | 404,838 | 314,347 | 78,688 | 117,344 |
| Primordial | 377,419 | 292,214 | 69,019 | 111,072 |
| Crystal | 253,439 | 199,600 | 72,192 | 56,768 |
| Cosmic | 363,808 | 286,990 | 66,329 | 101,856 |
| Organ | 306,476 | 226,295 | 70,223 | 101,856 |

The geometry cache contains five vertex buffers and five index buffers totalling 101,685,592 bytes, about 97.0 MiB, including both levels of detail. This excludes driver copies, framebuffers, temporary builder arrays, shader programs and the audio graph. Every generated vertex was finite and every index within its buffer. The background worker exits when the cache fills. A settled audio bank has 32 oscillators. Old banks stop their oscillators after a short release and disconnect from the output and shared room.

The original edition’s separate resource check stepped through 900 seconds in 90 draws with 7 automatic changes. All five WebGL geometry sets, shader program objects and the six glow-pyramid targets retained their identities at fixed quality. Chromium reported 1.6 MiB of used JavaScript heap after the first timing row, 1.8 MiB after the last and 2.1 MiB after the resource check. Those are snapshots without forced garbage collection. They exclude the graphics driver's allocations. These observations establish bounded buffer reuse during the check, with no claim about an indefinite soak.

No uncaught page exceptions, failed runtime requests or console errors appeared during the final live interaction test. All measured WebGL error checks returned 0. The browser logged performance diagnostics for synchronous pixel readbacks during instrumentation. Direct file navigation was blocked by browser policy during setup. The browser tests used the local HTTP server and the separate offline document check. The source, recordings and gallery are all local.

## Recordings and limitations

- The [30-second reel](evidence/revelations.mp4) uses six seconds per piece beginning at 02:02, rendered at 16 fps. The [transition](evidence/transformation.mp4) covers the entire 20-second blend at 12 fps. Both use 960 × 540 WebGL frames and stereo audio from the same listener path and score times. Frames were stepped offline to avoid dropped frames on SwiftShader. Short fades smooth the clip boundaries. Playback speed is independent of the timing results above.
- The stills use 1600 × 1000 Balanced rendering. The opening and menu include the interface. Other captures use the canvas directly. The images and recordings are evidence only. None are sampled by the runtime.
- Deliberate approximations include procedural musical waves in place of a fluid simulation, additive transparent surfaces, screen-space floor reflections, an equal-power stereo field and algorithmic room response. Reflections can fade near the screen edge. The sound model does not trace wall occlusion or use individualized head-related transfer functions.
- The pulses follow a shared low-frequency modulation phase. The audible carriers oscillate at musical frequencies. Each cycle uses a shifted chord sequence. The position, phase and sampled moment are specified in the capture scripts.
- No tests were made on Safari, Firefox, mobile graphics chips, physical surround systems, or a discrete GPU. A multi-hour real-time soak, measured end-to-end audio latency, GPU memory telemetry and physical acoustic calibration were outside this test environment.

## Reproduce the checks

Run from the extracted folder. The core test needs Node.js only. The optional browser tests use Playwright with Chromium. Set `CHROME` to your executable path to use an installed Chromium. Set `TEST_URL` to a server root ending in a slash to override the default. The `?test` query freezes the automatic loop for explicit frame stepping.

```sh
node tests/core.cjs
python3 -m http.server 3000 --bind 127.0.0.1
```

In a second terminal with Playwright installed, run the following. Use an otherwise idle computer for frame measurements.

```sh
node tests/sync.cjs
node tests/offline.cjs
node tests/browser.cjs
node tests/benchmark.cjs
node tests/live.cjs
```

To regenerate evidence, the following commands write intermediate files under `work/` and replace the corresponding captures in `evidence/`. They require FFmpeg with H.264 and AAC encoders. Video generation can take several minutes on software rendering.

```sh
node tests/captures.cjs
node tests/scores.cjs 0 1 2 3 4
node tests/acoustics.cjs work/tour.pcm
node tests/film.cjs 0 1 2 3 4 5 6
python3 tests/encode.py
```
