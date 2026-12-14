# Riptide Strikers 1.2.0 · Verification report

## Build and environment

- Runtime revision SHA-256 `40c8d0fcb635512763477941eb264fa5f9bf3483f88a3f72a9ea5d70f62a70b4`. Recalculate with `node --input-type=module -e "import {revision} from './tests/harness.js'; console.log(await revision())"`.
- Measured on 2026-12-14 UTC in a Cloud VM running Debian 13, Linux 6.18.64 x86-64, AMD EPYC 9V45, five visible logical CPUs, four CPU equivalents by quota, 16 GiB memory limit. Physical GPU and presentation hardware unavailable.
- Node.js 24.22.3, Playwright Core, headless Chromium 156.0.8078.79. Viewport 1366 × 768, DPR 1, Canvas 2D 1600 × 900, default effects, music and audio enabled for real-time measurements. The accelerated multi-match scenarios muted audio. The export suite recorded both enabled and muted runs.
- Target of 60 FPS on this reference configuration. Numbers below are measured. Feature descriptions are implementation reports. Visual findings are author inspection. No human enjoyment ratings or estimated device results are presented.

## Frame timing

Each run warmed up for five seconds and recorded the following 30 seconds. Match samples record wall time between consecutive completed JavaScript paint calls on the ordinary requestAnimationFrame loop. Replay timing measures requestAnimationFrame intervals while the camera plays the clip. This includes scheduling gaps. Browser compositing, hardware scanout and perceived latency are unmeasured.

| Workload | Warmup / sample seconds | Frames | FPS | Median ms | p95 ms | Longest ms |
|---|---|---:|---:|---:|---:|---:|
| Breakwater | 5.004 / 30.000 | 1,800 | 60.00 | 16.6 | 17.6 | 34.3 |
| Breakwater stress | 5.006 / 30.015 | 1,800 | 59.97 | 16.7 | 17.1 | 37.4 |
| Sunset Pier | 5.007 / 30.016 | 1,801 | 60.00 | 16.7 | 17.1 | 29.6 |
| Neon Bay | 5.001 / 30.016 | 1,799 | 59.94 | 16.7 | 18.7 | 32.9 |
| Repeated special attacks | 5.007 / 30.015 | 1,798 | 59.90 | 16.7 | 19.6 | 45.0 |
| 3D goal replay | 5.015 / 30.022 | 1,777 | 59.19 | 16.7 | 19.4 | 55.0 |

- [Normal and stress samples](evidence/frames.json) used the same seed and automated controls. Ordinary play included 12 rides and 583 surge frames. Stress added a route every 0.58 s and a crash effect every 0.097 s of open play. It reached 215 particles, 14 rides, one goal and 698 surge frames. Five normal intervals and three stress intervals exceeded 25 ms.
- [Additional arena samples](evidence/arenas.json) recorded nine charged rebounds and three goals on the pier, three Skyways and one goal at night. One pier interval and five night intervals exceeded 25 ms.
- The two Breakwater runs had no named special. The [separate finishing drill](evidence/finishes.json) included three Cyclones, three Skyfalls, three Breakers and three goals. The [replay sample](evidence/replay-timing.json) looped a Cyclone at half speed with eight camera changes. It measures interactive playback only. Endurance ran concurrently with the additional arena, finishing and replay samples. Other checks also shared the VM for parts of these runs.
- Median/p95 JavaScript paint times were 0.4/0.7 ms normally, 0.7/1.0 ms under stress, 0.5/0.7 ms at sunset and 0.8/1.2 ms at night. The instrumented Canvas paint operations on a separate frame totaled 645, 726, 591 and 558 respectively. These counts cover six Canvas methods, including ten image draws per sample. GPU draw submissions and rendered triangles are unavailable through this renderer.

## Interaction and end-to-end checks

[Keyboard trace](evidence/input.json) recorded all 32/32 input events in each workload. Repeated D, J, K release and Space events were timed from the input handler through the next simulation read and first subsequent paint submission. The stress check added crash particles every frame. A second headless browser was running endurance concurrently.

| Handler to | Normal median / p95 ms | Stress median / p95 ms |
|---|---:|---:|
| Simulation input read | 9.9 / 13.0 | 9.9 / 10.3 |
| Render submission | 10.5 / 13.8 | 10.6 / 11.2 |

- [Simulation results](evidence/tests.txt) show 37/37 tests passing, including 24 seeded completions, a deterministic repeat, keeper possession, golden goal and an unattended game.
- [Browser checks](evidence/browser.json) cover real keyboard dispatch, pause, menus, reset, four layout sizes, a simulated standard gamepad, two emergent wake events and the isolated single-file HTML. Three accelerated browser matches ended 4–1, 7–2 and 3–2. The last went to golden goal. They used 120 Hz simulation with sparse rendering. Only the timing runs support FPS claims.
- [Real-time endurance](evidence/endurance.json) ran the regular animation clock and renderer with a scripted pilot in the human slot. Two matches with a rematch between them took 109.90 and 112.36 wall seconds including stoppages. The Suns won 4–1 in regulation and 3–2 after 4.19 seconds of extra time. The second match included 29 rides, 22 tackles, 13 specials, five wake finishes, two volleys and 34 banks. Neither pilot called a one-two in these runs.
- [Practice and replay checks](evidence/features.json) passed seven grouped scenarios. Keyboard inputs cleared four drills with attempt counts 1, 2, 1 and 1. Pointer and keyboard tests covered orbit, different presets, speed, seeking, pause, switching goals and closing. The score, phase, positions of the ball on the pitch, clocks and statistics stayed fixed during review. Restart and rematch cleared previous clips.
- [Cup and arena tests](evidence/cup.json) passed seven grouped scenarios including an exhibition strike, a Skyway interrupted by a defensive wake, five desktop layouts and the standalone night pitch. Four accelerated matches used the same field rules and automated input. Breakwater finished 4–1. The browser reloaded before a 5–6 pier loss and a 6–1 retry. The 3–2 final awarded one trophy. Opening a replay and returning to the tour preserved that count.
- [Export checks](evidence/export.json) passed cancellation, a clip with game audio, a muted second angle and the PNG fallback. FFmpeg and ffprobe decoded a 4.564 s VP8/Opus file with 127 video frames at 1280 × 720. Mono PCM peak was 0.517 of full scale, RMS 0.053. The 2.267 s muted clip contained 67 video frames and no audio stream. Export is paced in real time and may fall below its 30 FPS target.
- No uncaught page exceptions, console errors or failed requests were logged in the passing browser tests. The Web Audio context ran in both endurance matches. Listening quality remains unverified. Local-file navigation was blocked by the test browser’s policy. The isolated bundle checks served just the HTML over loopback HTTP and blocked other requests.

## Match variety and tuning

The [automated series](evidence/series.json) ran 128 seeds per arena in Node with a scripted pilot in the human slot. All 384 matches reached results. This includes the first 24 Breakwater seeds from the simulation suite. The pilot uses the game's decision code, while player selection and support still follow single-player rules. This is a sample of AI behavior. A human win rate cannot be inferred.

| Pitch | Suns wins | Orcas wins | Unique scores | Golden goals | Suns / Orcas goals | Featured interactions |
|---|---:|---:|---:|---:|---:|---|
| Breakwater | 71 | 57 | 38 | 23 | 450 / 396 | 613 wake finishes |
| Sunset Pier | 47 | 81 | 52 | 24 | 621 / 674 | 4,118 charged rail hits |
| Neon Bay | 58 | 70 | 39 | 22 | 386 / 428 | 1,362 Skyway flights |

In early development the pier produced 623 goals across 24 seeded games. After tuning bank selection and keeper response the same set produced 259 in the intermediate build. A repeated upper-corner kickoff also scored every time in an isolated trial. The final keeper test verifies two successful shots followed by a save on the third identical attempt across 20 seeds. The visible commitment leaves the opposite side open.

A cup retry test initially assumed the same result for pier seed 5 in Node and Chromium. Direct checks produced 4–3 and 4–6 respectively. The test now uses seed 6, which wins in both tested engines. Long simulations are sensitive to numerical differences. The replay stores sampled positions so playback does not rerun the simulation.

## Acceptance and mandatory functionality

| Gate | Status | Evidence and limits |
|---|---|---|
| AC01 · Start, guide, single-player match, score, timer and result | Pass | Browser controls, two full-speed automated matches, accelerated matches, tied-clock unit test |
| AC02 · Responsive keyboard movement, pass, shot, tackle, special | Pass in sampled cases | Input trace, key-driven first-step checks, ground and lob receivers, release, slide steering, in-flight one-two and wake finish |
| AC03 · Autonomous field players and keepers | Pass | Unattended simulation, interception and distribution tests, real-time shots, tackles, saves and passes for both teams |
| AC04 · Three different controllable runners and special abilities | Pass | Browser released all three with K. Unit tests measure lateral velocity reversal, elevation and splash, and piercing displacement |
| AC05 · Possession, collisions, rebounds, aerial behavior, spin, recovery | Pass | Scripted tackles, double slide, body contact, board and bar reflection, gravity, lob, volley, keeper save and release |
| AC06 · Dynamic arena | Pass | Wet and dry comparisons, alternating sweeps, Tidal Blast, reflected shot accuracy, rail activation, airborne transfer and a stolen exit |
| AC07 · Original Wake Relay | Mechanics pass, human discovery unverified | Both-team capture, interceptions, expiration, dormant goal and junction tests. On-screen guide, arrow animation, seed 7 relay, seed 8 Tidal Blast and a disrupted wake finish |
| AC08 · Art and audiovisual integration | Inspected, hearing unverified | Original title, cast, arena, effects and interface inspected. Web Audio running during shots and goals. Human aesthetic judgment remains open |
| AC09 · Ball, selected runner, threats and state | Inspected | Full-field framing, high-contrast ball, shadow, ring, target preview, charge and finish meters, exclamation mark and surge indicators. Crowded interactions still need human assessment |
| AC10 · Repeated matches | Pass for tested sample | 384 seeded Node completions, three accelerated quick matches, four cup rounds and two real-time matches |
| AC11 · Runtime performance | Measured | Timing tables, JSON traces and separate Canvas call sample |
| AC12 · Pause, resume, restart and rematch | Pass | Browser asserts frozen state in pause, retained progress on resume, fresh score, clock and replay history on restart and rematch |

The optional standard gamepad path was checked with simulated stick and B input. No physical pad or non-Chromium browser was available for this report.

## Protected invariants

| Invariant from the vision | Status and check |
|---|---|
| One ball, both goals and one human marker | Inspected in kickoff, attack and surge captures. Fixed projection throughout open play |
| Missed slides stay live for both sides. High and carried balls bypass them | Pass in dormant-goal, opposing-path and high-ball tests |
| Visible exits, bounded rides | Pass in steer, expiration and one-use crossing tests. Rendering uses the simulation tangent |
| Skill belongs to the runner | Pass for all three K releases, the fast-volley conversion and the timed wake finish |
| Shared team rules | Inspected shared runner, contact and shot code. Pass for goals via dormant paths in both directions. Both teams scored and used wake finishes in the series. Human balance remains unmeasured |
| Warn before a surge, affect both ball and feet, keep playing | Pass in field comparison, surge capture and live rendering samples |

## Captured frames

The [14-second highlight reel](evidence/tide-cup.mp4) combines three game exports transcoded to H.264 and AAC with FFmpeg. Watch Kai curl a Cyclone out of a wake, bank a goal off a heated rail, then set up Mika’s Skyfall via the Skyway. The tested browser saves individual replays as WebM.

[Tide Cup](evidence/cup.png) · [Bank preview](evidence/bank-aim.png) · [Fire bank](evidence/fire-bank.png) · [Sunset replay](evidence/pier-replay.png) · [Skyway theft](evidence/skyway-steal.png) · [Trophy](evidence/champions.png) · [Completed cup](evidence/cup-complete.png)

[Title](evidence/title.png) · [Guide](evidence/guide.png) · [Charge window](evidence/charge.png) · [Wake Relay](evidence/relay.png) · [Goal](evidence/goal.png) · [Results](evidence/results.png)

[Return volley](evidence/practice.png) · [Wake finish](evidence/wake-finish.png) · [Practice complete](evidence/practice-clear.png) · [Chase camera](evidence/chase.png)

![Opening kickoff](evidence/kickoff.png)

![A slide takes the carrier down during the surge warning](evidence/gameplay.png)

![Tidal Blast during the moving surge](evidence/surge.png)

![Perfect Cyclone bending around the defense](evidence/cyclone.png)

![Perfect Fire Bank at Sunset Pier](evidence/pier-goal.png)

![Skyway across Neon Bay](evidence/skyway.png)

![Rewinding a Cyclone from the corner camera](evidence/replay.png)

## Compromises and next checks

The three pitches share field dimensions and mirrored runner archetypes. The fixed live view favors anticipation but limits face detail and allows momentary overlap. Replays use 3D pitch geometry with illustrated runners facing the camera. Oblique views can reveal that flatness. A short animation after the crossing shows the net catching the ball. The replay buffer is temporary. Download a clip before starting the next match. Encoding and file support vary by browser. Steering assist makes keyboard passing forgiving. Automated play cannot establish whether the challenge suits a newcomer. The next useful pass is a first-time player study on wake discovery, practice timing, keeper difficulty and whether a replay explains a turnover, followed by a physical gamepad, speaker and cross-browser check. See [PLAYTEST.md](PLAYTEST.md) for the procedures.
