# Riptide Strikers 1.1.0 · Verification report

## Build and environment

- Runtime revision SHA-256 `6929b8952f5abf99d0593f0c8dddab802ba913462fd7af234f33cedbac577fd9`. Recalculate with `node --input-type=module -e "import {revision} from './tests/harness.js'; console.log(await revision())"`.
- Measured on 2026-12-14 UTC in a Cloud VM running Debian 13, Linux 6.18.64 x86-64, AMD EPYC 9V45, five visible logical CPUs, four CPU equivalents by quota, 16 GiB memory limit. Physical GPU and presentation hardware unavailable.
- Node.js 24.22.3, Playwright Core, headless Chromium 156.0.8078.79. Viewport 1366 × 768, DPR 1, Canvas 2D 1600 × 900, default effects, music and audio enabled for real-time measurements. The accelerated whole-match runs were muted.
- Target of 60 FPS on this reference configuration. Numbers below are measured. Feature descriptions are implementation reports. Visual findings are author inspection. No human enjoyment ratings or estimated device results are presented.

## Frame timing

Each run warmed up for five seconds and recorded the following 30 seconds. Match samples record wall time between consecutive completed JavaScript paint calls on the ordinary requestAnimationFrame loop. Replay timing measures requestAnimationFrame intervals while the camera plays the clip. This includes scheduling gaps. Browser compositing, hardware scanout and perceived latency are unmeasured.

| Workload | Warmup / sample seconds | Frames | FPS | Median ms | p95 ms | Longest ms |
|---|---|---:|---:|---:|---:|---:|
| Normal seeded play | 5.000 / 30.016 | 1,800 | 59.97 | 16.6 | 17.8 | 40.9 |
| Stress | 5.002 / 30.015 | 1,801 | 60.00 | 16.6 | 19.0 | 20.4 |
| Repeated special attacks | 5.003 / 30.015 | 1,800 | 59.97 | 16.7 | 17.1 | 40.5 |
| 3D goal replay | 5.010 / 30.016 | 1,797 | 59.87 | 16.6 | 18.2 | 42.0 |

- [Normal and stress samples](evidence/frames.json) used the same seed and automated player decisions. Normal play included 12 rides and 584 frames of active surge. The stress script added an unused route every 0.58 s and a crash effect every 0.097 s of open play. It reached 215 concurrent particles, 14 rides, one goal and 698 surge frames. One normal interval exceeded 25 ms. All stress intervals stayed below 25 ms.
- Neither the normal nor stress sample contained a named special. A [separate finishing drill](evidence/finishes.json) rotated through the three opening runners and repeated kickoff attacks. It included three Cyclones, three Skyfalls, three Breakers and three goals. The [replay run](evidence/replay-timing.json) looped a Cyclone at half speed with eight switches between the three viewpoints. Another browser ran endurance during these two additional samples.
- The measured median/p95 JavaScript paint times were 0.4/0.7 ms normally and 0.7/1.0 ms under stress. Counts on one extra untimed frame per condition were 641 and 727 Canvas paint operations respectively, including ten image draws each. These are Canvas API calls. GPU draw submissions and triangle counts are unavailable through this renderer.

## Interaction and end-to-end checks

[Keyboard trace](evidence/input.json) recorded all 32/32 input events in each workload. Repeated D, J, K release and Space events were timed from the input handler through the next simulation read and first subsequent paint submission. The stress check added crash particles every frame. A second headless browser was running endurance concurrently.

| Handler to | Normal median / p95 ms | Stress median / p95 ms |
|---|---:|---:|
| Simulation input read | 12.3 / 17.3 | 9.1 / 11.0 |
| Render submission | 13.1 / 19.4 | 10.1 / 11.9 |

- [Simulation results](evidence/tests.txt) show 27/27 tests passing, including 24 seeded completions, a deterministic repeat, keeper possession, golden goal and an unattended game.
- [Browser checks](evidence/browser.json) cover real keyboard dispatch, pause, menus, reset, four layout sizes, a simulated standard gamepad, two emergent wake events and the isolated single-file HTML. Three accelerated browser matches ended 4–1, 7–2 and 3–2. The last went to golden goal. They used 120 Hz simulation with sparse rendering. Only the timing runs support FPS claims.
- [Real-time endurance](evidence/endurance.json) ran the regular animation clock and renderer with a scripted pilot in the human slot. Two matches with a rematch between them took 109.71 and 112.55 wall seconds including stoppages. The Suns won 4–1 in regulation and 3–2 after 4.19 seconds of extra time. The second match included 29 rides, 22 tackles, 13 specials, five wake finishes, two volleys and 34 banks. Neither pilot called a one-two in these runs.
- [Practice and replay checks](evidence/features.json) passed seven grouped scenarios. Keyboard inputs cleared four drills with attempt counts 1, 2, 1 and 1. Pointer and keyboard tests covered orbit, different presets, speed, seeking, pause, switching goals and closing. The score, phase, positions of the ball on the pitch, clocks and statistics stayed fixed during review. Restart and rematch cleared previous clips.
- A [128-match series](evidence/series.json) with the automated pilot in Node produced 35 distinct final scores. The Suns won 67 and the Orcas won 61. In 22 matches, the clock expired tied. Both teams used wake finishes, with 351 for the Suns and 272 for the Orcas. This includes the first 24 seeds from the simulation suite. The pilot uses the game's decision code in the human slot. These results describe automated play only.
- During development an existing screenshot assertion missed the Tidal Blast after changes to attacking decisions altered seeded play. I located fresh surge and relay moments and reran the caption checks. The final browser runs logged no page exceptions, console errors or failed requests. The Web Audio context ran in both endurance matches. Sound quality has not been assessed by listening. Initial local-file navigation was blocked by this Chromium installation's administrator policy. The isolated bundle check instead served only the HTML over loopback HTTP and blocked other requests.

## Acceptance and mandatory functionality

| Gate | Status | Evidence and limits |
|---|---|---|
| AC01 · Start, guide, single-player match, score, timer and result | Pass | Browser controls, two full-speed automated matches, accelerated matches, tied-clock unit test |
| AC02 · Responsive keyboard movement, pass, shot, tackle, special | Pass in sampled cases | Input trace, key-driven first-step checks, ground and lob receivers, release, slide steering, in-flight one-two and wake finish |
| AC03 · Autonomous field players and keepers | Pass | Unattended simulation, interception and distribution tests, real-time shots, tackles, saves and passes for both teams |
| AC04 · Three different controllable runners and special abilities | Pass | Browser released all three with K. Unit tests measure lateral velocity reversal, elevation and splash, and piercing displacement |
| AC05 · Possession, collisions, rebounds, aerial behavior, spin, recovery | Pass | Scripted tackles, double slide, body contact, board and bar reflection, gravity, lob, volley, keeper save and release |
| AC06 · Dynamic arena | Pass | Wet and dry comparisons, alternating sweep direction, hot exit speed, seeded Tidal Blast |
| AC07 · Original Wake Relay | Mechanics pass, human discovery unverified | Both-team capture, interceptions, expiration, dormant goal and junction tests. On-screen guide, arrow animation, seed 7 relay, seed 8 Tidal Blast and a disrupted wake finish |
| AC08 · Art and audiovisual integration | Inspected, hearing unverified | Original title, cast, arena, effects and interface inspected. Web Audio running during shots and goals. Human aesthetic judgment remains open |
| AC09 · Ball, selected runner, threats and state | Inspected | Full-field framing, high-contrast ball, shadow, ring, target preview, charge and finish meters, exclamation mark and surge indicators. Crowded interactions still need human assessment |
| AC10 · Repeated matches | Pass for tested sample | 128 seeded Node completions, three accelerated browser matches and two real-time browser completions |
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

[Title](evidence/title.png) · [Guide](evidence/guide.png) · [Charge window](evidence/charge.png) · [Wake Relay](evidence/relay.png) · [Goal](evidence/goal.png) · [Results](evidence/results.png)

[Return volley](evidence/practice.png) · [Wake finish](evidence/wake-finish.png) · [Practice complete](evidence/practice-clear.png) · [Chase camera](evidence/chase.png)

![Opening kickoff](evidence/kickoff.png)

![A slide takes the carrier down during the surge warning](evidence/gameplay.png)

![Tidal Blast during the moving surge](evidence/surge.png)

![Perfect Cyclone bending around the defense](evidence/cyclone.png)

![Rewinding a Cyclone from the corner camera](evidence/replay.png)

## Compromises and next checks

The slice concentrates on one arena and mirrored runner archetypes. The fixed live view favors anticipation but limits face detail and allows momentary overlap. Replays use 3D pitch geometry with illustrated runners facing the camera. Oblique views can reveal that flatness. A short animation after the crossing shows the net catching the ball. There is no saved video or persistent history. Steering assist makes keyboard passing forgiving. Automated play cannot establish whether the challenge suits a newcomer. The next useful pass is a first-time player study on wake discovery, practice timing, keeper difficulty and whether a replay explains a turnover, followed by a physical gamepad, speaker and cross-browser check. See [PLAYTEST.md](PLAYTEST.md) for the procedures.
