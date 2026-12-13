import { CHAPTERS, PHASE_TEXT, TRAIN_STEPS } from '../content/chapters';
import { COMPONENT, REGIONS, type ComponentId } from '../content/components';
import type { Speed } from '../core/constants';
import { formatClock } from '../core/kinematics';
import { Mechanism, type Snapshot } from '../core/mechanism';
import type { ChapterId, ScenePreset } from '../scene/presets';
import type { Stage } from '../scene/stage';
import { buildDialogs, type DialogId } from '../ui/dialogs';
import { diagramFor, planDiagram, type LiveDiagram } from '../ui/diagrams';
import { h, icon, setAttr, setText, toggleAttr } from '../ui/dom';
import { phaseView, reserveText, statusText } from '../ui/format';
import { overviewFor, phaseStrip, type View } from '../ui/overview';
import { causeText, Compass, Overlay, type Box, type Reserved } from '../ui/overlay';
import { componentsView, dataView } from '../ui/panels';
import { rateExperiment } from '../ui/rate';
import { buildShell, layersContent, type Shell } from '../ui/shell';
import { TickSound } from '../ui/sound';
import { basePreset, canSeparate, effectivePreset, initialPresentation, LAYER_GROUPS, loadPrefs, savePrefs, type LayerGroupId, type Prefs, type Presentation, type Region, type Tab } from './state';

export type CameraMove = 'left' | 'right' | 'up' | 'down' | 'in' | 'out' | 'reset';

export interface Actions {
  chapter(c: ChapterId): void;
  chapterBy(d: -1 | 1): void;
  heroAction(): void;
  toggleSeparated(): void;
  seeThrough(): void;
  region(r: Region | null): void;
  select(id: ComponentId | null): void;
  trainStep(i: number | 'next'): void;
  predict(id: string): void;
  layer(id: LayerGroupId, visible: boolean): void;
  labels(on: boolean): void;
  tab(t: Tab): void;
  rateExperiment(): void;
  wind(): void;
  nearDepletion(): void;
  hold(): void;
  restart(): void;
  step(): void;
  speed(v: Speed): void;
  togglePlay(): void;
  camera(m: CameraMove): void;
  dialog(d: DialogId): void;
  fullscreen(): void;
  reset(): void;
}

/** Longest wall-clock interval one frame may add. Anything longer is a stall or a hidden tab, not time to catch up on. */
const MAX_FRAME = 0.25;
/** Pictures up to this height, in pixels, use the simplified arrangement in styles.css. */
const SHORT_SCENE = 270;
/** How long each phase takes to play when stepping, seconds. Presentation only. */
const STEP_SECONDS = { unlock: 0.4, impulse: 0.8, drop: 0.4, bank: 0.4, free: 1.4 } as const;

const hasWebGL = (): boolean => {
  try {
    return !!document.createElement('canvas').getContext('webgl2');
  } catch {
    return false;
  }
};

/**
 * Joins the canonical mechanism to its views. This is the only place that forwards
 * wall-clock time to the mechanism, and views only ever receive snapshots.
 */
export class App implements Actions {
  readonly mech = new Mechanism();
  readonly prefs: Prefs = loadPrefs();
  readonly webgl = hasWebGL();
  readonly ui: Shell;
  stage: Stage | null = null;
  p: Presentation = initialPresentation();
  ready = false;

  private readonly touched = new Set<keyof Prefs>();
  private readonly sound = new TickSound();
  private readonly overlay = new Overlay((id) => this.select(this.p.selected === id ? null : id));
  private readonly compass = new Compass();
  private readonly strip = phaseStrip();
  private readonly cause = h('p', { class: 'strip-cause', 'data-testid': 'cause' });
  private readonly dialogs: Record<DialogId, HTMLDialogElement>;
  private view: View | null = null;
  private viewKey = '';
  private diagram: LiveDiagram | null = null;
  private diagramKey = '';
  private failure: string | null = null;
  private last: number | null = null;
  private stepping: { rate: number } | null = null;
  private free: Box = { x: 0, y: 0, w: 1, h: 1 };
  private object: Box = { x: 0, y: 0, w: 1, h: 1 };
  private reserved: Reserved = { title: { right: 0, bottom: 0 }, corner: { left: Infinity, bottom: 0 }, right: Infinity, height: 0 };
  /** Right edge and height range of the opening text, in scene pixels. */
  private heroEdge = 0;
  private displaced = false;
  private travelling = false;
  private slowFrames = 0;
  private drewLast = false;
  private noticeTimer = 0;
  private relayout = true;

  constructor(host: HTMLElement) {
    this.ui = buildShell(this);
    this.dialogs = buildDialogs({ prefs: this.prefs, webgl: this.webgl, set: (k, v) => this.setPref(k, v) });
    this.ui.root.append(...Object.values(this.dialogs));
    this.ui.canvasHost.append(this.overlay.svg, this.overlay.labels);
    this.ui.corner.append(this.compass.el, this.ui.back);
    this.ui.dock.append(this.cause, this.strip.el);
    host.replaceChildren(this.ui.root);
    if (!document.fullscreenEnabled) this.ui.full.hidden = true;

    this.mech.on((e) => {
      if (e.type === 'release') this.sound.release(e.pallet);
      if (e.type === 'depleted') this.announce('The spring has run down. The train is locked and the hands have stopped.');
      if (e.type === 'stopped') this.announce('The balance is held. The train is locked.');
      if (e.type === 'near-depletion-applied') this.announce('Five releases left.');
    });

    this.bindPointer();
    this.bindKeys();
    new ResizeObserver(() => (this.relayout = true)).observe(this.ui.scene);
    document.addEventListener('visibilitychange', () => (this.last = null));
    document.addEventListener('fullscreenchange', () => setText(this.ui.full.querySelector('.btn-label')!, document.fullscreenElement ? 'Exit Full Screen' : 'Full Screen'));
    // Browsers only allow audio after a gesture, so a remembered choice waits for one.
    addEventListener('pointerdown', () => this.prefs.sound && this.sound.setEnabled(true), { once: true });

    this.refresh();
  }

  // ---- start and recovery -------------------------------------------------------

  async start(): Promise<void> {
    if (this.webgl && !this.prefs.diagram) await this.bootStage();
    else {
      if (!this.webgl) this.notify('3D graphics are not available here, so the watch is shown as live diagrams. Everything else works the same.', 12);
      this.refresh();
    }
    this.ui.loading.hidden = true;
    this.ready = true;
    requestAnimationFrame(this.loop);
  }

  private async bootStage(): Promise<void> {
    this.failure = null;
    this.ui.loading.hidden = false;
    try {
      // Let the loading state paint before the scene is built.
      await new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0)));
      const fonts = Promise.all(['640 40px "Source Serif 4 Variable"', '620 40px "Source Serif 4 Variable"', '600 16px "Mulish Variable"'].map((f) => document.fonts.load(f, '0123')));
      await Promise.race([fonts.catch(() => null), new Promise((r) => setTimeout(r, 2500))]);
      const { Stage } = await import('../scene/stage');
      const canvas = h('canvas', { class: 'canvas', role: 'img', 'aria-label': 'Three-dimensional model of the watch' });
      const stage = new Stage(canvas, effectivePreset(this.p), this.mech.snapshot());
      canvas.addEventListener('webglcontextlost', (e) => {
        e.preventDefault();
        if (this.stage === stage) this.loseStage('The 3D view stopped responding. Diagrams are shown instead, and the watch is still running.');
      });
      this.ui.canvasHost.querySelector('canvas')?.remove();
      this.ui.canvasHost.prepend(canvas);
      this.stage = stage;
      stage.reducedMotion = this.prefs.reducedMotion;
      stage.setQuality(this.prefs.quality);
      this.refresh();
      this.layout(true);
      await stage.warmUp();
      stage.applyPreset(effectivePreset(this.p), true);
      stage.frame(this.mech.snapshot(), 0);
    } catch (err) {
      console.error(err);
      this.loseStage('The 3D view could not be loaded. Diagrams are shown instead.');
    }
    this.ui.loading.hidden = true;
    this.last = null;
  }

  private loseStage(message: string): void {
    this.failure = message;
    const s = this.stage;
    this.stage = null;
    try {
      s?.dispose();
    } catch {
      // The context is already gone.
    }
    this.ui.canvasHost.querySelector('canvas')?.remove();
    this.notify(message, 0, { label: 'Try 3D again', run: () => void this.bootStage() });
    this.refresh();
  }

  get usingDiagram(): boolean {
    return this.prefs.diagram || !this.webgl || !this.stage || this.failure !== null;
  }

  // ---- time ----------------------------------------------------------------------

  private loop = (now: number): void => {
    requestAnimationFrame(this.loop);
    const dt = this.last === null ? 0 : Math.min((now - this.last) / 1000, MAX_FRAME);
    this.last = now;
    this.tick(dt);
  };

  private tick(dt: number): void {
    if (this.stepping) {
      if (this.mech.inspectTowardsBoundary(dt * this.stepping.rate)) this.finishStep();
    } else this.mech.tickWall(dt);
    const s = this.mech.snapshot();
    this.sync(s);
    if (this.relayout) this.layout();
    if (this.usingDiagram) this.diagram?.update(s, this.p.selected);
    else this.draw(s, dt);
  }

  private draw(s: Snapshot, dt: number): void {
    const stage = this.stage!;
    const drew = stage.frame(s, dt);
    const travelling = stage.travelling;
    if (travelling !== this.travelling) {
      this.travelling = travelling;
      this.overlay.setTravelling(travelling);
    }
    const hero = this.p.chapter === 1 && !this.p.separated;
    const displaced = stage.director.isDisplaced;
    if (displaced !== this.displaced || this.ui.back.hidden === displaced) {
      this.displaced = displaced;
      this.ui.back.hidden = !displaced;
      this.ui.corner.hidden = hero && !displaced;
      toggleAttr(this.ui.root, 'data-displaced', displaced);
      this.reserve();
    }
    if (drew) {
      this.object = stage.objectBox();
      this.overlay.place(stage, this.free, this.object, this.reserved);
      if (!hero || displaced) this.compass.update(stage);
      // The opening text steps aside once the watch reaches it, and returns with the view.
      toggleAttr(this.ui.root, 'data-covered', hero && displaced && stage.leftEdge() < this.heroEdge + 12);
    }
    if (this.p.chapter === 5) this.overlay.escapement(stage, s);
    this.watchFrameRate(drew, dt, stage);
  }

  /** If drawing cannot keep up, lower the resolution. Timing, labels and geometry stay as they are. */
  private watchFrameRate(drew: boolean, dt: number, stage: Stage): void {
    if (drew && this.drewLast && !stage.continuous && dt < MAX_FRAME) {
      this.slowFrames = dt > 1 / 24 ? this.slowFrames + 1 : Math.max(0, this.slowFrames - 1);
      if (this.slowFrames > 36 && stage.degradeResolution()) this.slowFrames = 0;
    }
    this.drewLast = drew;
  }

  private finishStep(): void {
    this.stepping = null;
    const v = phaseView(this.mech.snapshot());
    const name = (id: string) => PHASE_TEXT.find((x) => x.id === id)!;
    this.announce(`${name(v.id).name} complete. ${name(v.id).text(v.pallet, v.other)} Next: ${name(v.next).name.toLowerCase()}.`);
  }

  // ---- views ---------------------------------------------------------------------

  /** Values that follow the mechanism. Runs every frame and only touches what changed. */
  private sync(s: Snapshot): void {
    const ui = this.ui;
    setText(ui.time, formatClock(s.indicatedSeconds));
    setText(ui.reserve, reserveText(s));
    ui.reserveFill.style.transform = `scaleX(${s.reserveRatio})`;
    setText(ui.status, statusText(s));
    toggleAttr(ui.status, 'data-alert', s.status !== 'running');
    const playing = s.transport === 'playing';
    if (ui.play.dataset.on !== String(playing)) {
      ui.play.dataset.on = String(playing);
      ui.play.replaceChildren(icon(playing ? 'pause' : 'play', 38));
      setAttr(ui.play, 'aria-label', playing ? 'Pause' : 'Play');
      setAttr(ui.play, 'title', playing ? 'Pause' : 'Play');
    }
    for (const b of ui.speeds) setAttr(b.el, 'aria-pressed', String(b.value === s.speed));
    this.view?.update(s, this.p);
    if (this.p.chapter === 5) {
      this.strip.update(s, this.p);
      const fast = s.transport === 'playing' && s.speed === 1 && s.status === 'running';
      setText(this.cause, s.status === 'stopped' ? 'Held: nothing unlocks the wheel' : s.status === 'depleted' ? 'Run down: no push left' : fast ? 'Full speed: five beats every second' : causeText(s));
    }
  }

  /** Rebuild what depends on presentation choices. Never reads or writes mechanical state. */
  private refresh(): void {
    this.p = { ...this.p, flat: this.usingDiagram };
    const { p, ui } = this;
    const chapter = CHAPTERS[p.chapter - 1]!;
    const root = ui.root;
    root.dataset.chapter = String(p.chapter);
    toggleAttr(root, 'data-separated', p.separated);
    toggleAttr(root, 'data-diagram', this.usingDiagram);
    toggleAttr(root, 'data-reduced', this.prefs.reducedMotion);
    ui.chapters.forEach((b, i) => {
      const on = i + 1 === p.chapter;
      if (on) setAttr(b, 'aria-current', 'step');
      else b.removeAttribute('aria-current');
    });
    toggleAttr(ui.prev, 'disabled', p.chapter === 1);
    toggleAttr(ui.next, 'disabled', p.chapter === 6);
    setText(ui.sceneNo, `${String(p.chapter).padStart(2, '0')}  ${chapter.title}`);
    setText(ui.sceneQ, p.chapter === 1 ? 'Every layer, still running' : p.chapter === 2 && p.region ? REGIONS[p.region].name : chapter.question);
    const preset = effectivePreset(p);
    const hero = p.chapter === 1 && !p.separated;
    setText(ui.local, hero ? '' : this.usingDiagram ? 'Diagrams are schematic and not to scale.' : preset.disclosure);
    ui.heroAction.hidden = p.chapter !== 1;
    setText(ui.heroAction.querySelector('.btn-label')!, p.separated ? 'Close the watch' : 'Reveal the movement');
    document.title = p.chapter === 1 ? 'The Journey of a Tick' : `${chapter.title} · The Journey of a Tick`;

    for (const t of ui.tabs) {
      const on = t.id === `tab-${p.tab}`;
      setAttr(t, 'aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
    }
    setAttr(ui.body, 'aria-labelledby', `tab-${p.tab}`);
    const key = p.tab === 'overview' ? `overview-${p.chapter}` : p.tab;
    if (key !== this.viewKey) {
      this.viewKey = key;
      this.view =
        p.tab === 'overview' ? overviewFor(p.chapter, this) : p.tab === 'components' ? componentsView(this, (id) => this.isVisible(id)) : dataView(this, rateExperiment());
      ui.body.replaceChildren(this.view.el);
      ui.body.scrollTop = 0;
    }

    const base = basePreset(p);
    const groups = LAYER_GROUPS.filter((g) => g.layers.some((l) => base.layers.includes(l))).map((g) => g.id);
    if (!ui.layersMenu.matches(':popover-open') || !ui.layersMenu.firstChild) this.fillLayers(groups);

    ui.diagramHost.hidden = !this.usingDiagram;
    ui.canvasHost.hidden = this.usingDiagram;
    ui.insetFrame.hidden = this.usingDiagram || !preset.inset;
    ui.corner.hidden = this.usingDiagram || (hero && !this.displaced);
    if (this.usingDiagram) {
      toggleAttr(root, 'data-displaced', false);
      toggleAttr(root, 'data-covered', false);
    }
    ui.dock.hidden = p.chapter !== 5;
    ui.layersBtn.hidden = ui.rotateBtn.hidden = this.usingDiagram;
    if (this.usingDiagram) this.refreshDiagram();
    else this.refreshStage(preset);
    this.sync(this.mech.snapshot());
    this.relayout = true;
  }

  private fillLayers(groups: LayerGroupId[]): void {
    this.ui.layersMenu.replaceChildren(...layersContent(this, { canSeparate: canSeparate(this.p.chapter), separated: this.p.separated, groups, hidden: this.p.hidden, labels: this.p.labels }));
  }

  private refreshDiagram(): void {
    const { chapter, separated, seeThrough, region } = this.p;
    const key = `${chapter}${separated}${seeThrough}${region}`;
    if (key !== this.diagramKey) {
      this.diagramKey = key;
      this.diagram = separated ? planDiagram('map') : seeThrough ? planDiagram('train') : region === 'display' ? diagramFor(1) : region ? planDiagram('map', region) : diagramFor(chapter);
      this.ui.diagramHost.replaceChildren(this.diagram.el);
    }
    this.diagram!.update(this.mech.snapshot(), this.p.selected);
  }

  private lastPreset: ScenePreset | null = null;
  private refreshStage(preset: ScenePreset): void {
    const stage = this.stage!;
    const before = this.lastPreset;
    // Only move the camera when the framing really changed, so layer toggles keep the visitor's own view.
    if (!before || JSON.stringify(before) !== JSON.stringify(preset)) stage.applyPreset(preset, false, !before || JSON.stringify(before.view) !== JSON.stringify(preset.view));
    this.lastPreset = preset;
    stage.select(this.p.selected);
    this.overlay.setPreset(preset, this.p.selected, this.p.chapter, (id) => stage.isPresent(id), this.p.labels);
    this.overlay.highlightArrow(this.p.selected);
    stage.invalidate();
  }

  isVisible(id: ComponentId): boolean {
    if (this.stage && !this.usingDiagram) return this.stage.isPresent(id);
    return true;
  }

  /** Work out where the object may sit between the text and the panel. */
  private layout(snap = false): void {
    this.relayout = false;
    const { ui, p } = this;
    const r = ui.scene.getBoundingClientRect();
    const panel = ui.panel.getBoundingClientRect();
    const narrow = matchMedia('(max-width: 900px), (max-height: 500px)').matches;
    const home = narrow ? ui.panel : ui.scene;
    if (ui.dock.parentElement !== home) {
      if (narrow) ui.panel.insertBefore(ui.dock, ui.body);
      else ui.scene.insertBefore(ui.dock, ui.notice);
    }
    const right = narrow ? r.width : panel.left - r.left;
    this.reserve();
    const hero = p.chapter === 1 && !p.separated;
    const titleH = hero ? 0 : narrow ? (r.height <= SHORT_SCENE ? 24 : 40) : ui.sceneTitle.getBoundingClientRect().bottom - r.top + 8;
    const scopeTop = ui.scope.getBoundingClientRect().top - r.top;
    // The phase strip stands on the disclosure, however many lines that takes, and the linked view on the strip.
    ui.dock.style.bottom = narrow ? '' : `${r.height - scopeTop + 10}px`;
    const dockTop = ui.dock.hidden || narrow ? scopeTop : ui.dock.getBoundingClientRect().top - r.top;
    if (!narrow) ui.insetFrame.style.bottom = `${r.height - dockTop - 26}px`;
    else ui.insetFrame.style.bottom = '';
    let box: Box;
    if (hero) {
      const textRight = ui.heroText.getBoundingClientRect().right - r.left;
      box = narrow ? { x: r.width * 0.36, y: 0, w: r.width * 0.64, h: r.height } : { x: textRight * 0.94, y: 0, w: right - textRight * 0.94, h: r.height };
    } else if (p.separated) box = { x: 8, y: titleH, w: right - 16, h: (p.chapter === 1 ? ui.heroAction.getBoundingClientRect().top - r.top : scopeTop) - titleH - 14 };
    else if (p.chapter === 5) box = { x: 8, y: titleH, w: right - 16 - (ui.insetFrame.hidden || narrow ? 0 : ui.insetFrame.getBoundingClientRect().width * 0.94), h: dockTop - titleH - 4 };
    else box = { x: 8, y: titleH * 0.6, w: right - 16, h: Math.min(scopeTop, dockTop) - titleH * 0.6 - 8 };
    box.h = Math.max(80, box.h);
    this.free = box;
    if (this.usingDiagram) {
      Object.assign(ui.diagramHost.style, { left: `${box.x}px`, top: `${box.y + (hero ? 16 : 8)}px`, width: `${box.w}px`, height: `${box.h - (hero ? 32 : 16)}px` });
      return;
    }
    const stage = this.stage!;
    stage.resize(Math.round(r.width), Math.round(r.height), box, snap);
    const preset = effectivePreset(p);
    if (!ui.insetFrame.hidden) this.reserve();
    if (preset.inset && ui.insetFrame.offsetWidth) {
      const f = ui.insetFrame.getBoundingClientRect();
      const cap = ui.insetFrame.querySelector('figcaption')!.getBoundingClientRect().height;
      stage.setInset({ x: Math.round(f.left - r.left) + 1, y: Math.round(f.top - r.top) + 1, w: Math.round(f.width) - 2, h: Math.round(f.height - cap) - 2 });
    } else stage.setInset(null);
    // Widths are only known once labels are laid out at the current size.
    this.overlay.setPreset(preset, p.selected, p.chapter, (id) => stage.isPresent(id), p.labels);
  }

  /** Measure the fixed text that callouts have to stay clear of. */
  private reserve(): void {
    const { ui } = this;
    const r = ui.scene.getBoundingClientRect();
    const t = ui.sceneTitle.getBoundingClientRect();
    const c = ui.corner.getBoundingClientRect();
    this.reserved = {
      title: t.width ? { right: t.right - r.left, bottom: t.bottom - r.top } : { right: 0, bottom: 0 },
      corner: ui.corner.hidden ? { left: Infinity, bottom: 0 } : { left: c.left - r.left, bottom: c.bottom - r.top },
      right: ui.insetFrame.hidden ? Infinity : ui.insetFrame.getBoundingClientRect().left - r.left,
      height: r.height,
    };
    this.heroEdge = ui.heroText.getBoundingClientRect().right - r.left;
  }

  // ---- messages --------------------------------------------------------------------

  announce(text: string): void {
    this.ui.live.textContent = '';
    this.ui.live.textContent = text;
  }

  private notify(text: string, seconds = 6, action?: { label: string; run: () => void }): void {
    const n = this.ui.notice;
    clearTimeout(this.noticeTimer);
    const hide = () => (n.hidden = true);
    n.replaceChildren(h('p', { text }), ...(action ? [h('button', { type: 'button', class: 'btn btn-small', 'data-testid': 'notice-action', onclick: () => { hide(); action.run(); } }, action.label)] : []), h('button', { type: 'button', class: 'icon-btn', 'aria-label': 'Dismiss', onclick: hide }, icon('close', 18)));
    n.hidden = false;
    if (seconds) this.noticeTimer = window.setTimeout(hide, seconds * 1000);
    this.announce(text);
  }

  // ---- presentation actions ------------------------------------------------------------

  private patch(next: Partial<Presentation>): void {
    this.p = { ...this.p, ...next };
    this.refresh();
  }

  chapter(c: ChapterId): void {
    if (c === this.p.chapter) {
      if (this.p.tab !== 'overview') this.patch({ tab: 'overview' });
      return;
    }
    this.patch({ chapter: c, separated: false, seeThrough: false, region: null, hidden: new Set(), tab: 'overview', trainStep: -1 });
    this.announce(`Chapter ${c} of 6: ${CHAPTERS[c - 1]!.title}`);
  }

  chapterBy(d: -1 | 1): void {
    const c = this.p.chapter + d;
    if (c >= 1 && c <= 6) this.chapter(c as ChapterId);
  }

  heroAction(): void {
    this.toggleSeparated();
  }

  toggleSeparated(): void {
    const separated = !this.p.separated;
    this.patch({ separated, region: null, hidden: new Set() });
    this.announce(separated ? 'The layers are moved apart. The watch is still running.' : 'The layers are back together.');
  }

  seeThrough(): void {
    const seeThrough = !this.p.seeThrough;
    this.patch({ seeThrough, hidden: new Set() });
    this.announce(seeThrough ? 'Dial and plate hidden. The gears behind the hands are visible.' : 'Dial back in place.');
  }

  region(region: Region | null): void {
    const next = region === this.p.region ? null : region;
    this.patch({ region: next, separated: false, selected: null, hidden: new Set() });
    this.announce(next ? `${REGIONS[next].name}. ${REGIONS[next].blurb}` : 'Whole movement.');
  }

  select(id: ComponentId | null): void {
    const inTrain = this.p.chapter === 4 && this.p.tab === 'overview' && (!id || TRAIN_STEPS.some((t) => t.id === id));
    this.patch({ selected: id, ...(id && !inTrain && this.p.tab !== 'components' ? { tab: 'components' as Tab } : {}) });
    this.announce(id ? `${COMPONENT.get(id)!.name} selected. ${COMPONENT.get(id)!.summary}${this.isVisible(id) ? '' : ' Not shown in this view.'}` : 'Selection cleared.');
  }

  trainStep(i: number | 'next'): void {
    const now = TRAIN_STEPS.findIndex((t) => t.id === this.p.selected);
    const k = i === 'next' ? (now + 1) % TRAIN_STEPS.length : i;
    const t = TRAIN_STEPS[k]!;
    this.patch({ trainStep: k, selected: t.id });
    this.announce(`${t.title}. ${t.text} ${t.mesh ?? ''}`);
  }

  predict(id: string): void {
    this.patch({ prediction: id });
  }

  layer(id: LayerGroupId, visible: boolean): void {
    const hidden = new Set(this.p.hidden);
    if (visible) hidden.delete(id);
    else hidden.add(id);
    this.patch({ hidden });
  }

  labels(on: boolean): void {
    this.patch({ labels: on });
  }

  tab(t: Tab): void {
    this.patch({ tab: t });
  }

  rateExperiment(): void {
    this.patch({ tab: 'data' });
    const el = document.getElementById('rate-experiment');
    el?.scrollIntoView({ block: 'start' });
    el?.querySelector('input')?.focus({ preventScroll: true });
  }

  dialog(d: DialogId): void {
    this.dialogs[d].showModal();
  }

  fullscreen(): void {
    if (document.fullscreenElement) void document.exitFullscreen();
    else document.documentElement.requestFullscreen().catch(() => this.notify('Full screen is not available here.'));
  }

  camera(m: CameraMove): void {
    const d = this.stage?.director;
    if (!d || this.usingDiagram) return;
    const step = 14;
    if (m === 'reset') d.resetOrbit();
    else if (m === 'in') d.zoom(1.25);
    else if (m === 'out') d.zoom(0.8);
    else d.rotate(m === 'left' ? -step : m === 'right' ? step : 0, m === 'up' ? step : m === 'down' ? -step : 0);
    this.stage!.invalidate();
  }

  private setPref<K extends keyof Prefs>(key: K, value: Prefs[K]): void {
    this.prefs[key] = value;
    this.touched.add(key);
    savePrefs(this.prefs, this.touched);
    if (key === 'sound') this.sound.setEnabled(this.prefs.sound);
    if (key === 'quality') this.stage?.setQuality(this.prefs.quality);
    if (key === 'reducedMotion' && this.stage) {
      this.stage.reducedMotion = this.prefs.reducedMotion;
      this.stage.skipTransition();
    }
    if (key === 'diagram' && !this.prefs.diagram && !this.stage && this.webgl) {
      void this.bootStage();
      return;
    }
    this.lastPreset = null;
    this.refresh();
  }

  // ---- mechanical actions ------------------------------------------------------------------

  private settleStep(): void {
    if (!this.stepping) return;
    this.mech.inspectTowardsBoundary();
    this.finishStep();
  }

  wind(): void {
    this.settleStep();
    const was = this.mech.snapshot();
    if (!this.mech.wind()) {
      this.announce(was.reserveRatio >= 1 ? 'The spring is fully wound.' : 'Winding is available at the next safe lock.');
      return;
    }
    const s = this.mech.snapshot();
    this.announce(`Wound. Reserve ${reserveText(s).replace('≈', 'about')}.${s.status === 'depleted' ? ' Restart the watch to let it run.' : ''}`);
  }

  nearDepletion(): void {
    this.settleStep();
    this.mech.nearDepletion();
    if (this.mech.snapshot().pendingNearDepletion) this.announce('Waiting for the next safe lock.');
  }

  hold(): void {
    this.settleStep();
    this.mech.hold();
    const s = this.mech.snapshot();
    if (s.status === 'stop-requested') this.announce(s.transport === 'playing' ? 'The balance will be held at the next safe lock.' : 'The balance will be held at the next safe lock. Step or press play to get there.');
  }

  restart(): void {
    if (!this.mech.restart()) return;
    const s = this.mech.snapshot();
    if (s.transport === 'playing') this.announce('Running again from the same position.');
    else this.notify('The balance is free again. Press play or step to move on.');
  }

  step(): void {
    this.settleStep();
    if (!this.mech.beginInspection()) {
      this.notify(this.blockedText());
      return;
    }
    const s = this.mech.snapshot();
    const left = this.mech.timeToBoundary();
    const full = STEP_SECONDS[s.phase];
    this.stepping = { rate: left / (full * Math.max(0.35, 1 - s.phaseProgress)) };
    if (this.prefs.reducedMotion) this.settleStep();
  }

  private blockedText(): string {
    const s = this.mech.snapshot();
    if (s.status === 'depleted') return s.canRestart ? 'The spring is wound. Restart the watch to continue.' : 'The spring has run down. Wind it, then restart the watch.';
    return 'The balance is held. Restart it to continue.';
  }

  speed(v: Speed): void {
    this.mech.setSpeed(v);
    if (this.mech.snapshot().transport !== 'playing') this.play();
    else this.announce(`Speed ${v} times.`);
  }

  private play(): void {
    this.stepping = null;
    this.mech.play();
    const s = this.mech.snapshot();
    if (s.status === 'stopped' || s.status === 'depleted') this.notify(this.blockedText());
    else this.announce(`Playing at ${s.speed} times speed.`);
  }

  togglePlay(): void {
    if (this.mech.snapshot().transport === 'playing') {
      this.mech.pause();
      this.announce('Paused.');
    } else this.play();
  }

  reset(): void {
    this.stepping = null;
    this.mech.reset();
    this.p = initialPresentation();
    this.viewKey = '';
    this.lastPreset = null;
    this.ui.notice.hidden = true;
    this.refresh();
    this.announce('Back to the beginning. 10:08:00, half wound, running.');
  }

  // ---- direct input --------------------------------------------------------------------------

  private bindPointer(): void {
    const host = this.ui.canvasHost;
    const active = new Map<number, { x: number; y: number }>();
    let moved = 0;
    let pinch = 0;
    let crown: { y: number } | null = null;
    const local = (e: PointerEvent | MouseEvent) => {
      const r = host.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    };
    const onCanvas = (e: Event) => (e.target as Element).tagName === 'CANVAS';
    const nearCrown = (at: { x: number; y: number }) => {
      if (this.p.chapter !== 3 || !this.stage) return false;
      const a = this.stage.anchor('crown');
      return !!a && Math.hypot(a.x - at.x, a.y - at.y) < 52;
    };
    host.addEventListener('pointerdown', (e) => {
      if (!onCanvas(e) || !this.stage) return;
      host.setPointerCapture(e.pointerId);
      const at = local(e);
      active.set(e.pointerId, at);
      moved = 0;
      if (active.size === 1 && nearCrown(at)) crown = { y: at.y };
      if (active.size === 2) {
        const [a, b] = [...active.values()];
        pinch = Math.hypot(a!.x - b!.x, a!.y - b!.y);
      }
    });
    host.addEventListener('pointermove', (e) => {
      const stage = this.stage;
      if (!stage) return;
      const at = local(e);
      const prev = active.get(e.pointerId);
      if (!prev) {
        if (onCanvas(e)) host.style.cursor = nearCrown(at) ? 'ns-resize' : '';
        return;
      }
      const dx = at.x - prev.x;
      const dy = at.y - prev.y;
      moved += Math.abs(dx) + Math.abs(dy);
      active.set(e.pointerId, at);
      if (crown) {
        if (Math.abs(at.y - crown.y) > 56) {
          crown.y = at.y;
          this.wind();
        }
        return;
      }
      if (active.size === 2) {
        const [a, b] = [...active.values()];
        const d = Math.hypot(a!.x - b!.x, a!.y - b!.y);
        if (pinch > 0) stage.director.zoom(d / pinch);
        pinch = d;
        stage.director.pan(dx / 2, dy / 2);
      } else if (e.shiftKey || e.buttons === 4 || e.buttons === 2) stage.director.pan(dx, dy);
      else if (moved > 4) stage.director.rotate(dx * -0.28, dy * 0.28);
      stage.invalidate();
    });
    const end = (e: PointerEvent) => {
      if (!active.delete(e.pointerId)) return;
      const wasCrown = crown;
      crown = null;
      if (e.type === 'pointerup' && moved < 5 && !active.size && this.stage) {
        const at = local(e);
        const id = this.stage.pick(at.x, at.y);
        if (wasCrown && id === 'crown') this.notify('Drag the crown up or down to wind, or use “Wind the crown”.', 5);
        else if (id !== this.p.selected) this.select(id);
      }
    };
    host.addEventListener('pointerup', end);
    host.addEventListener('pointercancel', end);
    host.addEventListener('contextmenu', (e) => onCanvas(e) && e.preventDefault());
    host.addEventListener(
      'wheel',
      (e) => {
        if (!this.stage) return;
        e.preventDefault();
        this.stage.director.zoom(Math.exp(-e.deltaY * 0.0012));
        this.stage.invalidate();
      },
      { passive: false },
    );
  }

  private bindKeys(): void {
    addEventListener('keydown', (e) => {
      if (!this.prefs.shortcuts || e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
      const t = e.target as HTMLElement;
      if (document.querySelector('dialog[open]') || t.closest('input, select, textarea')) return;
      const onControl = !!t.closest('button, a, summary');
      const run: Record<string, () => void> = {
        '[': () => this.chapterBy(-1),
        ']': () => this.chapterBy(1),
        s: () => this.step(),
        h: () => (this.mech.snapshot().canRestart ? this.restart() : this.hold()),
        w: () => this.wind(),
        '0': () => this.camera('reset'),
      };
      if (e.key === ' ') {
        if (onControl) return;
        e.preventDefault();
        this.togglePlay();
        return;
      }
      const fn = run[e.key.toLowerCase()];
      if (fn) {
        e.preventDefault();
        fn();
      }
    });
  }
}
