# Cathedral of Sound

A walkable instrument in five movements, drawn with WebGL 2 and played with Web Audio.

[Open the cathedral](index.html) · [Single-file edition](Cathedral-of-Sound.html) · [Listening room](evidence/index.html) · [Benchmark](BENCHMARK.md)

![Celestial Choir from the entrance to the nave](evidence/opening.png)

## Begin

Open **Cathedral-of-Sound.html** in a current desktop browser with WebGL 2 and hardware acceleration enabled. The file contains the entire playable work. You can copy it to another computer by itself. If you have the complete folder, you can also open **index.html**. No installation, audio samples, model files, web fonts, CDN or internet connection are needed.

Choose **Enable sound**. Start with the device volume low, especially with headphones. Click **Celestial Choir** at the lower left to change the music or turn on **Continuous Journey**. The gear at the top right opens the listening and display settings.

The first view is 57 seconds into Awakening. The diamond on the lower right marks your place in the three-minute cycle. Drag it to explore a different moment. To watch the Crown arrive, move to 01:48 and look above the centre of the nave.

## Rising voices in Celestial Choir

[Watch and listen to ten seconds of the new passage](evidence/resonance.mp4). To follow it yourself, enable sound, set the timeline to **00:55** and press **H**. Listen to the low entry on your right at 56.75 seconds and the high response on your left at 58.625 seconds. A third voice enters farther down the nave at 60.5 seconds. Look up to see the light cross the vault.

Each entry articulates a voice already singing in the chord. A ring spreads across the water as a luminous front travels up the corresponding pillars. The strands bow outward, oscillate and settle behind it. Ribs carry the front over the keystone, related pitches answer more quietly, and the Crown responds as the wave reaches its petals. Higher voices travel faster. The first light at the base and the audible attack share a start time.

The browser schedules each accent ahead on the Web Audio clock. Each frame reconstructs the wave from elapsed note time and uses the browser's output timestamp or reported audio latency when available. A skipped frame advances to the current position. Muting keeps the score moving. Dragging the timeline cancels pending attacks and restores the new point in the phrase. This first release of the effect covers Celestial Choir. The other four scores retain their original voicing and forms.

## Walk and listen

| Action | Control |
| --- | --- |
| Walk forward, left, back or right | W, A, S, D |
| Walk faster | Hold Shift while moving |
| Look around or straight up | Drag the world or use the arrow keys |
| Nudge forward or back | Mouse wheel |
| Choose an experience | E or the lower-left title, then select a piece. Keys 1–5 also work |
| Enable or mute sound | M or the sound control |
| Adjust volume | Gear → Volume |
| Switch to a ground-level camera drift | C or Gear → Cinematic view. Moving or dragging returns control to you |
| Reset the camera while the music continues | R or Gear → Reset view |
| Fullscreen | F or the corner brackets |
| Hide or restore the interface | H. Click the view or press Escape to restore it |
| Close a panel | Escape, the close button or the world outside it |
| Change rendering or motion | Gear → Graphics quality or Reduced motion |

**An acoustic walk.** From the opening, head diagonally toward the first pillar on your right. Stop just short of the rings. Turn with the arrow keys and listen for the low voice moving across your headphones. Pass through the column into the outer aisle, then walk back toward the golden thread down the middle. Look up as you approach it. The petals separate in depth and the upper voices become clearer.

You remain 1.68 metres above the floor. The light is permeable. The camera can pass through a pillar, circle it, move down either aisle or stand beneath the Crown. For a hands-off performance, enable Continuous Journey, optionally turn on Cinematic view, then press H. Leave the tab in the foreground. Switching to another tab pauses the clock and fades the master output.

## The score

| Time | Phase | What to listen for |
| --- | --- | --- |
| 00:00–00:25 | Latent Field | Two distant fundamentals under residual filaments |
| 00:25–01:05 | Awakening | Low registers rise through the columns and the first ribs appear |
| 01:05–01:55 | Confluence | Independent modulation phases draw together and the vaults close |
| 01:55–02:25 | Revelation | The Crown opens and the resonators share a breathing envelope |
| 02:25–03:00 | Dissolution | The highest partials and suspended layers leave first |

A single selection repeats on a 180-second clock. The chord sequence rotates and the phase offsets vary on each return. A manual change blends from the current mix for 20 seconds, including when a change is already in progress. To keep both fields legible, a fresh selection starts at the outgoing phase time constrained to 39–106 seconds. The camera remains independent.

Continuous Journey starts the next piece at the end of Revelation and blends the outgoing Dissolution with the next Awakening. It visits all five in menu order and returns to the choir. Selecting a piece yourself turns off automatic progression.

## Rendering choices

Auto begins at full detail and steps down when frames take too long. Choose **Low** for a slower machine. It reuses the same architecture with fewer segments, simplified membranes and a lower-resolution floor and atmosphere. **Balanced** draws the complete lattice and uses multisampling when available. **High** increases render resolution where the pixel budget allows. Quality changes leave the score and camera intact.

Reduced motion honours the operating system preference at launch. It replaces the travelling choir beams with a gentle change in brightness, reduces deformation and makes camera controls gentler. The five musical phases still run at normal speed. If you see a WebGL warning or unusually low frame rates, check that the browser can use a graphics processor.

## Source guide

| File | Purpose |
| --- | --- |
| [index.html](index.html) and [src/style.css](src/style.css) | Interface, local SVG icons and responsive layout |
| [src/resonance.js](src/resonance.js) | Chords, spectral ratios, phase locking, cycle envelopes and the transition mixer |
| [src/architecture.js](src/architecture.js) | Mathematical curves, ruled membranes, resonant columns, rib networks and five volumetric Crowns |
| [src/build.js](src/build.js) | Background generation of additional scores when served over HTTP |
| [src/shaders.js](src/shaders.js) | GPU displacement, light summation, atmosphere, ripples, reflection, glow and reconstruction |
| [src/renderer.js](src/renderer.js) | WebGL resource ownership, camera projection and render passes |
| [src/sound.js](src/sound.js) | Harmonic synthesis, spatial gains, stereo room response and output ceiling |
| [src/app.js](src/app.js) | Input, interface, clock integration, adaptive quality and offline generation |
| [standalone.py](standalone.py) | Rebuilds the single-file edition from the local source |
| [tests](tests/) | Optional verification and evidence scripts |

For a local HTTP server, run the following from the extracted folder and open <http://127.0.0.1:3000/>. The server enables the background worker. The offline edition generates one bay at a time on the main thread.

```sh
python3 -m http.server 3000 --bind 127.0.0.1
```

After editing source, run `python3 standalone.py` to refresh **Cathedral-of-Sound.html**. The generated file is disposable. Keep edits in the source files. See [BENCHMARK.md](BENCHMARK.md) to reproduce the checks and recordings.
