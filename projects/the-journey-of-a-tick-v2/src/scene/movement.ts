import * as THREE from 'three';
import { trainAngles } from '../core/kinematics';
import type { Snapshot } from '../core/mechanism';
import type { ComponentId } from '../content/components';
import {
  BANKING_PINS,
  ESC,
  escapementPose,
  escapeWheelOutline,
  jewelOutline,
  forkOutline,
  STONES,
} from '../geometry/escapement2d';
import { pitchRadius } from '../geometry/gears2d';
import { ESCAPEMENT_LINE, GEAR, MOVEMENT_RADIUS, outline, PHASE, SHAFT, toMath, WINDING_TEETH, Z } from '../geometry/layout';
import { HAIRSPRING, hairspringPoint, MAINSPRING, MAINSPRING_PITCH, mainspringShape } from '../geometry/spirals';
import { add, arc, polar, rad, roundedPolygon, TAU, type V2 } from '../geometry/vec';
import { circle, jewelRing, merge, moved, Ribbon, ring, screwHead, slab, spokeWindows, turned } from './kit';
import { M, metal, type WatchMaterial } from './materials';

export type LayerId =
  | 'crystal'
  | 'hands'
  | 'dial'
  | 'motion'
  | 'plate'
  | 'train'
  | 'regulator'
  | 'barrelCover'
  | 'bridges'
  | 'winding'
  | 'crown'
  | 'case'
  | 'strap';

export interface Part {
  id: ComponentId;
  layer: LayerId;
  root: THREE.Object3D;
  materials: WatchMaterial[];
  /** Label anchor in movement coordinates (before any layer offset). */
  anchor: THREE.Vector3;
  /** The anchor is a point on the part itself and turns with it. Used for the hands. */
  follows?: boolean;
}

export class PartRegistry {
  readonly layers = new Map<LayerId, THREE.Group>();
  readonly parts = new Map<ComponentId, Part>();
  readonly root = new THREE.Group();

  layer(id: LayerId): THREE.Group {
    let g = this.layers.get(id);
    if (!g) {
      g = new THREE.Group();
      g.name = `layer:${id}`;
      this.layers.set(id, g);
      this.root.add(g);
    }
    return g;
  }

  add(id: ComponentId, layer: LayerId, anchor: [number, number, number], at: V2 = [0, 0]): THREE.Group {
    const g = new THREE.Group();
    g.name = id;
    g.position.set(at[0], at[1], 0);
    this.layer(layer).add(g);
    this.parts.set(id, { id, layer, root: g, materials: [], anchor: new THREE.Vector3(...anchor) });
    return g;
  }

  mesh(id: ComponentId, parent: THREE.Object3D, geo: THREE.BufferGeometry, mat: WatchMaterial, shadow: 'both' | 'cast' | 'receive' | 'none' = 'both'): THREE.Mesh {
    const m = new THREE.Mesh(geo, mat);
    m.castShadow = shadow === 'both' || shadow === 'cast';
    m.receiveShadow = shadow === 'both' || shadow === 'receive';
    m.userData.component = id;
    parent.add(m);
    const part = this.parts.get(id)!;
    if (!part.materials.includes(mat)) part.materials.push(mat);
    return m;
  }
}

const gearBody = (id: keyof typeof GEAR, z: number, thick: number, holes: V2[][], bevel = 0.025) =>
  slab(outline(id), z - thick / 2, z + thick / 2, { holes, bevel });

const pinionBody = (id: keyof typeof GEAR, z0: number, z1: number, bore = 0) =>
  slab(outline(id), z0, z1, { bevel: 0.03, holes: bore ? [circle(bore, 20).reverse()] : [] });

const arborBody = (zTop: number, zBottom: number, r: number, pivot = 0.13): THREE.BufferGeometry =>
  turned(
    [
      [0, zBottom],
      [pivot * 0.8, zBottom],
      [pivot, zBottom + 0.05],
      [pivot, zBottom + 0.42],
      [r, zBottom + 0.5],
      [r, zTop - 0.5],
      [pivot, zTop - 0.42],
      [pivot, zTop - 0.05],
      [pivot * 0.8, zTop],
      [0, zTop],
    ],
    24,
  );

const toV3 = (p: V2, z: number): [number, number, number] => [p[0], p[1], z];

// ---- bridge outlines (dial-view coordinates) --------------------------------

const RB = 17.75;
/** Rim arc plus a flowing inner edge through the given points, with eased rim corners. */
function bridgeOutline(fromDeg: number, toDeg: number, inner: readonly V2[]): V2[] {
  const rim = arc(RB, rad(fromDeg), rad(toDeg), 56);
  const start = rim[0]!;
  const end = rim[rim.length - 1]!;
  const curve = new THREE.CatmullRomCurve3([end, ...inner, start].map((p) => new THREE.Vector3(p[0], p[1], 0)), false, 'centripetal');
  const n = 14 * (inner.length + 1);
  const edge = curve.getPoints(n).map((p): V2 => [p.x, p.y]);
  const corner = (a: V2, c: V2, b: V2): V2[] => {
    const out: V2[] = [];
    for (let i = 0; i <= 8; i++) {
      const t = i / 8;
      const u = 1 - t;
      out.push([u * u * a[0] + 2 * u * t * c[0] + t * t * b[0], u * u * a[1] + 2 * u * t * c[1] + t * t * b[1]]);
    }
    return out;
  };
  // Trim about a millimetre either side of each rim corner and round it.
  const cutE = edge.findIndex((p) => Math.hypot(p[0] - end[0], p[1] - end[1]) > 1);
  let cutS = edge.length - 1;
  while (Math.hypot(edge[cutS]![0] - start[0], edge[cutS]![1] - start[1]) < 1) cutS--;
  let rimS = 0;
  while (Math.hypot(rim[rimS]![0] - start[0], rim[rimS]![1] - start[1]) < 1) rimS++;
  let rimE = rim.length - 1;
  while (Math.hypot(rim[rimE]![0] - end[0], rim[rimE]![1] - end[1]) < 1) rimE--;
  return [...rim.slice(rimS + 1, rimE), ...corner(rim[rimE]!, end, edge[cutE]!), ...edge.slice(cutE + 1, cutS), ...corner(edge[cutS]!, start, rim[rimS]!)];
}

const barrelBridge = bridgeOutline(-14, 127, [
  [-7.4, 11.4],
  [-3.9, 7.9],
  [-2.75, 4.0],
  [-2.5, 0.4],
  [-1.5, -2.3],
  [1.2, -3.15],
  [5.2, -2.5],
  [9.4, -2.9],
  [13.4, -4.4],
]);
const trainBridge = bridgeOutline(130.5, 216, [
  [-11.2, -8.4],
  [-8.6, -6.55],
  [-6.2, -6.1],
  [-4.75, -5.0],
  [-4.15, -2.9],
  [-3.45, -0.4],
  [-3.6, 4.2],
  [-4.75, 8.2],
  [-8.0, 11.9],
]);
const balanceCock = bridgeOutline(-75, -38, [
  [11.2, -8.6],
  [7.4, -7.5],
  [3.4, -8.3],
  [-0.2, -9.2],
  [-2.6, -8.85],
  [-4.6, -9.5],
  [-5.05, -11.2],
  [-3.9, -12.7],
  [-1.8, -12.85],
  [0.6, -12.7],
  [2.4, -14.0],
]);
const cockFoot: V2[] = roundedPolygon([...arc(17.3, rad(-70), rad(-43), 12).map((p) => [p[0], p[1], 0] as [number, number, number]), [9.2, -9.0, 1], [4.9, -10.2, 1.2]], 8);

const PILLARS: V2[] = [
  [-13.9, 8.4],
  [-14.2, -8.3],
  [15.2, 7.9],
  [-6.2, 15.1],
  [15.6, -2.75],
];

const stoneMat = () => M.ruby();

export class Movement {
  private readonly spin = new Map<string, THREE.Object3D>();
  private readonly hairspring = new Ribbon(560, HAIRSPRING.width / 2, Z.hairspring - HAIRSPRING.height / 2, Z.hairspring + HAIRSPRING.height / 2);
  private readonly mainspring = new Ribbon(900, MAINSPRING_PITCH * 0.34, Z.barrelTeeth - 0.16 - MAINSPRING.height, Z.barrelTeeth - 0.16);
  private springWind = -1;
  private springAngle = 0;
  private readonly arborHook: THREE.Object3D;
  private readonly clickPivot: THREE.Object3D;
  private readonly fork: THREE.Object3D;
  private readonly balance: THREE.Object3D;
  private readonly escapement: THREE.Group;
  private lastBalance = NaN;

  constructor(readonly reg: PartRegistry) {
    this.buildPlate();
    this.buildTrain();
    const barrel = this.buildBarrel();
    this.arborHook = barrel.hook;
    this.escapement = new THREE.Group();
    const esc = this.buildEscapement();
    this.fork = esc.fork;
    this.balance = esc.balance;
    this.buildBridges();
    this.clickPivot = this.buildWinding();
    this.buildMotionWorks();
  }

  private rotor(name: string, parent: THREE.Object3D): THREE.Group {
    const g = new THREE.Group();
    parent.add(g);
    this.spin.set(name, g);
    return g;
  }

  private jewels(id: ComponentId, parent: THREE.Object3D, spots: { p: V2; r: number; z: number; flip?: boolean }[]): void {
    const ruby = stoneMat();
    const gold = M.gold();
    for (const s of spots) {
      const g = new THREE.Group();
      g.position.set(s.p[0], s.p[1], s.z);
      if (s.flip) g.rotation.x = Math.PI;
      this.reg.mesh(id, g, jewelRing(s.r, 0.15, 0.16), ruby, 'none');
      this.reg.mesh(id, g, ring(s.r, s.r + 0.2, -0.13, 0.05, 0.05, 36), gold, 'none');
      parent.add(g);
    }
  }

  private buildPlate(): void {
    const { reg } = this;
    const g = reg.add('mainPlate', 'plate', [13.2, -11.2, -0.7]);
    const mat = M.plate();
    const wells = [SHAFT.third, SHAFT.escape, SHAFT.pallet, SHAFT.balance].map((p) => circle(0.62, 24, p).reverse());
    const fourth = circle(0.62, 24, SHAFT.fourth).reverse();
    const centre = circle(0.95, 32).reverse();
    reg.mesh('mainPlate', g, slab(circle(MOVEMENT_RADIUS, 160), Z.plateBottom, Z.plateTop, { bevel: 0.08, holes: [...wells, fourth, centre] }), mat);
    reg.mesh('mainPlate', g, ring(17.5, MOVEMENT_RADIUS, -2.35, Z.plateBottom + 0.02, 0.1, 160), metal({ color: 0x878d96, roughness: 0.24 }));
    const spots = [SHAFT.third, SHAFT.fourth, SHAFT.escape, SHAFT.pallet, SHAFT.balance].map((p) => ({ p, r: 0.46, z: -0.02, flip: true }));
    this.jewels('mainPlate', g, spots);
    this.jewels('mainPlate', g, spots.map((s) => ({ p: s.p, r: s.r, z: Z.plateBottom + 0.04 })));
    // Dial-side screws, purely structural dressing.
    const screws = new THREE.InstancedMesh(screwHead(0.62), M.polished(), 6);
    const at: V2[] = [[13, 8.6], [-12.6, 9.2], [12.4, -9.4], [-13.4, -7.6], [1.5, 15.6], [2.8, -15.2]];
    const o = new THREE.Object3D();
    at.forEach((p, i) => {
      o.position.set(p[0], p[1], 0.01);
      o.rotation.set(Math.PI, 0, i * 1.1);
      o.updateMatrix();
      screws.setMatrixAt(i, o.matrix);
    });
    screws.userData.component = 'mainPlate';
    g.add(screws);
  }

  private buildTrain(): void {
    const { reg } = this;
    // Centre wheel and pinion.
    {
      const g = reg.add('centreWheel', 'train', [3.4, -3.6, Z.centreWheel]);
      const r = this.rotor('centre', g);
      reg.mesh('centreWheel', r, gearBody('centre', Z.centreWheel, 0.24, spokeWindows(1.5, 4.95, 5, 0.75)), M.brass());
      const steel = M.polished();
      const pin = pinionBody('centrePinion', -1.2, -2.0);
      pin.rotateZ(PHASE.centrePinion);
      reg.mesh('centreWheel', r, merge(pin, arborBody(-0.1, -4.05, 0.42, 0.24), ring(0, 0.95, -1.18, -1.08, 0.03, 40)), steel);
    }
    // Third wheel and pinion.
    {
      const g = reg.add('thirdWheel', 'train', toV3(add(SHAFT.third, polar(4.75, rad(129))), Z.thirdWheel + 0.11), SHAFT.third);
      const r = this.rotor('third', g);
      reg.mesh('thirdWheel', r, gearBody('third', Z.thirdWheel, 0.22, spokeWindows(1.15, 4.3, 5, 0.62)), M.brass());
      const pin = pinionBody('thirdPinion', -0.78, -1.5);
      pin.rotateZ(PHASE.thirdPinion);
      reg.mesh('thirdWheel', r, merge(pin, arborBody(-0.12, -3.95, 0.3), ring(0, 0.78, -2.98, -2.86, 0.03, 32)), M.polished());
    }
    // Fourth wheel: its arbor also carries the small seconds hand.
    {
      const g = reg.add('fourthWheel', 'train', toV3(add(SHAFT.fourth, polar(4.1, rad(206))), Z.fourthWheel + 0.1), SHAFT.fourth);
      const r = this.rotor('fourth', g);
      reg.mesh('fourthWheel', r, gearBody('fourth', Z.fourthWheel, 0.2, spokeWindows(1.0, 3.75, 5, 0.55)), M.brassSun());
      const pin = pinionBody('fourthPinion', -2.62, -3.42);
      pin.rotateZ(PHASE.fourthPinion);
      reg.mesh('fourthWheel', r, merge(pin, arborBody(2.1, -3.95, 0.26), ring(0, 0.7, -2.5, -2.38, 0.03, 32)), M.polished());
    }
    // Escape wheel and pinion.
    {
      const g = reg.add('escapeWheel', 'train', toV3(add(SHAFT.escape, polar(1.78, rad(228))), Z.escapeWheel + 0.12), SHAFT.escape);
      const r = this.rotor('escape', g);
      const steel = metal({ color: 0xd5d8dd, roughness: 0.2, finish: 'circular', freq: 12, strength: 0.08, anisotropy: 0.4, edgeRoughness: 0.1 });
      reg.mesh('escapeWheel', r, slab(escapeWheelOutline, Z.escapeWheel - 0.12, Z.escapeWheel + 0.12, { holes: spokeWindows(0.62, 1.58, 4, 0.34, 0.2), bevel: 0.022 }), steel);
      const pin = pinionBody('escapePinion', -2.0, -2.62);
      pin.rotateZ(PHASE.escapePinion - ESCAPEMENT_WHEEL_ZERO);
      reg.mesh('escapeWheel', r, merge(pin, arborBody(-0.12, -3.95, 0.2, 0.1), ring(0, 0.42, -1.74, -1.6, 0.03, 28)), M.polished());
    }
  }

  private buildBarrel(): { hook: THREE.Object3D } {
    const { reg } = this;
    const at = SHAFT.barrel;
    const g = reg.add('barrel', 'train', [at[0] + 4.6, at[1] + 5.6, -1.6], at);
    const drum = this.rotor('barrel', g);
    const brass = M.brassSun();
    reg.mesh('barrel', drum, slab(outline('barrel'), Z.barrelTeeth - 0.2, Z.barrelTeeth + 0.2, { bevel: 0.03, holes: [circle(1.05, 40).reverse()] }), brass);
    reg.mesh('barrel', drum, merge(ring(7.2, 7.58, Z.barrelTop, Z.barrelTeeth, 0.05, 144), turned([[4.4, -1.321], [4.5, -1.28], [7.0, -1.28], [7.1, -1.321]], 120)), M.gold());

    // Drum cover, on the movement side. A layer of its own so the spring can be shown.
    const cg = reg.add('barrelCover', 'barrelCover', [at[0] - 4.6, at[1] + 4.4, Z.barrelTop], at);
    const cover = this.rotor('barrelCover', cg);
    reg.mesh('barrelCover', cover, ring(1.2, 7.5, Z.barrelTop - 0.16, Z.barrelTop - 0.01, 0.05, 144), M.brassSun());

    // Mainspring: outer end on the drum, inner end on the arbor.
    const sg = reg.add('mainspring', 'train', [at[0] - 3.4, at[1] - 3.2, Z.barrelTop], at);
    const spring = this.rotor('mainspring', sg);
    const springMat = metal({ color: 0xa9b7c9, roughness: 0.22, env: 1.25 });
    reg.mesh('mainspring', spring, this.mainspring.geometry, springMat, 'receive');

    // Arbor: turned by the ratchet, independent of the drum.
    const ag = reg.add('arbor', 'train', [at[0], at[1], -3.4], at);
    const arbor = this.rotor('arbor', ag);
    const steel = M.polished();
    reg.mesh(
      'arbor',
      arbor,
      merge(
        turned([[0, -3.3], [0.95, -3.3], [1.0, -3.25], [1.0, -2.9], [MAINSPRING.arbor - 0.12, -2.86], [MAINSPRING.arbor - 0.12, -1.72], [0.95, -1.68], [0.95, -0.95], [0.55, -0.9], [0.55, -0.1], [0, -0.1]], 48),
        slab([[0.62, 0.62], [-0.62, 0.62], [-0.62, -0.62], [0.62, -0.62]], -4.46, -3.28, { bevel: 0.05 }),
      ),
      steel,
    );
    const hook = new THREE.Group();
    ag.add(hook);
    reg.mesh('arbor', hook, slab(roundedPolygon([[MAINSPRING.arbor - 0.4, -0.34, 0.1], [MAINSPRING.arbor + 0.1, -0.22, 0.1], [MAINSPRING.arbor + 0.1, 0.2, 0.08], [MAINSPRING.arbor - 0.4, 0.34, 0.1]], 3), -2.5, -2.0), steel, 'none');
    return { hook };
  }

  private buildEscapement(): { fork: THREE.Object3D; balance: THREE.Object3D } {
    const { reg } = this;
    const layer = reg.layer('regulator');
    // Everything below uses the escapement's local frame, then is placed once.
    this.escapement.position.set(SHAFT.escape[0], SHAFT.escape[1], 0);
    this.escapement.rotation.z = ESCAPEMENT_LINE - Math.PI / 2;
    layer.add(this.escapement);

    const anchorOf = (p: V2, z: number): [number, number, number] => {
      const w = add(SHAFT.escape, rotLocal(p));
      return [w[0], w[1], z];
    };
    const into = (id: ComponentId, anchor: [number, number, number], at: V2) => {
      const g = reg.add(id, 'regulator', anchor);
      this.escapement.add(g);
      g.position.set(at[0], at[1], 0);
      return g;
    };

    const z0 = Z.escapeWheel - 0.14;
    const z1 = Z.escapeWheel + 0.14;
    const P = ESC.palletPivot;
    const B = ESC.balancePivot;

    const forkGroup = into('palletFork', anchorOf([0, P[1] + 1.4], z1), P);
    const steel = metal({ color: 0xbfc4cc, roughness: 0.24, finish: 'linear', angle: Math.PI / 2, freq: 12, strength: 0.1, anisotropy: 0.35, edgeRoughness: 0.1 });
    reg.mesh(
      'palletFork',
      forkGroup,
      merge(
        slab(forkOutline, z0, z1, { bevel: 0.04 }),
        arborBody(-0.12, -2.35, 0.2, 0.1),
        ring(0, 0.3, z1, z1 + 0.06, 0.03, 28),
      ),
      steel,
    );
    const stones = into('palletJewels', anchorOf(add(P, STONES.exit.lock), z1), P);
    const ruby = stoneMat();
    for (const side of ['entry', 'exit'] as const) {
      const o = [...STONES[side].outline];
      if (signedArea(o) < 0) o.reverse();
      const m = reg.mesh('palletJewels', stones, slab(o, z0 - 0.02, z1 + 0.02, { bevel: 0.015 }), ruby, 'cast');
      m.userData.side = side;
    }

    const pins = into('bankingPins', anchorOf(BANKING_PINS[0]!.centre, z1), [0, 0]);
    reg.mesh('bankingPins', pins, merge(...BANKING_PINS.map((p) => moved(ring(0, p.radius, -0.6, -1.75, 0.03, 24), p.centre[0], p.centre[1]))), M.polished(), 'cast');

    const balGroup = into('balance', toV3(add(SHAFT.balance, polar(4.93, rad(300))), Z.balanceRim), B);
    const gold = metal({ color: 0xe0b266, roughness: 0.24, finish: 'circular', freq: 8, strength: 0.08, anisotropy: 0.45, edgeRoughness: 0.14 });
    const rimZ0 = Z.balanceRim - 0.24;
    const rimZ1 = Z.balanceRim + 0.24;
    const spokes: THREE.BufferGeometry[] = [];
    for (let i = 0; i < 3; i++) {
      const s = slab(roundedPolygon([[0.2, -0.36, 0.1], [2.2, -0.24, 0.8], [4.7, -0.34, 0.1], [4.7, 0.34, 0.1], [2.2, 0.24, 0.8], [0.2, 0.36, 0.1]], 5), Z.balanceRim - 0.09, Z.balanceRim + 0.09, { bevel: 0.03 });
      s.rotateZ((i / 3) * TAU + rad(90));
      spokes.push(s);
    }
    reg.mesh('balance', balGroup, merge(ring(4.62, 5.25, rimZ0, rimZ1, 0.07, 144), ring(0.16, 0.8, Z.balanceRim - 0.11, Z.balanceRim + 0.11, 0.03, 40), ...spokes), gold);
    reg.mesh('balance', balGroup, arborBody(-0.12, -3.98, 0.24, 0.09), M.polished());
    // Poising screws break the rim's symmetry so that rotation is visible.
    const weights = [30, 90, 150, 210, 270, 330].map((d) => {
      const g = ring(0, 0.26, 0, 0.34, 0.05, 20);
      g.rotateY(Math.PI / 2);
      const p = polar(5.2, rad(d));
      g.rotateZ(rad(d));
      return moved(g, p[0], p[1], Z.balanceRim);
    });
    reg.mesh('balance', balGroup, merge(...weights), M.gold(), 'cast');

    const roller = into('roller', anchorOf([0, B[1] - ESC.jewelRadius], z1), B);
    reg.mesh('roller', roller, ring(0.2, ESC.rollerRadius, Z.roller - 0.1, Z.roller + 0.1, 0.035, 64), M.steelSun());
    reg.mesh('roller', roller, slab(jewelOutline, Z.roller + 0.05, z1 + 0.1, { bevel: 0.02 }), stoneMat(), 'cast');

    const hs = into('hairspring', anchorOf(add(B, hairspringPoint(1, 0, STUD_ANGLE)), Z.hairspring), B);
    reg.mesh('hairspring', hs, this.hairspring.geometry, metal({ color: 0x4d86d8, roughness: 0.2, env: 1.6 }), 'none');
    // Fixed stud (carried by the cock in a real watch) and the collet that turns with the staff.
    const stud = hairspringPoint(1, 0, STUD_ANGLE);
    reg.mesh('hairspring', hs, moved(ring(0, 0.24, Z.hairspring - 0.4, Z.hairspring + 0.2, 0.04, 24), stud[0] * 1.02, stud[1] * 1.02), M.polished(), 'none');
    const collet = new THREE.Group();
    hs.add(collet);
    this.spin.set('collet', collet);
    reg.mesh('hairspring', collet, ring(0.2, HAIRSPRING.inner - 0.02, Z.hairspring - 0.16, Z.hairspring + 0.16, 0.04, 36), M.gold(), 'none');

    this.spin.set('stones', stones);
    this.spin.set('roller', roller);
    return { fork: forkGroup, balance: balGroup };
  }

  private buildBridges(): void {
    const { reg } = this;
    const b = 0.14;
    const bb = reg.add('barrelBridge', 'bridges', [8.6, 13.2, Z.bridgeTop]);
    const notch = roundedPolygon([[8.5, -1.45, 0.3], [12.85, -1.45, 0.3], [12.85, 1.45, 0.3], [8.5, 1.45, 0.3]], 4).reverse();
    reg.mesh('barrelBridge', bb, slab(barrelBridge, Z.bridgeBottom, Z.bridgeTop, { bevel: b, holes: [circle(1.25, 40, SHAFT.barrel).reverse(), circle(0.6, 24).reverse(), notch] }), M.bridge(rad(28)));
    const tb = reg.add('trainBridge', 'bridges', [-12.6, 5.2, Z.bridgeTop]);
    reg.mesh('trainBridge', tb, slab(trainBridge, Z.bridgeBottom, Z.bridgeTop, { bevel: b, holes: [SHAFT.third, SHAFT.fourth, SHAFT.escape].map((p) => circle(0.6, 24, p).reverse()) }), M.bridge(rad(28)));
    const cb = reg.add('balanceBridge', 'bridges', [8.4, -12.2, Z.bridgeTop]);
    reg.mesh('balanceBridge', cb, slab(balanceCock, Z.bridgeBottom, Z.bridgeTop, { bevel: b, holes: [circle(0.78, 30, SHAFT.balance).reverse()] }), M.bridge(rad(28)));
    reg.mesh('balanceBridge', cb, slab(cockFoot, Z.plateBottom, Z.bridgeBottom + 0.02, { bevel: 0.05 }), M.plate());

    this.jewels('barrelBridge', bb, [{ p: SHAFT.centre, r: 0.46, z: Z.bridgeTop + 0.03 }]);
    this.jewels('trainBridge', tb, [SHAFT.third, SHAFT.fourth, SHAFT.escape].map((p) => ({ p, r: 0.44, z: Z.bridgeTop + 0.03 })));
    this.jewels('balanceBridge', cb, [{ p: SHAFT.balance, r: 0.58, z: Z.bridgeTop + 0.03 }]);

    // Pallet bridge: between fork and balance rim, across the line of centres.
    const across = ESCAPEMENT_LINE + Math.PI / 2;
    const pb = reg.add('palletBridge', 'bridges', toV3(add(SHAFT.pallet, polar(3.3, across)), -1.9), SHAFT.pallet);
    const bar = slab(roundedPolygon([[-3.6, -0.7, 0.6], [-1.1, -0.45, 0.8], [1.1, -0.45, 0.8], [3.6, -0.7, 0.6], [3.6, 0.7, 0.6], [1.1, 0.5, 0.8], [-1.1, 0.5, 0.8], [-3.6, 0.7, 0.6]], 5), -2.22, -1.88, { bevel: 0.06, holes: [circle(0.42, 22).reverse()] });
    bar.rotateZ(across);
    reg.mesh('palletBridge', pb, bar, M.steelLinear(across));
    this.jewels('palletBridge', pb, [{ p: [0, 0], r: 0.32, z: -2.18 }]);

    const pillarMat = M.polished();
    const pillarGeo = merge(...PILLARS.map((p) => moved(ring(0, 0.95, Z.plateBottom, Z.bridgeBottom + 0.02, 0.05, 32), p[0], p[1])));
    reg.mesh('barrelBridge', bb, pillarGeo, pillarMat);

    // Bridge screws: blued, recessed in polished sinks.
    const spots: { p: V2; r: number; z: number; a: number }[] = [
      ...PILLARS.map((p, i) => ({ p, r: 0.78, z: Z.bridgeTop, a: 0.5 + i * 1.3 })),
      { p: [8.7, -11.1], r: 0.85, z: Z.bridgeTop, a: 0.9 },
      { p: add(SHAFT.pallet, polar(2.95, across)), r: 0.36, z: -2.22, a: 0.2 },
      { p: add(SHAFT.pallet, polar(-2.95, across)), r: 0.36, z: -2.22, a: 1.2 },
    ];
    const heads = new THREE.InstancedMesh(screwHead(1, 0.2), M.blued(), spots.length);
    const o = new THREE.Object3D();
    spots.forEach((s, i) => {
      o.position.set(s.p[0], s.p[1], s.z + 0.02);
      o.rotation.set(0, 0, s.a);
      o.scale.set(s.r, s.r, 1);
      o.updateMatrix();
      heads.setMatrixAt(i, o.matrix);
    });
    heads.userData.component = 'barrelBridge';
    reg.layer('bridges').add(heads);
    const sinks = merge(...spots.slice(0, 6).map((s) => moved(ring(s.r + 0.04, s.r + 0.26, Z.bridgeTop - 0.02, Z.bridgeTop + 0.04, 0.02, 36), s.p[0], s.p[1])));
    const sm = new THREE.Mesh(sinks, M.polished());
    reg.layer('bridges').add(sm);
  }

  private buildWinding(): THREE.Object3D {
    const { reg } = this;
    const zt = -4.48;
    const zb = -4.18;
    {
      const g = reg.add('ratchet', 'winding', [SHAFT.barrel[0] - 3.0, SHAFT.barrel[1] - 3.2, zt], SHAFT.barrel);
      const r = this.rotor('ratchet', g);
      reg.mesh('ratchet', r, slab(outline('ratchet'), zb, zt, { bevel: 0.05 }), M.steelSun());
      reg.mesh('ratchet', r, moved(screwHead(1.25, 0.2), 0, 0, zt + 0.02), M.blued());
    }
    {
      const g = reg.add('crownWheel', 'winding', [SHAFT.crownWheel[0] + 1.4, SHAFT.crownWheel[1] + 1.8, zt], SHAFT.crownWheel);
      const r = this.rotor('crownWheel', g);
      reg.mesh('crownWheel', r, slab(outline('crownWheel'), zb, zt, { bevel: 0.05, holes: [circle(1.5, 48).reverse()] }), M.steelSun());
      const core = new THREE.Group();
      g.add(core);
      reg.mesh('crownWheel', core, ring(0, 1.44, zb, zt - 0.04, 0.06, 48), M.polished());
      for (const s of [1, -1]) reg.mesh('crownWheel', core, moved(screwHead(0.42, 0.14), s * 0.72, 0, zt - 0.02), M.blued());
    }
    // Click: engages the ratchet so that the spring cannot drive it backwards.
    const c = reg.add('click', 'winding', toV3(add(SHAFT.barrel, polar(7.4, CLICK.pivotAngle)), zt), add(SHAFT.barrel, polar(CLICK.pivotRadius, CLICK.pivotAngle)));
    const pivot = new THREE.Group();
    c.add(pivot);
    const tip = toLocal(polar(CLICK.tipRadius, CLICK.tipAngle), polar(CLICK.pivotRadius, CLICK.pivotAngle));
    const dirA = Math.atan2(tip[1], tip[0]);
    const L = Math.hypot(tip[0], tip[1]);
    const body = slab(roundedPolygon([[-0.95, -0.75, 0.6], [0.8, -0.72, 0.5], [L - 0.5, -0.36, 0.4], [L, 0.0, 0.03], [L - 0.55, 0.42, 0.3], [0.8, 0.75, 0.6], [-0.95, 0.75, 0.6]], 5), zb, zt + 0.02, { bevel: 0.05 });
    body.rotateZ(dirA);
    reg.mesh('click', pivot, body, M.steelLinear(dirA));
    reg.mesh('click', c, moved(screwHead(0.55, 0.16), 0, 0, zt + 0.03), M.blued());
    // Click spring: a bent wire pressing the click towards the teeth.
    const wire = new THREE.CatmullRomCurve3([
      new THREE.Vector3(...springPt(8.35, CLICK.pivotAngle - 0.02)),
      new THREE.Vector3(...springPt(8.55, CLICK.pivotAngle + 0.12)),
      new THREE.Vector3(...springPt(8.15, CLICK.pivotAngle + 0.3)),
      new THREE.Vector3(...springPt(7.25, CLICK.tipAngle + 0.02)),
    ]);
    reg.mesh('click', c, new THREE.TubeGeometry(wire, 28, 0.1, 8).translate(0, 0, (zb + zt) / 2) as THREE.BufferGeometry, M.polished());

    // Stem and its pinions, along x. Built along z and turned once.
    const stem = reg.add('windingPinion', 'winding', [SHAFT.crownWheel[0] - 1, -1.1, Z.stem]);
    const sr = this.rotor('stem', stem);
    sr.position.set(0, 0, Z.stem);
    const alongX = (g: THREE.BufferGeometry) => g.rotateY(Math.PI / 2);
    const toothed = (teeth: number, r: number, x0: number, x1: number) => {
      const pts: V2[] = [];
      for (let i = 0; i < teeth; i++) {
        const a = (i / teeth) * TAU;
        const w = TAU / teeth;
        pts.push(polar(r * 0.8, a - w * 0.36), polar(r, a - w * 0.17), polar(r, a + w * 0.17), polar(r * 0.8, a + w * 0.36));
      }
      return alongX(slab(pts, x0, x1, { bevel: 0.06 }));
    };
    const px = SHAFT.crownWheel[0];
    reg.mesh(
      'windingPinion',
      sr,
      merge(
        toothed(WINDING_TEETH.pinion, 1.12, px - 0.62, px + 0.62),
        alongX(ring(0, 0.74, px - 1.1, px - 0.6, 0.05, 32)),
        toothed(WINDING_TEETH.pinion, 1.0, px - 2.3, px - 1.5),
        alongX(ring(0, 0.62, px - 2.7, px - 1.4, 0.05, 32)),
        alongX(ring(0, 1.0, px - 3.1, px - 2.65, 0.06, 32)),
      ),
      M.steel(),
    );
    reg.mesh('windingPinion', sr, alongX(turned([[0, 7.2], [0.28, 7.2], [0.32, 7.3], [0.32, 8.2], [0.44, 8.3], [0.44, 13.2], [0.5, 13.4], [0.5, 17.2], [0.42, 17.4], [0.42, 21.4], [0, 21.4]], 24)), M.polished());
    return pivot;
  }

  private buildMotionWorks(): void {
    const { reg } = this;
    const c = reg.add('cannonPinion', 'motion', [0.6, 0.6, 1.2]);
    const r = this.rotor('cannon', c);
    reg.mesh('cannonPinion', r, merge(pinionBody('cannon', 0.14, 0.66), turned([[0.26, 0.6], [0.52, 0.6], [0.52, 2.62], [0.46, 2.7], [0.26, 2.7]], 32)), M.polished());

    const mw = reg.add('minuteWheel', 'motion', toV3(add(SHAFT.minuteWheel, [1.2, -1.2]), Z.minuteWheel), SHAFT.minuteWheel);
    const r2 = this.rotor('minuteWheel', mw);
    const body = gearBody('minuteWheel', Z.minuteWheel, 0.24, spokeWindows(0.72, 1.72, 4, 0.38, 0.2));
    body.rotateZ(PHASE.minuteWheel);
    reg.mesh('minuteWheel', r2, body, M.brass());
    reg.mesh('minuteWheel', r2, merge(pinionBody('minutePinion', 0.56, 1.14), arborBody(1.28, 0.0, 0.2, 0.15)), M.polished());

    const hw = reg.add('hourWheel', 'motion', toV3(polar(1.9, rad(300)), Z.hourWheel + 0.12));
    const r3 = this.rotor('hourWheel', hw);
    const hb = gearBody('hourWheel', Z.hourWheel, 0.24, [circle(0.58, 24).reverse()]);
    hb.rotateZ(PHASE.hourWheel);
    reg.mesh('hourWheel', r3, hb, M.brassSun());
    reg.mesh('hourWheel', r3, turned([[0.56, 0.9], [0.86, 0.9], [0.86, 2.3], [0.8, 2.36], [0.56, 2.36]], 36), M.gold());
  }

  // ---- state to pose ---------------------------------------------------------

  /** Every angle comes from the snapshot; `wind` and `arborTurns` may be eased for display. */
  pose(s: Snapshot, wind: number, arborTurns: number): void {
    const t = trainAngles(s.q);
    const set = (k: string, a: number) => {
      this.spin.get(k)!.rotation.z = a;
    };
    const drum = toMath(t.barrel);
    set('barrel', drum);
    set('barrelCover', drum);
    set('centre', toMath(t.centre));
    set('third', toMath(t.third));
    set('fourth', toMath(t.fourth));
    set('cannon', toMath(t.centre));
    set('minuteWheel', toMath(t.minuteWheel));
    set('hourWheel', toMath(t.hourWheel));

    const e = escapementPose(s);
    set('escape', e.wheel + this.escapement.rotation.z);
    this.fork.rotation.z = e.fork;
    set('stones', e.fork);
    this.balance.rotation.z = e.balance;
    set('roller', e.balance);
    set('collet', e.balance);
    if (e.balance !== this.lastBalance) {
      this.lastBalance = e.balance;
      const n = 560;
      this.hairspring.update((i) => hairspringPoint(i / n, e.balance, STUD_ANGLE));
    }

    // Winding works: the arbor turns with the ratchet only; the click holds it otherwise.
    const ratchet = arborTurns * TAU;
    set('arbor', ratchet);
    set('ratchet', ratchet);
    const crownWheelA = (-ratchet * WINDING_TEETH.ratchet) / WINDING_TEETH.crown;
    set('crownWheel', crownWheelA + PHASE.crownWheel);
    const stemA = (crownWheelA * WINDING_TEETH.crown) / WINDING_TEETH.pinion;
    this.spin.get('stem')!.rotation.x = stemA;
    this.stemAngle = stemA;
    this.clickPivot.rotation.z = clickLift(ratchet);

    if (Math.abs(wind - this.springWind) > 2e-4) {
      this.springWind = wind;
      const shape = mainspringShape(wind, 900);
      this.mainspring.update((i) => shape.points[i]!);
      this.springAngle = shape.totalAngle;
    }
    set('mainspring', drum);
    this.arborHook.rotation.z = drum + this.springAngle;
  }

  /** Stem rotation in radians, shared with the external crown. */
  stemAngle = 0;

  /** Inner end of the mainspring relative to its arbor, for the consistency test. */
  get springInnerAngle(): number {
    return this.arborHook.rotation.z;
  }
}

const STUD_ANGLE = rad(-55);
/** Escape outline has its toe on local angle 0; the pose supplies the full angle. */
const ESCAPEMENT_WHEEL_ZERO = rad(60) + (ESCAPEMENT_LINE - Math.PI / 2) + rad(12);

const CLICK = { pivotAngle: rad(112), pivotRadius: 7.55, tipAngle: rad(137), tipRadius: 5.86 } as const;

const springPt = (r: number, a: number): [number, number, number] => {
  const p = polar(r, a);
  const c = polar(CLICK.pivotRadius, CLICK.pivotAngle);
  return [p[0] - c[0], p[1] - c[1], 0];
};

const toLocal = (p: V2, origin: V2): V2 => [p[0] - origin[0], p[1] - origin[1]];

/** Click rides over each passing tooth, always at or above the tooth profile. */
function clickLift(ratchet: number): number {
  const teeth = WINDING_TEETH.ratchet;
  const f = (((CLICK.tipAngle - ratchet) * teeth) / TAU) % 1;
  const x = Math.abs(((f + 1) % 1) - 0); // tooth centred on 0 / 1
  const d = Math.min(x, 1 - x); // 0 on a tooth, 0.5 in a gap
  const height = THREE.MathUtils.smoothstep(0.5 - d, 0.08, 0.36);
  const depth = pitchRadius(teeth, GEAR.ratchet.module) + 0.17 - CLICK.tipRadius;
  return (-height * depth) / 3.0;
}

function rotLocal(p: V2): V2 {
  const a = ESCAPEMENT_LINE - Math.PI / 2;
  return [p[0] * Math.cos(a) - p[1] * Math.sin(a), p[0] * Math.sin(a) + p[1] * Math.cos(a)];
}

function signedArea(p: readonly V2[]): number {
  let a = 0;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) a += p[j]![0] * p[i]![1] - p[i]![0] * p[j]![1];
  return a / 2;
}

/** World position (movement frame) of a point given in the escapement's local frame. */
export const escapementToWorld = (p: V2): V2 => add(SHAFT.escape, rotLocal(p));
