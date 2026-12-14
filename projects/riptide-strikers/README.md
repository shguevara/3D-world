# Riptide Strikers · 1.2 — Tide Cup

A one-player, four-a-side arcade football game on three floating pitches. Play the red **Suns** against the blue **Orcas**. One round lasts 90 seconds of active play. The next goal breaks a tie.

![Tide Cup arena selection](evidence/cup.png)

[Watch three goals from the Tide Cup](evidence/tide-cup.mp4) · [Title screen](evidence/title.png) · [Kickoff](evidence/kickoff.png) · [Wake Relay](evidence/relay.png) · [Practice](evidence/wake-finish.png) · [3D replay](evidence/replay.png)

## Play locally

Use a current desktop browser and a keyboard. For the source edition, install Node.js 24 and run the following in this folder.

```sh
npm start
```

Visit [http://localhost:3000/](http://localhost:3000/). Playing requires no dependency install, account, remote assets or build. Set the environment variable `PORT` to use another port.

The standalone edition bundles all scripts, art and fonts into **Riptide-Strikers.html**. Open it in a modern browser that permits local HTML, or serve the file from a local HTTP server. To regenerate the bundle, run `npm ci` and `npm run build`. The result goes in `dist/`.

## Tide Cup

Choose **Tide Cup** from the title screen. Win at Breakwater, Sunset Pier and Neon Bay to lift the trophy. You can retry a defeat. Use **← / →** to preview a stop, then press **Enter**. Picking a stop other than the next one starts an exhibition. Wins and title count stay in this browser when local storage is available.

- **Sunset Pier** · Hold **Shift + K** to preview a bank. Aim up as you release K in gold. A low shot off an orange rail punches through a defender.
- **Neon Bay** · With no vertical input, **Shift + K** feeds the left whirlpool. The ball arcs to the right one. Slide across the landing ring to intercept a Skyway before it fires.

## Quick start

For a guided first round, choose **Practice**. Four short drills teach the one-two, wake finish, return volley and a perfect Cyclone past the keeper. Each drill waits for you and lets you retry.

For a match, press **Enter** or choose **Play**. The yellow ring and **1P** follow your runner. Run right and look for a shooting lane. From the opening spot, hold **K** until the bar reaches the gold window, then hold **Up** as you release. Kai's Cyclone can curl around the first defender.

| Action | Keyboard | Standard gamepad |
|---|---|---|
| Move and aim | WASD or arrows | Left stick or D-pad |
| Pass toward teammate / switch defender | J or Z | A |
| Call for a one-two | J again before the pass lands | A again |
| Loft a pass above wakes | Shift + J | LB + A |
| Shoot, hold for special, release to kick | K or X | X |
| Bank off a wall | Shift + K and aim up or down | LB + X and stick |
| Feed the home vortex at night | Shift + K, neutral aim | LB + X, neutral stick |
| Skip a goal celebration | Enter | A |
| Volley an incoming ball | Tap K just before contact | Tap X |
| Slide, steer a wake, tackle or ride | Space + direction | B + direction |
| Finish your slide with a special | Release K in the gold zone during your ride | Release X in gold |
| Pause or resume | Esc or P | Start |
| Menu | Up, Down, Enter, Esc | D-pad, A, B |
| Mute / fullscreen | M / F | On-screen controls |

**Space** leaves a path of arrows. With the ball, slide to ride your own line. A missed tackle leaves a path that either side can use for about four seconds. A crossing line can steal a ride. A surge turns touched paths gold and accelerates their exits.

The gear on the title screen and **Settings** in the pause menu control sound, music and reduced effects. During play, pause to restart or check **How to Play**. At full time choose **Rematch** or **Main menu**.

## Rewatch a goal

Press **R** after either side scores or choose **Goal replays** from pause or results. Drag to orbit and scroll to zoom. **C** cycles Corner, Chase and Aerial. **S** switches between half, quarter and full speed. **Space** plays or pauses. Use **← / →** to seek, **↑ / ↓** to change goals and **Esc** to return. The match stays frozen while you watch. Starting another match clears the clips.

Choose **Save clip** or press **V** to download a 720p replay with your chosen angle, speed and sound setting. Keep the tab visible until the download starts. Press V again to cancel. Browsers without supported recording offer **Save frame** as a PNG. The export uses the game canvas and its own synthesized sound. No camera, microphone or upload is involved.

## Verify or modify

Use Node.js 24, npm and Chromium. Browser scripts default to `/usr/bin/chromium`. Set `CHROME` to another Chromium executable if needed. `npm ci` installs development tools. Browser scripts use temporary loopback ports.

| Command | Check |
|---|---|
| `npm test` | Fixed-step physics, AI, input and complete match tests |
| `npm run build && npm run check` | Browser controls, menus, captures, accelerated matches and the standalone bundle |
| `npm run drills` | All four practice drills, a failed attempt, replays, menu return and history reset |
| `npm run replay` | Real-time performance across three camera views |
| `node tests/finishes.js` | Repeated charged shots from all three runners |
| `npm run input` | Keyboard event timing in ordinary and particle-heavy play |
| `npm run bench` | Two real-time, 35-second performance runs |
| `npm run series` | 128 seeded matches per arena in Node |
| `npm run cup` | Exhibitions, keyboard shots, persistent round results, retries and trophy |
| `npm run arenas` | Two 35-second runs on the new pitches |
| `npm run export` | Video, audio, mute, cancel and PNG checks. Requires FFmpeg and ffprobe on PATH |
| `npm run endurance` | Two full matches using the ordinary frame loop and automated controls |

See [Creative vision](CREATIVE_VISION.md), [game design](GAME_DESIGN.md), [technical design](TECHNICAL_DESIGN.md), [playtest scenarios](PLAYTEST.md) and [benchmark evidence](BENCHMARK.md).

The title illustration, bay and head sprites were generated for this project. The logo, trophy, uniforms, procedural stadiums, animation and synthesized soundtrack are original. Barlow and Barlow Condensed are bundled under the SIL Open Font License in [assets](assets/).
