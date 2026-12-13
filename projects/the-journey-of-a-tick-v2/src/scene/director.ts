import * as THREE from 'three';
import { clamp, lerp, rad } from '../geometry/vec';

/**
 * Camera as a small set of readable numbers. Interpolating these (rather than matrices)
 * keeps the watch upright and recognisable between the dial side and the movement side.
 * Presentation only: nothing here can reach the mechanism.
 */
export interface View {
  target: [number, number, number];
  /** Degrees around the 12-6 axis. 0 = facing the dial, 180 = facing the movement. */
  yaw: number;
  /** Degrees above the 3-9 axis. */
  pitch: number;
  /** Degrees of roll about the viewing axis. */
  roll: number;
  /** Extent that must fit in the free region, mm. */
  height: number;
  width: number;
  fov: number;
  ortho?: boolean;
}

export interface FreeRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

export class Director {
  readonly perspective = new THREE.PerspectiveCamera(22, 1, 1, 4000);
  readonly orthographic = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 4000);
  camera: THREE.PerspectiveCamera | THREE.OrthographicCamera = this.perspective;

  private from: View;
  private to: View;
  private t = 1;
  private duration = 1;
  private current: View;
  /** User orbit on top of the preset. */
  private orbit = { yaw: 0, pitch: 0, zoom: 1, panX: 0, panY: 0 };
  private orbitTarget = { yaw: 0, pitch: 0, zoom: 1, panX: 0, panY: 0 };
  private size = { w: 1, h: 1 };
  private free: FreeRect = { x: 0, y: 0, w: 1, h: 1 };
  private freeTarget: FreeRect = { x: 0, y: 0, w: 1, h: 1 };
  reducedMotion = false;

  constructor(initial: View) {
    this.from = this.to = this.current = initial;
  }

  setViewport(w: number, h: number, free: FreeRect, snap: boolean): void {
    this.size = { w, h };
    this.freeTarget = free;
    if (snap || this.reducedMotion) this.free = { ...free };
  }

  goTo(view: View, seconds = 1.1): void {
    this.from = { ...this.current };
    this.to = view;
    this.resetOrbit();
    if (this.reducedMotion || seconds <= 0) {
      this.t = 1;
      this.current = view;
      this.orbit = { ...this.orbitTarget };
      this.free = { ...this.freeTarget };
    } else {
      this.t = 0;
      this.duration = seconds;
    }
  }

  /** Finish any transition immediately. */
  skip(): void {
    this.t = 1;
    this.current = this.to;
    this.free = { ...this.freeTarget };
  }

  get moving(): boolean {
    const o = this.orbit;
    const g = this.orbitTarget;
    return (
      this.t < 1 ||
      Math.abs(o.yaw - g.yaw) + Math.abs(o.pitch - g.pitch) > 0.01 ||
      Math.abs(o.zoom - g.zoom) > 0.0005 ||
      Math.abs(o.panX - g.panX) + Math.abs(o.panY - g.panY) > 0.002 ||
      Math.abs(this.free.x - this.freeTarget.x) + Math.abs(this.free.w - this.freeTarget.w) + Math.abs(this.free.h - this.freeTarget.h) > 0.5
    );
  }

  get travelling(): boolean {
    return this.t < 1;
  }

  /** Where the preset's own extent lands on screen, for placing callouts beside it. */
  objectBox(width = this.to.width): FreeRect {
    const perPx = this.fitHeight(this.current) / this.orbit.zoom / this.size.h;
    const w = Math.min(this.free.w, width / perPx);
    const h = Math.min(this.free.h, this.current.height / perPx);
    return { x: this.free.x + (this.free.w - w) / 2, y: this.free.y + (this.free.h - h) / 2, w, h };
  }

  get isDisplaced(): boolean {
    const g = this.orbitTarget;
    return Math.abs(g.yaw) + Math.abs(g.pitch) > 1 || Math.abs(g.zoom - 1) > 0.02 || Math.abs(g.panX) + Math.abs(g.panY) > 0.1;
  }

  rotate(dYaw: number, dPitch: number): void {
    const limit = this.to.ortho ? 38 : 70;
    this.orbitTarget.yaw = clamp(this.orbitTarget.yaw + dYaw, -limit, limit);
    this.orbitTarget.pitch = clamp(this.orbitTarget.pitch + dPitch, -55 - this.to.pitch * 0.5, 55 - this.to.pitch * 0.5);
  }

  zoom(factor: number): void {
    this.orbitTarget.zoom = clamp(this.orbitTarget.zoom * factor, 0.7, 3.6);
  }

  pan(dx: number, dy: number): void {
    const limit = this.to.height * 0.45;
    const k = this.worldPerPixel();
    this.orbitTarget.panX = clamp(this.orbitTarget.panX - dx * k, -limit, limit);
    this.orbitTarget.panY = clamp(this.orbitTarget.panY + dy * k, -limit, limit);
  }

  resetOrbit(): void {
    this.orbitTarget = { yaw: 0, pitch: 0, zoom: 1, panX: 0, panY: 0 };
  }

  private worldPerPixel(): number {
    return this.fitHeight(this.current) / this.orbit.zoom / this.size.h;
  }

  /** Visible height over the whole canvas such that the preset fits the free region. */
  private fitHeight(v: View): number {
    const free = this.free;
    const needed = Math.max(v.height, (v.width * free.h) / Math.max(1, free.w));
    return (needed * this.size.h) / Math.max(1, free.h);
  }

  update(dt: number): void {
    if (this.t < 1) {
      this.t = Math.min(1, this.t + dt / this.duration);
      const k = ease(this.t);
      const a = this.from;
      const b = this.to;
      // Interpolate log(distance) through the field of view for an even push-in.
      const fov = Math.exp(lerp(Math.log(a.fov), Math.log(b.fov), k));
      this.current = {
        target: [lerp(a.target[0], b.target[0], k), lerp(a.target[1], b.target[1], k), lerp(a.target[2], b.target[2], k)],
        yaw: lerp(a.yaw, b.yaw, k),
        pitch: lerp(a.pitch, b.pitch, k),
        roll: lerp(a.roll, b.roll, k),
        height: Math.exp(lerp(Math.log(a.height), Math.log(b.height), k)),
        width: Math.exp(lerp(Math.log(a.width), Math.log(b.width), k)),
        fov,
        ortho: this.t >= 1 && !!b.ortho,
      };
      if (this.t >= 1) this.current = b;
    }
    const s = this.reducedMotion ? 1 : 1 - Math.exp(-dt * 11);
    for (const key of ['yaw', 'pitch', 'zoom', 'panX', 'panY'] as const) this.orbit[key] = lerp(this.orbit[key], this.orbitTarget[key], s);
    const f = this.reducedMotion ? 1 : 1 - Math.exp(-dt * 6);
    for (const key of ['x', 'y', 'w', 'h'] as const) this.free[key] = lerp(this.free[key], this.freeTarget[key], f);
    this.apply();
  }

  private apply(): void {
    const v = this.current;
    const { w, h } = this.size;
    const yaw = rad(v.yaw + this.orbit.yaw);
    const pitch = rad(clamp(v.pitch + this.orbit.pitch, -88, 88));
    const height = this.fitHeight(v) / this.orbit.zoom;
    const dist = height / 2 / Math.tan(rad(v.fov) / 2);
    const dir = new THREE.Vector3(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch));
    const target = new THREE.Vector3(...v.target);
    const ortho = !!v.ortho && this.t >= 1;
    const cam = ortho ? this.orthographic : this.perspective;
    this.camera = cam;
    cam.position.copy(target).addScaledVector(dir, dist);
    cam.up.set(0, 1, 0);
    cam.lookAt(target);
    cam.rotateZ(rad(v.roll));
    cam.translateX(this.orbit.panX);
    cam.translateY(this.orbit.panY);
    const near = Math.max(0.5, dist - 95);
    const far = dist + 130;
    const cx = this.free.x + this.free.w / 2;
    const cy = this.free.y + this.free.h / 2;
    const dx = Math.round(w / 2 - cx);
    const dy = Math.round(h / 2 - cy);
    if (cam instanceof THREE.PerspectiveCamera) {
      cam.fov = v.fov;
      cam.aspect = w / h;
      cam.near = near;
      cam.far = far;
      cam.setViewOffset(w, h, dx, dy, w, h);
    } else {
      cam.top = height / 2;
      cam.bottom = -height / 2;
      cam.right = (height * w) / h / 2;
      cam.left = -cam.right;
      cam.near = near;
      cam.far = far;
      cam.setViewOffset(w, h, dx, dy, w, h);
    }
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld(true);
  }

  /** Centre and reach of the lamp's pool, in view space. It stays with the object when the visitor pans or zooms. */
  lightPool(out: THREE.Vector4): void {
    out.set(-this.orbit.panX, -this.orbit.panY, this.current.height * 0.56, 1);
  }

  /** Effective orientation, for the on-screen compass. */
  orientation(): { yaw: number; pitch: number; roll: number } {
    return { yaw: this.current.yaw + this.orbit.yaw, pitch: this.current.pitch + this.orbit.pitch, roll: this.current.roll };
  }
}
