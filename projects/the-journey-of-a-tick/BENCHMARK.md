# Prototype benchmark

**The Journey of a Tick · 1.0.0 · 12 December 2026**

This report covers the six core chapters. The comparison basis was the supplied visual brief, Implementation Prompt v1.0, Mechanical Model Contract v0.1 (MC), Integrated Prototype Specification v0.1 (IP) and Research & Evidence Pack v0.1 (EP). The tested artifact was generated in the working tree based on repository commit `24140215549c226070caa04ee2244035233d8f6d`. The SHA-256 below identifies the exact built edition independently of the commit that includes this report.

```text
64e1f7ddabdfff22c2c3093b8759655ac0d494249e96a073a35b7c80206293bb
```

## Test environment

| Item | Measured or configured value |
| --- | --- |
| Machine | Codex Cloud container, AMD EPYC 9V74 host, quota equivalent to two CPU cores, 8 GiB memory limit |
| System | Debian GNU/Linux 13 (trixie), Linux 6.18.64 x86-64 |
| Browser | System Chromium 156.0.8078.79, headless, Playwright 1.66.0 with software WebGL enabled |
| Graphics | Three.js 0.187.0, WebGL 2 through ANGLE, Vulkan 1.3 SwiftShader (Subzero). No physical GPU measurement. |
| Quality | Native DPR 1, antialiasing enabled, neutral tone mapping, procedurally lit PBR metals, 2,048 px dial map, 512 × 256 floating-point studio environment. Hand shadows and baked occlusion. No dynamic shadow maps. |
| Build | Node.js 24.22.3, npm 11.19.1, Vite 8.4.2, dependencies in [package-lock.json](package-lock.json) |
| Verification | Node test runner, Playwright, @axe-core/playwright 4.14.1. Standalone HTML served over loopback by [fixture.mjs](tests/fixture.mjs). |
| Viewports | Timings at 1,280 × 720, including a 576 × 515 WebGL canvas. Desktop captures at 1,440 × 810. Mobile capture at 390 × 844, emulated touch and reduced motion. |

## Measurements

[benchmark.mjs](tests/benchmark.mjs) opens the production HTML with the read-only QA snapshot and renderer counters enabled. The scene runs at 1×. For each view the script selects its camera preset, waits 5.1 seconds and samples at least 30 seconds of animation callbacks. No manual orbit or selection occurs during sampling. Times use `performance.now()`. Median and p95 use the nearest rank. A stall is an interval longer than 100 ms. [Machine-readable results](evidence/benchmark.json) include sample counts, simulation seconds, release deltas and renderer identification.

| View | Seconds | Browser frames/s | WebGL redraws/s | Median ms | P95 ms | Worst ms | Stalls | Calls | Triangles |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Opening | 30.00 | 52.30 | 10.00 | 16.7 | 35.0 | 65.3 | 0 | 17 | 8,124 |
| Transmission | 30.08 | 3.82 | 3.82 | 261.8 | 302.7 | 354.5 | 115 | 70 | 124,110 |
| Escapement | 30.03 | 9.92 | 9.92 | 98.4 | 120.1 | 157.8 | 88 | 37 | 38,936 |

**How to read these figures.** The browser callback rate counts animation frames available to the app. WebGL redraws count callbacks in which the renderer issued a new scene frame. The opening view skips rendering during locked intervals and reuses the rigid case and dial pass in video memory until the lighting, view or layers change. The hands are real meshes and only move during model advance. Several redraws can occur within one release. Transmission reuses its fixed plate pass. Draw calls and triangles are medians for redraws, including any compositing pass. GPU completion time and physical display refresh were unavailable.

- **Opening.** Fixed oblique perspective on the complete dial, three hands and crown. Only the hands and their shadows change at a steady view.
- **Transmission.** Near-normal perspective, plate, spring, four external train meshes and regulator. Overlapping faces and many lit edges make this the most expensive measured view.
- **Escapement.** Orthographic close-up, alternating pallets, balance, dynamic hairspring, live roller diagram and text panel.

**Result.** The proposed 60 FPS target was missed on this software renderer. Both internal views were below 30 FPS. All three samples counted 150 releases in approximately 30 simulated seconds. A single slow frame can cross multiple boundaries, which the event model batches. The renderer can skip intermediate positions when this happens. Use the phase control to inspect every stage. The measurements do not establish a hardware GPU frame rate.

## Checks and limitations

Commands executed in order were `npm run build`, `npm test`, `npm run verify` and `npm run benchmark`. The browser suite checks a freshly built HTML file, with no remote runtime requests required. Tests are [reproducible](README.md#verification). Earlier development captures were replaced after the final run. Direct navigation to a local file was blocked by the managed Chromium administrator policy. HTTP delivery of the same single file passed.

| Acceptance IDs | Result | What was verified |
| --- | --- | --- |
| MC M01, EP A02 | Pass | Initial n = q = 0 at u = 0.18, entry next. Two releases in 0.4 s. Escape −24°, fourth +2.4°. Both sides observed. |
| M02, A01 | Pass | 60 s gives 300 releases and +360° / +6° / +0.5° at seconds, minutes and hours. 3,600 s gives 18,000, +360° minutes and +30° hours. Also checked 86,400 s. |
| M03, M10 engineering portion, A03 | Pass at synthetic scope | Signed ratios for four running and two display meshes, held train and unwrapped angle checks. Sampled flank clearance in both directions at 161 positions over one pitch for each running, display and ratchet pair. No exact ETA profiles asserted. |
| M04, A04 | Pass at teaching scope | All five boundaries stepped on alternate cycles. Single commit at 0.15, advance complete at banking, balance continuous across the interval boundary. |
| M05–M06, A05 | Pass | 30, 60, 120 Hz and irregular elapsed-time chunks matched. Four seconds at 0.25× advanced one model second. Paused snapshots survived camera, layer, component and chapter changes. Reset restored defaults. |
| M07–M08, A06 | Pass | Five remaining releases, terminal bank at zero, correct restart direction, winding clamp, no display jump, pending hold, pause and inspection. Crown picked in the actual model. |
| M09, IP P01–P03, P07 | Pass at prototype scope | Document comparison, running first chapter, movement reveal, separate and restore layers, fixed source axes, signed gearing labels, live data and evidence dialog. See [evidence report](EVIDENCE_REPORT.md). |
| P04 | Pass | Linked inset and live labels, both release sides captured, ordinary phase steps, hold during inspection, restart, predicted lock and synchronized reassembly. |
| M11, P05–P06, A08 | Pass for tested paths | Keyboard activation, stage arrows and Home, touch chapter navigation and phase stepping, high-contrast toggle, reduced transitions, WebGL context loss, forced no-WebGL text path and horizontal overflow checks. See limitations below. |
| P08 | Measured | Results above. The 30/60 FPS targets remain unverified on representative GPU hardware. |
| P09, A07 | Not applicable | Optional constant-rate experiment omitted. Optional sound omitted. |
| M10 independent review, M12, P10, A09 | Untested | Specialist review, participant learning and misconceptions require external evaluation. The automated four-answer self-check verifies UI behavior only. |

### Interaction and accessibility detail

The nine Node tests passed. [Browser checks](tests/browser.mjs) visited the six chapters, used a mixture of pointer input and keyboard activation of focused controls, switched among components, data and overview, checked both the winding button and 3D crown, and verified the stop, wind, restart, quiz and reset sequence. A synthetic `WEBGL_lose_context` event produced a diagram with an explanation. A separate page with WebGL disabled continued to advance through phases and displayed all five steps. The two axe scans, on the desktop opening view and no-WebGL microscope, found zero violations in the configured WCAG 2.0/2.1 A and AA rules. Screen reader sessions, a full unassisted Tab-order audit, native fullscreen on every platform, recovery on physical graphics hardware and WCAG conformance have not been established.

The responsive sweep included widths 320, 390, 680, 768, 1,024, 1,280 and 1,672 CSS pixels. The narrow chapter strip scrolls horizontally within its own bounds. The reading panel moves under the stage. Smaller desktop heights may require scrolling inside the panel. Mobile hardware, other browser engines, DPR above 1 and long-duration memory stability were not benchmarked. Browser verification and the timing run reported no unexpected page or console errors. The deliberately blocked graphics path can produce the renderer’s expected initialization diagnostic.

### Protected behavior and visual trade-offs

One release model owns the rates, pallet parity, reserve and all downstream angles. The camera and selected layers are independent. The two input routes for winding share one operation. The plate, spring and dial are generated from code, and picking operates on the same geometry seen in the scene. The 3D view and the fallback share labels, controls and model state. The explanatory contacts are separated, small recoil and impact dynamics are omitted, and reflected light is generated from an original studio map. The strap and case favor the dial-facing view. At extreme angles cut edges, stylized supports and compressed axial spacing can be visible. Contact and clearance testing is limited to the synthetic pairs and the inspected views. These compromises are described in [EVIDENCE_REPORT.md](EVIDENCE_REPORT.md).

## Visual record

| Capture | View |
| --- | --- |
| [01](evidence/01-opening.png) | Running complete watch, shortly after initialization |
| [02](evidence/02-movement.png) | Explanatory cutaway with bridges |
| [03](evidence/03-winding.png) | Barrel, winding path, spring and click |
| [04](evidence/04-transmission.png) | Going train, direction and period labels |
| [05 entry](evidence/05-entry.png) · [05 exit](evidence/05-exit.png) · [05 impulse](evidence/05-impulse.png) | Alternating unlocks and one stepped impulse |
| [06](evidence/06-complete.png) | Running reassembled watch after winding and restart |
| [07](evidence/07-mobile.png) | Narrow opening view with touch controls |

## Recommended checks before wider release

1. Repeat measurements on a named desktop GPU and phone, including orbiting, zooming and the bridge view. Profile small metal details and overdraw before reducing the model’s visual quality.
2. Ask a qualified watchmaker to examine the component topology, phase wording and both pallet illustrations. Keep the schematic labels unless measured part geometry and contact data become available.
3. Conduct keyboard-only and assistive-technology sessions and ask representative learners to explain storage, regulation, transmission and display without prompts. Record specific misconceptions before revising the lesson.
