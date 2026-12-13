import * as THREE from 'three';
import type { ComponentId } from '../content/components';
import type { Snapshot } from '../core/mechanism';
import { contactPoint } from '../geometry/escapement2d';
import { MOVEMENT_RADIUS, SHAFT, Z } from '../geometry/layout';
import { clamp, lerp } from '../geometry/vec';
import { Director, type FreeRect } from './director';
import { allMaterials, lightPool, setEnvironment, studioRotation, type WatchMaterial } from './materials';
import { escapementToWorld, Movement, PartRegistry, type LayerId } from './movement';
import type { ScenePreset } from './presets';
import { buildEnvironment, installGrade } from './studio';
import { BACKDROP_ASPECT, buildBackdrop, buildSurfaces } from './surfaces';
import { DIAL_SHAPE, movementOutline, Watch } from './watch';

export type Quality = 'high' | 'balanced' | 'low';

const QUALITY: Record<Quality, { dpr: number; shadow: number; shadows: boolean }> = {
  high: { dpr: 2, shadow: 2048, shadows: true },
  balanced: { dpr: 1.25, shadow: 1024, shadows: true },
  low: { dpr: 0.8, shadow: 512, shadows: false },
};

/** Soft round glow with a small core, as a lens shows a bright reflection. */
function glintTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d', { willReadFrequently: true })!;
  const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (const [at, a] of [[0, 1], [0.05, 0.72], [0.14, 0.36], [0.32, 0.13], [0.62, 0.035], [1, 0]] as const) r.addColorStop(at, `rgba(255,255,255,${a})`);
  g.fillStyle = r;
  g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

/** Outer size of the case, mm: enough to tell where the watch lies on screen. */
const CASE = { radius: 21, front: 4, back: -6.3 };

interface LayerState {
  offset: number;
  fade: number;
  offsetTo: number;
  fadeTo: number;
  materials: WatchMaterial[];
}

export interface InsetRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface FrameStats {
  calls: number;
  triangles: number;
  geometries: number;
  textures: number;
  programs: number;
}

/**
 * Renders the canonical mechanism. It receives immutable snapshots and presentation
 * presets; it owns no clock and cannot change the mechanism.
 */
export class Stage {
  readonly renderer: THREE.WebGLRenderer;
  readonly director: Director;
  private readonly scene = new THREE.Scene();
  private readonly reg = new PartRegistry();
  private readonly movement: Movement;
  private readonly watch: Watch;
  private readonly layers = new Map<LayerId, LayerState>();
  private readonly partFade = new Map<ComponentId, { fade: number; to: number; dim: number; dimTo: number; glow: number; glowTo: number }>();
  private readonly rig = new THREE.Group();
  private readonly key: THREE.DirectionalLight;
  private readonly outline: THREE.LineSegments;
  private readonly backdrop: THREE.Texture;
  private readonly glint: THREE.Sprite;
  private readonly insetCamera = new THREE.PerspectiveCamera(15, 1, 1, 200);
  private readonly insetLayers: Set<ComponentId> = new Set(['roller', 'palletFork', 'balance', 'palletJewels', 'bankingPins', 'escapeWheel']);
  private inset: InsetRect | null = null;
  private selected: ComponentId | null = null;
  private preset: ScenePreset;
  private size = { w: 2, h: 2 };
  private lastKey = '';
  private windShown: number;
  private arborShown: number;
  private dirty = true;
  private shadowDirty = true;
  private quality: Quality = 'balanced';
  private dprScale = 1;
  reducedMotion = false;
  /** Render every animation frame, for benchmarking. */
  continuous = false;
  framesRendered = 0;
  lastStats: FrameStats = { calls: 0, triangles: 0, geometries: 0, textures: 0, programs: 0 };

  constructor(canvas: HTMLCanvasElement, preset: ScenePreset, snapshot: Snapshot) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', stencil: false });
    const r = this.renderer;
    r.outputColorSpace = THREE.SRGBColorSpace;
    installGrade();
    r.toneMapping = THREE.CustomToneMapping;
    r.toneMappingExposure = 0.66;
    r.shadowMap.enabled = true;
    r.shadowMap.type = THREE.PCFShadowMap;
    r.shadowMap.autoUpdate = false;
    r.info.autoReset = false;
    this.preset = preset;

    setEnvironment(buildEnvironment(r), buildSurfaces(r, DIAL_SHAPE));
    this.backdrop = buildBackdrop(r);
    this.scene.background = this.backdrop;

    const maxTex = r.capabilities.maxTextureSize;
    this.movement = new Movement(this.reg);
    this.watch = new Watch(this.reg, Math.min(2048, maxTex));
    this.scene.add(this.reg.root);
    this.outline = movementOutline(MOVEMENT_RADIUS);
    this.outline.position.z = Z.plateBottom;
    this.scene.add(this.outline);
    this.watch.glass.envMap = [...allMaterials()][0]!.envMap;

    this.glint = new THREE.Sprite(new THREE.SpriteMaterial({ map: glintTexture(), color: 0xffb067, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, toneMapped: false }));
    this.glint.scale.setScalar(19);
    this.glint.renderOrder = 11;
    this.scene.add(this.glint);

    // One viewer-fixed lamp for form and shadows. Every other light is part of the studio
    // reflections, which cost nothing extra per pixel.
    this.key = new THREE.DirectionalLight(0xfff2e4, 1.95);
    this.key.castShadow = true;
    this.key.shadow.bias = -0.0006;
    this.key.shadow.normalBias = 0.035;
    this.key.shadow.radius = 4.5;
    this.key.position.set(-30, 48, 58);
    this.rig.add(this.key, this.key.target);
    this.scene.add(this.rig);

    for (const [id, group] of this.reg.layers) {
      const materials = new Set<WatchMaterial>();
      group.traverse((o) => {
        if (o instanceof THREE.Mesh && (o.material as WatchMaterial).userData.fade) materials.add(o.material as WatchMaterial);
      });
      const on = preset.layers.includes(id) ? 1 : 0;
      const off = preset.offsets?.[id] ?? 0;
      this.layers.set(id, { offset: off, fade: on, offsetTo: off, fadeTo: on, materials: [...materials] });
    }
    for (const id of this.reg.parts.keys()) this.partFade.set(id, { fade: 1, to: 1, dim: 0, dimTo: 0, glow: 0, glowTo: 0 });

    this.windShown = snapshot.reserveRatio;
    this.arborShown = snapshot.arborTurns;
    this.director = new Director(preset.view);
    this.setQuality('balanced');
    this.applyPreset(preset, true);
    this.movement.pose(snapshot, this.windShown, this.arborShown);
    this.watch.pose(snapshot.q, this.movement.stemAngle);
  }

  /** Compile every material once, with all layers present, so chapters do not stutter later. */
  async warmUp(): Promise<void> {
    const prev = [...this.reg.layers.values()].map((g) => g.visible);
    for (const g of this.reg.layers.values()) g.visible = true;
    this.director.update(0);
    await this.renderer.compileAsync(this.scene, this.director.perspective);
    [...this.reg.layers.values()].forEach((g, i) => (g.visible = prev[i]!));
    this.invalidate();
  }

  // ---- presentation --------------------------------------------------------

  setQuality(q: Quality): void {
    this.quality = q;
    this.dprScale = 1;
    const s = QUALITY[q];
    this.key.castShadow = s.shadows;
    if (this.key.shadow.mapSize.x !== s.shadow) {
      this.key.shadow.mapSize.set(s.shadow, s.shadow);
      this.key.shadow.map?.dispose();
      this.key.shadow.map = null;
    }
    this.applyPixelRatio();
    this.invalidate();
  }

  get currentQuality(): Quality {
    return this.quality;
  }

  /** Last-resort decorative degradation: resolution only, never simulation or labels. */
  degradeResolution(): boolean {
    if (this.dprScale <= 0.62) return false;
    this.dprScale = Math.max(0.6, this.dprScale * 0.85);
    this.applyPixelRatio();
    this.invalidate();
    return true;
  }

  get pixelRatio(): number {
    return this.renderer.getPixelRatio();
  }

  private applyPixelRatio(): void {
    const dpr = Math.min(window.devicePixelRatio || 1, QUALITY[this.quality].dpr) * this.dprScale;
    this.renderer.setPixelRatio(this.quality === 'low' ? Math.min(dpr, 0.85) : dpr);
    this.renderer.setSize(this.size.w, this.size.h, false);
  }

  resize(w: number, h: number, free: FreeRect, snap = false): void {
    if (w < 2 || h < 2) return;
    const changed = w !== this.size.w || h !== this.size.h;
    this.size = { w, h };
    this.director.setViewport(w, h, free, snap || changed);
    if (changed) {
      this.applyPixelRatio();
      // Cover-fit the backdrop.
      const bg = BACKDROP_ASPECT;
      const a = w / h;
      this.backdrop.repeat.set(a > bg ? 1 : a / bg, a > bg ? bg / a : 1);
      this.backdrop.offset.set((1 - this.backdrop.repeat.x) * 0.4, (1 - this.backdrop.repeat.y) / 2);
    }
    this.invalidate();
  }

  applyPreset(p: ScenePreset, instant = false, moveCamera = true): void {
    this.preset = p;
    for (const [id, s] of this.layers) {
      s.fadeTo = p.layers.includes(id) ? 1 : 0;
      s.offsetTo = p.offsets?.[id] ?? 0;
      // A layer that was fully hidden starts from its new place instead of flying in.
      if (s.fade < 0.01) s.offset = s.offsetTo + (instant ? 0 : Math.sign(s.offsetTo || 1) * 2);
    }
    for (const [id, f] of this.partFade) f.to = p.hidden?.includes(id) ? 0 : 1;
    this.outline.visible = !!p.outline;
    this.updateFocus();
    const jump = instant || this.reducedMotion;
    this.director.reducedMotion = this.reducedMotion;
    if (moveCamera) this.director.goTo(p.view, jump ? 0 : 1.15);
    if (jump) this.settle();
    this.invalidate();
  }

  private settle(): void {
    for (const s of this.layers.values()) {
      s.offset = s.offsetTo;
      s.fade = s.fadeTo;
    }
    for (const f of this.partFade.values()) {
      f.fade = f.to;
      f.dim = f.dimTo;
      f.glow = f.glowTo;
    }
    this.applyFades();
  }

  skipTransition(): void {
    this.director.skip();
    this.settle();
    this.invalidate();
  }

  select(id: ComponentId | null): void {
    this.selected = id;
    this.updateFocus();
    if (this.reducedMotion) this.settle();
    this.invalidate();
  }

  private updateFocus(): void {
    const focus = this.preset.focus;
    // A selection that is hidden here stays selected in the list but must not dim the view.
    const selected = this.selected && this.isPresent(this.selected) ? this.selected : null;
    for (const [id, f] of this.partFade) {
      const inFocus = !focus || focus.includes(id);
      f.dimTo = selected ? (id === selected ? 0 : inFocus ? 0.5 : 0.72) : inFocus ? 0 : 0.62;
      f.glowTo = id === selected ? 1 : 0;
    }
  }

  setInset(rect: InsetRect | null): void {
    this.inset = rect;
    this.invalidate();
  }

  /** Layers or camera are still on their way to the current preset. */
  get travelling(): boolean {
    if (this.director.travelling) return true;
    for (const s of this.layers.values()) if (Math.abs(s.offset - s.offsetTo) > 0.4) return true;
    return false;
  }

  /** Screen rectangle the current framing reserves for the object. */
  objectBox(): InsetRect {
    return this.director.objectBox(this.preset.callouts);
  }

  invalidate(): void {
    this.dirty = true;
    this.shadowDirty = true;
  }

  isPresent(id: ComponentId): boolean {
    const p = this.reg.parts.get(id);
    if (!p) return false;
    return this.layers.get(p.layer)!.fadeTo > 0 && this.partFade.get(id)!.to > 0;
  }

  // ---- frame ---------------------------------------------------------------

  private approach(dt: number): boolean {
    const k = this.reducedMotion ? 1 : 1 - Math.exp(-dt * 5.2);
    const fadeStep = this.reducedMotion ? 1 : dt / 0.55;
    let busy = false;
    const linear = (v: number, to: number, step: number) => (v < to ? Math.min(to, v + step) : Math.max(to, v - step));
    for (const s of this.layers.values()) {
      if (s.offset !== s.offsetTo || s.fade !== s.fadeTo) {
        busy = true;
        s.offset = Math.abs(s.offset - s.offsetTo) < 0.004 ? s.offsetTo : lerp(s.offset, s.offsetTo, k);
        s.fade = linear(s.fade, s.fadeTo, fadeStep);
      }
    }
    for (const f of this.partFade.values()) {
      if (f.fade !== f.to || f.dim !== f.dimTo || f.glow !== f.glowTo) {
        busy = true;
        f.fade = linear(f.fade, f.to, fadeStep);
        f.dim = linear(f.dim, f.dimTo, fadeStep * 1.4);
        f.glow = linear(f.glow, f.glowTo, fadeStep * 2);
      }
    }
    if (busy) this.applyFades();
    return busy;
  }

  private static readonly AMBER = new THREE.Color(0xd79a3c);
  private static readonly CYAN = new THREE.Color(0x3d8fb8);

  private applyFades(): void {
    for (const [id, s] of this.layers) {
      const g = this.reg.layers.get(id)!;
      g.visible = s.fade > 0.004;
      g.position.z = s.offset;
      for (const m of s.materials) (m.userData.fade as { value: number }).value = s.fade;
    }
    for (const [id, f] of this.partFade) {
      const p = this.reg.parts.get(id)!;
      p.root.visible = f.fade > 0.004;
      const layerFade = this.layers.get(p.layer)!.fade;
      const regulation = p.layer === 'regulator' || id === 'escapeWheel';
      for (const m of p.materials) {
        (m.userData.fade as { value: number }).value = f.fade * layerFade;
        const k = 1 - f.dim * 0.82;
        m.color.copy(m.userData.baseColor as THREE.Color).multiplyScalar(lerp(1, 0.55, f.dim));
        m.envMapIntensity = (m.userData.baseEnv as number) * k;
        m.emissive.copy(m.userData.baseEmissive as THREE.Color);
        m.emissiveIntensity = (m.userData.baseEmissiveIntensity as number) * k;
        if (f.glow > 0) {
          const base = m.userData.baseEmissive as THREE.Color;
          const i = m.userData.baseEmissiveIntensity as number;
          m.emissive.setRGB(base.r * i, base.g * i, base.b * i).add((regulation ? Stage.CYAN : Stage.AMBER).clone().multiplyScalar(0.3 * f.glow));
          m.emissiveIntensity = 1;
        }
      }
    }
    this.shadowDirty = true;
  }

  /** Returns true when something was drawn. */
  frame(s: Snapshot, dt: number): boolean {
    const transitions = this.approach(dt);
    const moving = this.director.moving;

    // Winding is committed instantly in the model; the display eases the wheels towards it.
    const wk = this.reducedMotion ? 1 : 1 - Math.exp(-dt * 6);
    const windGap = Math.abs(this.windShown - s.reserveRatio);
    const windBusy = windGap > 3e-4 || Math.abs(this.arborShown - s.arborTurns) > 1e-4;
    if (windBusy) {
      this.windShown = lerp(this.windShown, s.reserveRatio, wk);
      this.arborShown = lerp(this.arborShown, s.arborTurns, wk);
    } else {
      this.windShown = s.reserveRatio;
      this.arborShown = s.arborTurns;
    }

    const balanceVisible = this.layers.get('regulator')!.fade > 0.004 && !(this.preset.layers.includes('dial') && !this.preset.offsets);
    const key = `${s.q}|${balanceVisible ? `${s.cycle}:${s.u}` : ''}|${windBusy ? this.windShown : ''}`;
    const posed = key !== this.lastKey;
    if (posed) {
      if (!this.lastKey.startsWith(`${s.q}|`)) this.shadowDirty = true;
      this.lastKey = key;
      this.movement.pose(s, this.windShown, this.arborShown);
      this.watch.pose(s.q, this.movement.stemAngle);
    }
    if (windBusy) this.shadowDirty = true;
    if (!(posed || transitions || moving || this.dirty || this.continuous)) return false;

    this.director.update(dt);
    const cam = this.director.camera;
    this.rig.quaternion.copy(cam.quaternion);
    this.rig.position.set(...this.centreOfInterest());
    // Reflections follow the viewer: rotate the studio with the camera.
    studioRotation.setFromQuaternion(cam.quaternion);
    this.director.lightPool(lightPool);
    this.placeGlint(cam);
    if (moving || transitions || this.dirty) this.shadowDirty = true;
    if (this.shadowDirty && this.key.castShadow) {
      this.fitShadow();
      this.renderer.shadowMap.needsUpdate = true;
    }
    this.shadowDirty = false;
    this.dirty = false;

    const r = this.renderer;
    r.info.reset();
    r.setScissorTest(false);
    r.setViewport(0, 0, this.size.w, this.size.h);
    r.render(this.scene, cam);
    if (this.inset && this.preset.inset) this.renderInset();
    this.lastStats = {
      calls: r.info.render.calls,
      triangles: r.info.render.triangles,
      geometries: r.info.memory.geometries,
      textures: r.info.memory.textures,
      programs: r.info.programs?.length ?? 0,
    };
    this.framesRendered++;
    return true;
  }

  /** Glow of the warm lamp on the bezel. The lamp is fixed to the viewer, so the glint slides round the rim as the watch turns. */
  private placeGlint(cam: THREE.Camera): void {
    const bezel = this.layers.get('crystal')!;
    const e = cam.matrixWorld.elements;
    const facing = e[10]!;
    const x = -0.83 * e[0]! + 0.56 * e[4]!;
    const y = -0.83 * e[1]! + 0.56 * e[5]!;
    const k = 20 / Math.max(1e-3, Math.hypot(x, y));
    this.glint.position.set(x * k, y * k, 3.6 + bezel.offset);
    const m = this.glint.material;
    m.opacity = 0.85 * bezel.fade * clamp(facing * 2.2 - 0.5, 0, 1);
    this.glint.visible = m.opacity > 0.01;
  }

  private centreOfInterest(): [number, number, number] {
    const v = this.preset.view.target;
    return [v[0], v[1], v[2]];
  }

  private fitShadow(): void {
    const half = clamp(Math.max(this.preset.view.height, this.preset.view.width) * 0.62, 8, 50);
    const c = this.key.shadow.camera;
    if (c.right !== half) {
      c.left = c.bottom = -half;
      c.right = c.top = half;
      c.near = 1;
      c.far = 190;
      c.updateProjectionMatrix();
    }
  }

  /** Second, linked view of the same objects: the impulse jewel and fork from the side. */
  private renderInset(): void {
    const i = this.inset!;
    const r = this.renderer;
    const hiddenRoots: THREE.Object3D[] = [];
    for (const [id, p] of this.reg.parts) {
      if (p.root.visible && !this.insetLayers.has(id)) {
        p.root.visible = false;
        hiddenRoots.push(p.root);
      }
    }
    const [jx, jy] = escapementToWorld([0, 6.35]);
    const target = new THREE.Vector3(jx, jy, -1.72);
    const along = new THREE.Vector3(...escapementToWorld([1, 6.35]), -1.72).sub(target).normalize();
    const away = new THREE.Vector3(...escapementToWorld([0, 5.35]), -1.72).sub(target).normalize();
    const c = this.insetCamera;
    c.aspect = i.w / i.h;
    c.position.copy(target).addScaledVector(away, 12).addScaledVector(along, 6).add(new THREE.Vector3(0, 0, 7.2));
    c.up.set(0, 0, 1);
    c.lookAt(target);
    c.near = 2;
    c.far = 60;
    c.updateProjectionMatrix();
    const prevBg = this.scene.background;
    const prevOutline = this.outline.visible;
    this.outline.visible = false;
    const prevGlint = this.glint.visible;
    this.glint.visible = false;
    this.scene.background = null;
    const prevRot = this.rig.quaternion.clone();
    this.rig.quaternion.copy(c.quaternion);
    studioRotation.setFromQuaternion(c.quaternion);
    const y = this.size.h - i.y - i.h;
    r.setScissorTest(true);
    r.setScissor(i.x, y, i.w, i.h);
    r.setViewport(i.x, y, i.w, i.h);
    r.setClearColor(0x141a21, 1);
    r.clear(true, true, false);
    const auto = r.autoClear;
    r.autoClear = false;
    r.render(this.scene, c);
    r.autoClear = auto;
    r.setScissorTest(false);
    this.rig.quaternion.copy(prevRot);
    this.scene.background = prevBg;
    this.outline.visible = prevOutline;
    this.glint.visible = prevGlint;
    for (const o of hiddenRoots) o.visible = true;
  }

  // ---- queries -------------------------------------------------------------

  private readonly v = new THREE.Vector3();

  project(x: number, y: number, z: number): { x: number; y: number } {
    this.v.set(x, y, z).project(this.director.camera);
    return { x: ((this.v.x + 1) / 2) * this.size.w, y: ((1 - this.v.y) / 2) * this.size.h };
  }

  anchor(id: ComponentId): { x: number; y: number } | null {
    const p = this.reg.parts.get(id);
    if (!p) return null;
    const { x, y, z } = p.anchor;
    const depth = z + this.layers.get(p.layer)!.offset;
    const own = this.preset.anchors?.[id];
    if (own) return this.project(own[0], own[1], own[2] + this.layers.get(p.layer)!.offset);
    if (!p.follows) return this.project(x, y, depth);
    const a = p.root.rotation.z;
    return this.project(p.root.position.x + x * Math.cos(a) - y * Math.sin(a), p.root.position.y + x * Math.sin(a) + y * Math.cos(a), depth);
  }

  /** Leftmost point of the assembled watch on screen, ignoring the strap. */
  leftEdge(): number {
    let min = Infinity;
    for (const z of [CASE.front, CASE.back]) for (let i = 0; i < 24; i++) min = Math.min(min, this.project(CASE.radius * Math.cos((i * Math.PI) / 12), CASE.radius * Math.sin((i * Math.PI) / 12), z).x);
    return min;
  }

  /** Screen position of a point in the escapement's own frame. */
  escapementPoint(local: readonly [number, number]): { x: number; y: number } {
    const w = escapementToWorld(local);
    return this.project(w[0], w[1], Z.escapeWheel + 0.15);
  }

  contact(s: Snapshot): { x: number; y: number } | null {
    const p = contactPoint(s);
    return p ? this.escapementPoint(p) : null;
  }

  centreOf(id: 'barrel' | 'centre' | 'third' | 'fourth' | 'escape', z: number): { x: number; y: number } {
    return this.project(SHAFT[id][0], SHAFT[id][1], z);
  }

  pick(x: number, y: number): ComponentId | null {
    return this.hit(x, y)?.id ?? null;
  }

  /** The frontmost visible part under a point, and where it was touched in movement coordinates. */
  hit(x: number, y: number): { id: ComponentId; at: [number, number, number] } | null {
    const ray = new THREE.Raycaster();
    ray.setFromCamera(new THREE.Vector2((x / this.size.w) * 2 - 1, 1 - (y / this.size.h) * 2), this.director.camera);
    for (const hit of ray.intersectObject(this.reg.root, true)) {
      const o = hit.object;
      if (o.userData.noPick) continue;
      let shown = true;
      o.traverseAncestors((a) => {
        if (!a.visible) shown = false;
      });
      if (!shown || !o.visible) continue;
      const id = o.userData.component as ComponentId | undefined;
      if (id && this.partFade.get(id)!.fade > 0.5) return { id, at: [hit.point.x, hit.point.y, hit.point.z - this.layers.get(this.reg.parts.get(id)!.layer)!.offset] };
    }
    return null;
  }

  /** Mesh rotation actually on screen, in math radians. Used by the integration tests. */
  renderedAngle(id: ComponentId): number {
    const p = this.reg.parts.get(id)!;
    const spinning = ['hourHand', 'minuteHand', 'secondHand', 'palletFork', 'balance', 'roller'].includes(id) ? p.root : p.root.children[0]!;
    return spinning.rotation.z;
  }

  layerOffset(id: LayerId): number {
    return this.layers.get(id)!.offset;
  }

  shaftPosition(id: ComponentId): [number, number] {
    // The escapement sits in its own rotated frame, so ask for the place in the movement.
    const p = this.reg.parts.get(id)!.root.getWorldPosition(new THREE.Vector3());
    return [+p.x.toFixed(6), +p.y.toFixed(6)];
  }

  dispose(): void {
    this.renderer.dispose();
  }
}

export const isWebGLAvailable = (): boolean => {
  try {
    const c = document.createElement('canvas');
    return !!c.getContext('webgl2');
  } catch {
    return false;
  }
};

