# Evidence and scope report

**The Journey of a Tick · Prototype 1.0.0 · 12 December 2026**

This implementation illustrates the functional architecture of a hand-wound ETA 6497-1 at its nominal beat rate. Its shafts, gears, spring shapes, case, dial, escapement clearances and contact sequence are original educational representations. It has no ETA endorsement. It should not be used to predict a specimen’s performance, machine parts, set tolerances or guide a repair.

## Inputs and access

The supplied Implementation Prompt v1.0, visual reference and three Markdown documents were read for this build. The image guided the layout, material palette and hierarchy. No reference pixels are embedded. The supplied documents retain their respective roles.

| Identifier | Input revision | Sections used |
| --- | --- | --- |
| EP | Mechanical Movement Research & Evidence Pack v0.1, 2026-12-12 | §§2–6, 8–9, sources S01–S07, C01–C13, T01–T03, A01–A09, G01–G05 |
| MC | Mechanical Model Contract v0.1, 2026-12-12 | §§2–8, evidence delta E01–E05, synthetic schedule, events and M01–M12 |
| IP | Integrated Prototype Specification v0.1, 2026-12-12 | §§2–8, chapters V01–V06 and P01–P10 |

**Access status.** The following is the source history reported by EP and MC. I used their supplied findings. I did not independently retrieve the linked publications, inspect a watch or re-establish source currency during implementation. Links are locators for later review. No source illustration was imported.

| Locator | Reported access and use |
| --- | --- |
| [S01 · ETA CT 6497-1 FDE 482160 13](https://portal.eta.ch/fr/technicaldocuments/index/pdf/id/1631/), 15 April 2025 | EP reports a multilingual PDF via the French endpoint, with p. 1 specifications, p. 3 inventory, pp. 12–13, 15–16, 18, 20 and 22–23 assembly references. It reports that the English URL failed. Design basis for C01–C04. |
| [S02 · ETA 6497-1 product listing](https://portal.eta.ch/fr/mecaline/6497-1-6497-1-3.html), undated, description | EP reports retrieval. Corroboration within the same manufacturer family. |
| [S03 · Fondation Haute Horlogerie](https://www.hautehorlogerie.org/en/watches-and-culture/library/how-does-a-mechanical-watch-work), storage, transmission, distribution, regulation and display | EP reports retrieval. General operating principles only. |
| [S04 / E02 · Horopedia](https://horopedia.org/distribution-mechanism-swiss-lever-escapement/), §§6–7 | Reported text retrieval on 12 December 2026. Used for the sequence and reciprocal role of balance and escapement. No measured phase times or validation of embedded animations. |
| [S05 · Rolland, Saulot & Berthier, Wear 376–377](https://doi.org/10.1016/j.wear.2016.12.032), 2017, pp. 1418–1428 | EP reports partial access to abstract and excerpts. No calibration taken. |
| [S06 · Horology Student](https://horology-student.org/movements/modern-eta-and-clones/unitas-eta-6497-6498/), gear-train example | EP reports retrieval. The 21,600-beat example was excluded. |
| [S07 · Legacy ETA document](https://atelierhorlogerie.com/wp-content/uploads/2013/04/eta6497.pdf), 23 May 2007, p. 6 | EP reports visual inspection through a third-party copy. Legacy numbers omitted. |
| [MC E03 · Independent reconstruction](https://how-a-mechanical-watch-works.balian.dev/), chapters 02, 03, 05 and About | MC reports retrieval and identifies the origin of its synthetic schedule. No manufacturer count table. No geometry, drawings or code reused. The conflicting approximate 50° figure is excluded. |
| MC E04 · Watch Movement Museum, ETA 6497 example | MC reports a search result and failed direct access. Excluded from evidence. |

## Material claim register

The denominator is **12 material claim families used by the experience**, grouped by the same supporting evidence and verification method. **12/12 are traced to supplied evidence, direct arithmetic or explicitly synthetic inputs.** Of those families, eight describe reported principles or direct nominal derivations, and four describe model choices. Independent primary-source rechecks during this build total zero. Coverage is a traceability measure. The original EP register has its own 10/13 supported count. C10, C11 and C13 remain unverified for actual hardware. The experience excludes exact versions of those claims. C12 and T03 are optional and unused.

| ID | Material claim and classification | Source | Representation and check |
| --- | --- | --- | --- |
| 1 | Hand-wound, small seconds, 36.60 mm diameter, 4.50 mm height, 17 jewels. Reported movement specifications. | EP C01, S01 pp. 1, 3 and S02 | Evidence, complete watch, [opening](evidence/01-opening.png). Nominal values compared to EP. Visible ruby accents do not assert a counted inventory. |
| 2 | Nominal 2.5 Hz and 18,000 beats/h. Reported. | C02, S01 p. 1 | Data and Evidence, M01–M02. Typical lift angle of 44° is omitted from the UI and is never used as balance amplitude. |
| 3 | Minimum reserve 46 h, typical 52 h. Reported. | C03, S01 p. 1, S02 | Data panel and documentation comparison, M09. |
| 4 | Crown and stem wind the arbor through the winding train. The click retains the ratchet. The mainspring turns the barrel drum. General mechanism. | C04, S01 pp. 3, 12–16, S03 and MC §3 | Chapter 03, glossary, [winding](evidence/03-winding.png), M07, A06. |
| 5 | Meshing external gears reverse direction. Wheel and pinion on one shaft rotate together. General mechanism. | C05, S03, T02 | Chapter 04, component details, [train](evidence/04-transmission.png), M03, M10. |
| 6 | The balance and hairspring govern release timing. A roller jewel unlocks the fork, an impulse sustains the swing, drop and opposite locking follow. General mechanism. | C06–C07, S03, S04 §6 | Chapter 05, inset, prediction, [entry](evidence/05-entry.png), [exit](evidence/05-exit.png), [impulse](evidence/05-impulse.png), M01, M04. |
| 7 | 5 beats/s, 0.2 s per beat and 0.4 s per full oscillation. Derived nominal values. | C08, T01 | Common clock, phase stepping and counter, M01, M04, M05. |
| 8 | Fourth shaft displays seconds, cannon carries minutes, coaxial hour wheel carries hours. Mean periods are 60, 3,600 and 43,200 seconds. Functional topology and derived display requirement. | C01, C09, T02, S01 p. 3, S03, MC §3 | Chapters 01 and 06, components, [reassembled watch](evidence/06-complete.png), M02. |
| 9 | Synthetic wheel and pinion counts, axes, handedness and signed advances. | MC §4, G01 | [Layout](src/layout.js), [core](src/movement.js), [sampled clearance](tests/layout.test.js), M03 and M10. |
| 10 | Five illustrative phases, equal half-pitch steps, prescribed oscillation and omitted recoil. | MC §5, G02 | Hero view and roller diagram, [escapement](src/escapement.js), M01 and M04. |
| 11 | Synthetic winding increment, energy budget, safe holds, depletion preset and restart. | MC §6, G04 | Reserve display and controls, [core tests](tests/mechanics.test.js), M06–M08. |
| 12 | Reconstructed exterior, schematic supports and training cutaways. | IP §§3–4, MC R01–R06, EP §§4 and 7 | Original geometry and labels, [overview](evidence/02-movement.png), P01–P04. No specimen material claims. |

The parts list follows EP’s references to S01 p. 3. The plate is position 1, the two winding pinions and stem 3–5, the minute wheel 10, the escape through centre wheels 12–15, the train bridge 16, barrel and bridge 17–18, crown wheel through ratchet 20–23, cannon 24, fork 25, pallet support 26, balance and support 27–28, and hour wheel 29. Scene IDs describe roles and group some supports. They are separate from the manufacturer’s position identifiers.

## Arithmetic and model choices

The core counts integral microseconds and carries fractional wall-time conversion forward. Initialization is already banked at normalized phase 0.18. Relative n and q start at zero. Positive rotation is clockwise from the dial. A separate interval index preserves the release side through banking. A batch counts every commit in the interval open at the old tick and closed at the new tick, splitting at an intervention or terminal bank.

- 18,000 ÷ 3,600 gives 5 releases per second. Two beats give one full oscillation. One minute contains 300 releases, one hour 18,000 and a nominal day 432,000.
- The synthetic going train uses barrel 80, centre 80/10, third 75/10, fourth 80/10 and escape 15/8. Each external mesh multiplies signed displacement by the negative driving count divided by the driven count. Revolution rates in that order are −0.125, +1, −8, +60 and −600 per hour. One equivalent release gives −0.0025°, +0.02°, −0.16°, +1.2° and −12°. The two-step escape advance is one model tooth.
- The display reduction is (−12/36) × (−10/40) = 1/12. Initial hand offsets are 0°, 48° and 304° for seconds, minutes and hours. Per release they add 1.2°, 0.02° and 1/600°. The indicated seconds offset is q/5. Free swing adds model time while the hands remain held.
- Unlock starts at 0.00, impulse at 0.04, drop at 0.12, opposite lock at 0.15 and free swing at 0.18. Advance reaches 0, 0.8 and 1 at 0.04, 0.12 and 0.15. Only the last commits a release. An imposed continuous sinusoid drives the illustrated balance. The fork and roller are shown in separate planes with a linked simplified diagram. Clearances, banking travel and contact faces are illustrative.
- The budget is 52 × 18,000 = 936,000 releases, initially 468,000. A wind adds at most 93,600. Crown angle, ratchet gearing, spring curvature and a brief winding transition are presentation choices. A near-empty preset at a safe lock leaves five releases. A depleted mechanism stops at the terminal bank and requires winding and explicit restart. These controls make no claim about joules, crown turns, measured torque or actual restarting.
- Model tests verify analytical displacements, both alternating directions, frame independence, exact inspection order and reserve interventions. The flank sweep samples reconstructed external pairs. It cannot certify tolerances, simultaneous contacts, full assembly clearance or an actual Swiss lever profile.

## Rights and reuse

The meshes, procedural light field, workbench, dial, leather, tiny mechanism diagrams and educational text were authored for this experience. No external photos, source documents, CAD, audio, diagrams or dashboard image are distributed. Screenshots are captures of this implementation. Local licensed dependencies are Three.js (MIT), Lucide (ISC with Feather-derived MIT terms), Libre Baskerville, Baskervville and DM Sans (SIL Open Font License 1.1). See the pinned [lockfile](package-lock.json) and [complete notices](public/THIRD_PARTY_NOTICES.txt). Build and test packages are development dependencies. The generated HTML contains the runtime notices.

## Factual release gates

All rows refer to prototype 1.0.0 on 2026-12-12. The reviewer for engineering and document comparisons is Codex, the implementer. No independent specialist or representative learner took part. A prototype pass applies only within the stated check.

| Gate and applicability | Expected | Actual result and locator | Reviewer and residual issue |
| --- | --- | --- | --- |
| FR01 · Claim support, all displayed facts | Trace every material family and exclude unsupported precision | **Pass, supplied-evidence scope.** Register above covers 12/12. C10/C11/C13 omitted as hardware facts. | Implementer. No independent re-read of external publications. |
| FR02 · Data and model integrity, numerical behavior and rights | Match MC, preserve lineage and supply licenses | **Pass, prototype.** M01–M08 and sampled pairs pass. See tests and notices above. | Implementer. Nominal timings are imposed. |
| FR03 · Representation integrity, both pallets and schematic layers | Confirm visual agreement and obtain a qualified check of the contacts and labels | **Untested for release.** Visual inspection and numerical geometry checks completed at schematic scope. See P03–P04 in [benchmark](BENCHMARK.md). | Watchmaker review outstanding. Exact gaps G01 and G02 remain open. |
| FR04 · Essential functionality, six chapters and controls | Traverse chapters, preserve state and verify interventions | **Pass, tested environment.** [Browser suite](tests/browser.mjs), P01–P06. | Implementer. Software rendering limits smoothness. |
| FR05 · Accessibility, equivalent non-audio and non-3D paths | Exercise keyboard, touch emulation, contrast options, reduced motion and fallback | **Pass, engineering checks only.** M11, P05–P06, [narrow view](evidence/07-mobile.png). | Implementer. Assistive-technology and real-device evaluation remain open. |
| FR06 · Currency and domain safety, educational factual release | Obtain current-source and qualified horological review | **Untested.** Only the supplied evidence snapshot has been compared. | Independent reviewer unassigned. Recheck the primary document and schematic sequence before release. |

**Factual release remains open.** M12, P10 and the learner portion of A09 require representative learners to explain storage, controlled release, the oscillator and the display in their own words. A scripted correct quiz run checks the interface only. No comprehension result or certification is claimed.
