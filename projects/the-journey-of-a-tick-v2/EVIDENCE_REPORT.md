# Evidence report

The Journey of a Tick, version 1.0.0, 12 December 2026.

This is an educational reconstruction based on ETA 6497-1. It is a working prototype, **not approved for factual release**. Two things stand in the way: no watchmaker has reviewed it, and it has not been tried with learners.

Short names used below: **EP** is the Evidence Pack, **MC** the Model Contract, and **Spec** the Prototype Specification. These three planning documents are not in this repository.

## 1. Where the facts come from

No source was opened during this build. Facts were taken from EP and MC, which record what was read on 12 December 2026. The status below is theirs, not a fresh check.

| ID | Source | Status recorded in EP / MC | Used for |
|---|---|---|---|
| S01 | [ETA technical communication CT 6497-1 FDE 482160 13](https://portal.eta.ch/fr/technicaldocuments/index/pdf/id/1631/), 15 April 2025 | Retrieved and inspected | Specifications, part names and position numbers |
| S02 | [ETA 6497-1 product listing](https://portal.eta.ch/fr/mecaline/6497-1-6497-1-3.html) | Retrieved, undated | Supports S01; same manufacturer |
| S03 | [Fondation Haute Horlogerie](https://www.hautehorlogerie.org/en/watches-and-culture/library/how-does-a-mechanical-watch-work) | Retrieved | How watches work in general |
| S04 | [Horopedia, Swiss lever escapement](https://horopedia.org/distribution-mechanism-swiss-lever-escapement/) | Text retrieved | Order of the steps in a beat |
| E03 | [Independent web reconstruction](https://how-a-mechanical-watch-works.balian.dev/) | Retrieved; not verified against ETA | Tooth counts only, as model values. No shapes, text or layout were copied |
| S05, S06, S07 | Wear paper, Horology Student, 2007 ETA copy | Partial or for comparison | Not used in the app |

## 2. Claims in the app

The final text was grouped into 24 entries.

- **15 of 15** factual entries trace to a claim that EP marks as supported, at the scope stated there.
- **9 of 9** model entries are labelled as model, illustrative or original in the app.
- **0 of 15** factual entries were checked again against the source itself in this build.

EP's own register has 13 claims: **10 of 13** supported at their stated scope, and 3 not checked (C10, C11, C13). None of those three is presented as fact in the app.

The 24 entries count groups, not sentences. The grouping and the check were done by the implementer, not an independent reviewer.

### Factual

| # | Claim | Basis |
|---|---|---|
| 1 | Hand-wound, with small seconds | EP C01; S01 p. 1, S02 |
| 2 | 36.6 mm across, 4.5 mm high, 17 jewels | EP C01; S01 p. 1 |
| 3 | 2.5 Hz, 18,000 beats an hour | EP C02; S01 p. 1 |
| 4 | Lift angle 44° typical, shown as not being the balance's swing | EP C02; S01 p. 1 |
| 5 | Reserve 46 h minimum, 52 h typical | EP C03; S01 p. 1, S02 |
| 6 | Winding turns the arbor and stores energy; the click holds it; the drum drives the train | EP C04, §4; S03, S01 |
| 7 | Meshing gears turn opposite ways, and teeth set the ratio | EP C05; S03 |
| 8 | The escapement locks and releases in turn; the balance sets the timing | EP C06; S03, S04 |
| 9 | Order: unlock, impulse, drop, opposite lock, free swing. Unlocking takes energy from the balance, impulse returns it | EP C07; S04 |
| 10 | Five beats a second, 0.2 s each | EP C08, T01; derived |
| 11 | Hands turn in 60 s, 1 h and 12 h | EP C09, T02; derived |
| 12 | Seconds hand on the fourth wheel; minute and hour hands through the cannon pinion, minute wheel and hour wheel | EP §4 |
| 13 | Part names and ETA position numbers | EP §4; S01 p. 3 |
| 14 | A constant rate error adds up evenly over time | EP C12, T03; derived |
| 15 | Hiding the bridges is only an explanatory view | EP §4 |

### Model values and illustration

| # | What | Value | Where it is labelled |
|---|---|---|---|
| 16 | Train tooth counts, and the turning times that follow for barrel, third and escape wheels | 80; 80/10; 75/10; 80/10; 15/8; motion works 12:36 and 10:40 | Chapter 4, Components, Data, Evidence |
| 17 | Escape wheel step | 12° on both sides | Components, Evidence |
| 18 | Phase lengths | 4, 8, 3, 3 and 82% of a beat | Chapter 5, Evidence |
| 19 | Reserve counter, winding step, five-release preset, restart | 936,000 at most; 10% a gesture | Chapter 3, Evidence |
| 20 | Steady balance and its drawn swing | ±104° | Chapter 5, Components, Evidence |
| 21 | Shaft positions, tooth shapes, pallet and fork shapes | Calculated so the parts fit together | Chapters 2, 4 and 5, Evidence |
| 22 | Winding wheel tooth counts | 60, 36, 14 | Components, as illustrative; the counts are not stated |
| 23 | Coils of both springs | Qualitative | Chapter 3, Components |
| 24 | Case, dial, hands, strap, finishes and colours | Original design | Chapters 2 and 6, Components |

### Where sources disagree

- **Lift angle.** E03 gives about 50°, ETA (S01) gives 44°. The app uses 44°, following MC §2.
- **Beat rate.** S06 shows an example at 21,600 beats an hour. That is a different variant, so it is not used. The app uses ETA's 18,000.
- **Tooth counts.** No traceable ETA table was found. The E03 counts agree with the required hand speeds, which does not prove that they are ETA's.

### Left out or not claimed

- Real ETA tooth counts, pitch and shaft positions (EP C10): not verified.
- Torque, balance amplitude and forces at the pallets (EP C11): not verified, nothing shown.
- Real impulse angles and contact shapes (EP C13): not verified.
- The small recoil during unlocking: left out, as MC §5 allows.
- Setting the hands, automatic winding and ETA 6497-2: not included.
- No claim of ETA approval, of real-world accuracy, or that people learn from this.

## 3. Derivations

- **Beats.** 18,000 ÷ 3,600 = 5 a second. One beat lasts 0.2 s, a full swing 0.4 s.
- **Hands, per release.** 360° ÷ (60 × 5) = 1.2°. 360° ÷ (3,600 × 5) = 0.02°. 360° ÷ (43,200 × 5) = 1/600°.
- **Escape wheel.** With 15 teeth and half a tooth space per beat: 360° ÷ 30 = 12°. One turn takes 30 beats, or 6 s.
- **Train, from the escape wheel back.** Fourth −(−12°) × 8/80 = +1.2°. Third −1.2° × 10/75 = −0.16°. Centre +0.16° × 10/80 = +0.02°. Barrel −0.02° × 10/80 = −0.0025°. Plus is clockwise seen from the dial. The barrel therefore turns once in 8 h.
- **Reserve.** 52 × 18,000 = 936,000 releases. The watch starts at half, 468,000.
- **Rate error.** 100 ÷ 1,000,000 × 86,400 s = 8.64 s a day.

## 4. Checks against the acceptance lists

"Pass" means an automated check passed on the final version. These are the implementer's own checks. Unit tests are in `tests/unit/`, browser checks in `tests/browser/run.mjs`, results in [browser-tests.json](docs/evidence/browser-tests.json).

### Model Contract

| ID | Status | Notes |
|---|---|---|
| M01 | Pass | Two releases in 0.4 s on alternating pallets |
| M02 | Pass | 300 releases in 60 s, 18,000 in an hour, with the right hand angles |
| M03 | Pass | Every mesh during a release; wheels as drawn within 0.001° |
| M04 | Pass | Phase order on both sides, one count per beat |
| M05 | Pass | Same result at 30, 60 and 120 frames a second and in uneven steps; 0.25× checked against real time |
| M06 | Pass | Pause, views and reset |
| M07 | Pass | Exactly five releases, then stop; winding and restart |
| M08 | Pass | Hold and pause are distinct |
| M09 | Pass, self-checked | Scope labels checked in every chapter; section 2 above |
| M10 | **Partly** | No overlap found between running gears, or between teeth, pallets, fork and roller. Review by a qualified person: **untested** |
| M11 | Pass, automated only | Keyboard route, text, reduced motion, sound off by default |
| M12 | **Untested** | Needs learners |

### Prototype Specification

| ID | Status | Notes |
|---|---|---|
| P01 | Pass | First frame |
| P02 | Pass | Chapters in any order leave the mechanism unchanged |
| P03 | Pass, self-checked | Same shaft positions in every view. Every label ends on the part it names in all 12 labelled views, also while the parts move. Seen from the back, a balance spoke can pass in front for a moment |
| P04 | Pass | Both pallets, stepping, counter, pause and hold |
| P05 | Pass, automated only | Keyboard and emulated touch. No real touch device |
| P06 | Pass | Eleven window sizes from 320 × 568 up, reduced motion, no WebGL, lost graphics, failed load. Hidden tab was simulated in the automated check. Separately, a page left in a hidden browser pane stood still at 10:08:00 and then ran on without catching up |
| P07 | Pass, self-checked | Evidence drawer and licences |
| P08 | Pass | One computer, see [BENCHMARK.md](BENCHMARK.md). Lower resolution on slow frames was checked with frames slowed on purpose |
| P09 | Pass | +8.64 s, 0 and −8.64 s a day |
| P10 | **Untested** | Needs learners |

### Evidence Pack

| ID | Status | Notes |
|---|---|---|
| A01, A02, A05, A06, A07 | Pass | Covered by the tests above |
| A03 | Pass for the model's tooth counts | The exact ETA gearing stays blocked by gap G01 |
| A04 | Pass as a schematic | Faithful contact stays blocked by gap G02 |
| A08 | **Partly** | Automated checks pass. No screen reader or agreed device was used |
| A09 | **Untested** | No horology reviewer, no learners |

Screenshots were also looked at by the implementer during the build. That led to fixes in label placement, lighting, phone layout and the diagrams. A late look at a short window showed the opening question running under its button, which the checks had missed. It was fixed, and the checks now cover it.

A second pass on textures and lighting followed feedback from two people who compared this app with another version. It did not change the mechanism, tooth counts, timing or text. Four faults came up and were fixed, and the browser checks now cover them:

- About twenty labels, over all views, ended on a neighbouring part or in a gap, for example "Balance wheel" on the balance bridge. In a few views a hidden part's label was replaced by one for a part that can be seen.
- Labels of the hands stayed behind when the hands moved.
- The four lugs were built inside out, so their inner walls showed.
- Zooming in on the opening view put its text on top of the dial, with no button to return.

The layers also stand further apart in the separated views, so that parts between them can be seen.

## 5. Release gates

Reviewer for every row: Claude, the implementer, so none of this is independent. Version 1.0.0, 12 December 2026.

| Gate | Status | Expected | Actual and reason | Evidence | Still open |
|---|---|---|---|---|---|
| FR01 Core claims | **Pass, at the reduced scope** | Every factual claim is supported; unverified geometry is not presented as fact | 15 of 15 factual entries trace to EP | Section 2 | Sources not read again. Exact geometry excluded (G01, G02) |
| FR02 Data, rights, origin | **Pass, self-checked** | Values have an origin; assets are original or licensed | Every model value is listed; section 6 covers assets | Sections 2, 3 and 6; `public/licenses/` | No legal review |
| FR03 Picture matches model | **Pass for the model** | What is drawn agrees with the one state | Drawn angles within 0.001°; contact marker on the correct pallet | Checks M03, M10, P03 | Not a match to a real ETA movement |
| FR04 Function | **Pass** | Required functions work | 52 of 52 unit tests and 50 of 50 browser checks | `tests/`, browser-tests.json | One browser, one computer |
| FR05 Accessibility | **Untested** | Usable with assistive technology | Automated keyboard, naming, contrast, motion and fallback checks pass, which is not enough to pass the gate | Checks M11, P05, P06 | Screen readers, real touch devices, people with disabilities |
| FR06 Expert review and remaining risk | **Untested** | A qualified watchmaker reviews it | Nobody has been assigned | None | Blocks factual release |

## 6. Assets

| Asset | Origin | Licence |
|---|---|---|
| Watch, movement, case, dial, strap | Calculated in `src/geometry/` and `src/scene/` | Original |
| Metal, leather and dial finishes, wooden table, lighting, backdrop | Generated in code (src/scene/surfaces.ts, studio.ts, materials.ts) | Original |
| Diagrams, icons, favicon | Drawn in code | Original |
| Ticking sound | Synthesised in the browser | Original |
| Text | Written for this project; chapter 5 uses wording close to the Spec's suggested copy | Original |
| Source Serif 4, Mulish | npm packages from Fontsource, 5.3.2 and 5.3.1 | SIL Open Font License 1.1 |
| Three.js 0.187.0 | npm | MIT |

No photographs, CAD files, recordings or images from other sources are in the build. A reference picture guided the look and is not shipped or included here. Where it conflicted with the mechanism, the mechanism won.

## 7. Known limits and risks

- **It looks more exact than it is.** Fine finishes can suggest a true replica. The scope note is always on screen to counter this, but whether people notice it is untested.
- **Equal 12° steps and tidy contact shapes** are simplifications. Real entry and exit pallets differ.
- **The balance is prescribed.** The model shows the order of cause and effect and does not prove that the movement would keep itself going.
- **Phase lengths** were chosen for readability. Someone could take them for measurements, so the labels say they are not.
- **Very small pictures** leave out the linked view and some labels. The Components tab still lists every part.
- **Frame rate** has little room to spare on the tested graphics chip in the movement view (chapter 2). The other views have more.

## 8. Before a factual release

1. A qualified watchmaker checks topology, directions, both pallet sequences and the labels.
2. A small group of learners explains storage, release, regulation and display in their own words.
3. Screen reader and real-device checks.
4. If an exact replica is ever wanted, measure a real movement first (G01, G02).
