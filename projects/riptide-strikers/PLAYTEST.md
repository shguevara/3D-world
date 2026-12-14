# Playtest protocol

Use a current desktop browser. Run `npm start` from this folder and open [localhost:3000](http://localhost:3000/). Select **Play**. Use **Esc → Restart** for a fresh first possession before each drill. Expected outcomes describe the mechanics. A live opponent can still change the outcome.

## Ten short drills

| Drill | Input | Expected observation |
|---|---|---|
| Opening strike | Hold K from kickoff for about 0.7 s. Press Up as you release K. | The gold window shows PERFECT. A gold spiral arcs past the front defender and hooks toward the upper corner. A central tap takes a flatter line. |
| Aerial attack | Tap Up + J and release direction. Wait for Mika to gather, then hold K to the gold window. Release toward the opposite corner. | The marker transfers to Mika. Skyfall rises over intervening players, dives with a pink streak, and splashes nearby runners off their feet. |
| Power run | Tap Down + J to Bo. Once in possession, charge K and release toward a defender. | The low purple Breaker can bowl through a blocker. A perfect strike can pierce two. |
| Pass height | Compare Up + J to Shift + Up + J. Hold Up through receipt in both. | The lofted pass separates from its shadow and can cross a wake. The receiver can run onto either pass. Extreme direction changes can still miss. |
| Steered wake | Press Right + Space, then immediately steer Down as the slide travels. | The route curves, the ball follows the arrows and exits downward. Try a straight slide for comparison. The wake gauge refills after recovery. |
| Defensive reversal | Pass to a side, then let a defender take the ball. Use J to switch. Meet the carrier with Space held in their path. | Contact tumbles the carrier and puts the ball on the tackler's path. If both slide into contact, both can tumble. An empty line stays dangerous after a miss. |
| Wake Relay | Draw a slide across an unused route just ahead of a low ball. Try the same scenario with a lob. | A ride reaching the crossing after sufficient travel transfers to the second route. Look for WAKE RELAY ×2. A high lob skips capture. The automated setup below guarantees the junction. |
| Volley return | Face an incoming shot, aim and tap K just before contact. Repeat too early. | The short gold arc signals the window. A fast drive returns as the runner's special. A mistimed attempt can lead to a body block or a loose ball. |
| Surge | Watch the top left meter and listen for the horn. Slide through the advancing white crest. Compare braking in and out of the band. | Affected routes turn gold. A ball launched from one gains pace and lift. Low loose balls drift with the flow and wet runners slide further. The next crest travels the other way. |
| Full match | Pause while moving, read How to Play, resume and restart. Let the next match finish. Choose Rematch. | Play stops during menus. Resume retains the score and clock. Restart and rematch restore 01:30, 0–0, Kai at kickoff, no wakes. A level score at zero enters golden goal. |

## Practice and replay checks

1. Select **Practice** on the title screen. Wait before each lesson to verify it holds until your first action. Tap J, then J again while the pass travels. Kai should run forward and receive Mika’s return.
2. Slide with Space and tap K immediately. The early shot should cause a retry. Try again, releasing K when the short bar turns gold, roughly 0.3 s into the slide. Mika should launch Skyfall.
3. Press J to serve and tap K as the ball enters Bo’s circle. A successful volley should launch Breaker. In the last drill hold K about 0.7 s and aim up as you let go. A perfect goal should show the four attempt counts. Choose **Play match** and check the fresh clock and score.
4. Score a goal, press R, pause with Space, and drag across the field. Check that the orbit changes the perspective on the net and trajectory. Scroll to zoom. Cycle C and S, seek with the keyboard and scrub the time bar. Close with Esc. The live clock, score and restart should pick up where you stopped.
5. Open **Goal replays** via pause, exit to pause and resume. Open it again after multiple goals at full time. Check ↑ and ↓ against the scores. Select **Rematch** and press R before the next goal. No old clip should open.

## Cup, new field rules and download checks

1. Open Tide Cup on a fresh profile, press Right and Enter. Sunset Pier should start as an exhibition. Hold Shift + K for roughly 0.72 s. Aim up as K is released. Check the guide, rail sparks and orange trail. In clear space the shot should rebound toward the lower corner.
2. Start an exhibition at Neon Bay. Tap Shift + K without steering, then repeat after holding for about 0.7 s. A low ball enters the left vortex, rises above midfield and comes down at the right one. Watch for a slide stealing the exit. An ordinary high lob bypasses an entrance.
3. Beat the opener, reload the page and reopen Tide Cup. The pier should be selected. Lose a match, retry and win. Win the final, review a goal and return to the bracket. The count should show one additional title. Start a fresh campaign.
4. Use R after a goal. Change the camera and speed. Press V to start an export and V to cancel. Try a complete export with sound, then with M enabled. Check the files and close the replay. The time, score and live positions should stay intact. A browser with no media recorder should offer a still frame.
5. Try scoring twice with the same runner at the same post. Watch the keeper guard the repeated corner. Fake that windup and pass or change lanes. In a celebration, press Enter after the opening animation to advance to kickoff.

## Repeatable automation

Run `npm ci` and `npm run build` once. Set `CHROME` to a local Chromium executable when necessary. Results are written under `evidence/`.

- `npm test` exercises seeded simulation, contact, control and ball rules. Use `npm run series` for 128 automated seeds per pitch and separate histograms. To isolate a junction run `node --test --test-name-pattern="crossing wake" tests/match.test.js`. For a goal directly off a dormant slide use `--test-name-pattern="dormant slide"`.
- `npm run check` dispatches browser keyboard events, checks the UI, plays three accelerated matches, and captures the views. In the recorded Chromium version, seed 8 at tick 2,376 shows Tidal Blast. Seed 7 at tick 4,877 shows a two-wake relay. These moments use scripted decision-making and ordinary match rules. Different math implementations may diverge on long trajectories.
- `npm run drills` uses keyboard and pointer events to complete practice and check the replay controls, match state and clip resets. `npm run replay` cycles camera angles over a real-time 30-second sample after warmup.
- `npm run cup` drives exhibitions and a four-match campaign using the ordinary simulation with seeded starts and sparse rendering. `npm run arenas` measures live play on both new pitches.
- `npm run export` tests file downloads in Chromium. Install FFmpeg and ffprobe for this test. To keep the decoded examples, set `RIPTIDE_EXPORT_DIR` to an existing empty directory.
- `npm run input` measures keyboard handlers through the next simulation read and renderer submission. `npm run bench` collects two wall-clock samples. `node tests/finishes.js` times a third sequence of repeated special-shot kickoffs. `npm run endurance` plays two full matches at browser speed with automated controls. Allow several minutes including celebrations.
- Check sound on speakers or headphones. Listen for three distinct charged kicks, the approaching surge horn, the rising wake cue and scoring fanfare. Try **Settings → Reduced effects** and confirm that the camera stays still. Check standard gamepad mapping on actual hardware if available.

## Human evaluation still needed

Give a first-time player one round without instructions beyond the in-game guide. Ask which direction a wake will fire, how they identified their runner and what made a goal feel earned. In a second round, ask for an intentional bank, wake interception or volley. Record missed commands, confusing collisions, the score and whether they choose another rematch. Automated results cannot answer these questions.
