# The Journey of a Tick

A six-chapter, English-language Three.js exhibition about a hand-wound watch. Start at 10:08, lift off the dial, wind the spring, follow the train and slow a single release. Return to the assembled watch to connect the counted releases to all three hands.

[![Running watch with a textured dial and small seconds](evidence/01-opening.png)](The-Journey-of-a-Tick.html)

## Launch

Download [The-Journey-of-a-Tick.html](The-Journey-of-a-Tick.html) with GitHub’s **Download raw file** action. It contains the app, fonts, notices and rendering code in one file. On a browser that permits local HTML, open the downloaded file. The tested path is HTTP. For example, serve this directory with `python3 -m http.server 3000` and open [the standalone app](http://localhost:3000/The-Journey-of-a-Tick.html). No login, API key, CDN, remote models or external font service is required. The links in Evidence are optional reading.

## Source workflow

From this folder, with Node.js 24 and npm 11 installed, run the following commands.

```sh
npm ci
npm run dev
```

Open [localhost port 3000](http://localhost:3000). For the optimized version, stop the dev server and run the following commands.

```sh
npm run build
npm run preview
```

The build writes a relative-path site to `dist/` and refreshes the tracked HTML edition. Host the complete `dist/` directory or the single HTML file. The local app and preview use port 3000.

## Controls

- Drag the model, scroll to zoom, or open **Rotate** for buttons. With the stage focused, use the arrows, plus, minus and Home. Selecting an accessible entry in **Components** locates the part in 3D. **Return** restores the chapter preset.
- Use the numbered chapters or the previous and next buttons. **Layers** controls the front, case, bridges and subsystems. **Separate layers** is an explanatory displacement. Reassemble or restore the chapter to return to its default view.
- The central control pauses at the exact phase. Space also works outside interactive controls. Playback speed changes simulated seconds per real second. Use Tab and Enter to operate buttons, and left and right arrows within the reading tabs.
- In **Capturing Energy**, select the crown or **Wind the crown**. **Set five releases** applies at a safe lock. Play to exhaustion, wind, then choose **Restart**. A paused or stepped transport still needs Play or another step after restarting.
- In **Inside a Tick**, try 0.1× and **Advance phase**. Each step pauses and advances to one phase boundary. Predict what a stopped balance will do, then select **Hold balance**. A pending hold needs Play or stepping to complete the next lock.
- **Energy Becomes Time** includes a four-question self-check. Reset here or in **Settings**. Settings also offers reduced camera motion, high contrast, a diagram alternative and a 1× pixel density limit. Settings last for the page session and survive a reset. The experience is silent.

## Verification

```sh
npm test
npm run build
npm run verify
npm run benchmark
```

The model and mesh tests use Node’s test runner. The browser scripts serve the built HTML temporarily on loopback. They use Playwright with an installed Chromium at `/usr/bin/chromium`, a path provided in `CHROMIUM`, or the Playwright browser installed with `npx playwright install chromium`. Verification refreshes the screenshots. Run the benchmark separately to avoid timing interference. It takes about two minutes and rewrites [benchmark.json](evidence/benchmark.json).

See [BENCHMARK.md](BENCHMARK.md) for measured performance, test scope, screenshot links and untested devices. See [EVIDENCE_REPORT.md](EVIDENCE_REPORT.md) for the source and claim register, model assumptions and open review gates.

## Implementation

Three.js r187 renders the interactive watch using WebGL 2. The meshes, procedural surfaces, lighting map, dial artwork, leather and explanatory graphics are generated locally. Vite 8.4.2 packages ES modules, Fontsource fonts and Lucide SVG icons. The lockfile pins all dependencies. [Third-party notices](public/THIRD_PARTY_NOTICES.txt) are embedded in the standalone edition and shipped with the site.

| File | Responsibility |
| --- | --- |
| [movement.js](src/movement.js) | One deterministic release clock, event batching, reserve, controls and unwrapped angles |
| [layout.js](src/layout.js) and [wheels.js](src/wheels.js) | Fixed axes, tooth spacing, clearance, pinion phases, rims, spokes and flexible ribbons |
| [machine.js](src/machine.js) and [escapement.js](src/escapement.js) | Winding train, running train, display works, balance, roller, fork and jewels |
| [craft.js](src/craft.js), [watch.js](src/watch.js), [dial.js](src/dial.js) | Materials, reflection cards, turned case, strap, dial texture and faceted hands |
| [scene.js](src/scene.js) and [render.js](src/render.js) | Camera, layer transforms, picking, model synchronization and reusable rigid WebGL passes |
| [main.js](src/main.js), [content.js](src/content.js), [illustrations.js](src/illustrations.js) | Accessible controls, teaching text, live readouts, quiz and fallback |

## Scope

The reference architecture is the manual ETA 6497-1. Nominal timing and functional relationships guide an **educational kinematic reconstruction**. Tooth counts, pivot coordinates, contact clearances, phase lengths and winding gestures are design inputs. The spring illustrations convey winding and oscillation qualitatively. The mechanism imposes timing and omits recoil, contact forces, friction, setting, true power curves and specimen variation. Layer separation and isolated close-ups are teaching views. No manufacturer affiliation or approval is implied.

Verified on headless Chromium under Debian with software WebGL 2, including a mobile viewport and touch emulation. Initial shader compilation and internal views can be slow on software renderers. Use the text and diagram view when needed. Physical GPU, mobile hardware, Safari, Firefox, assistive-technology sessions, specialist review and learner studies remain unverified.
