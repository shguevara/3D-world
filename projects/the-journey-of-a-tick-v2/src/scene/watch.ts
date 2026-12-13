import * as THREE from 'three';
import { handAngles } from '../core/kinematics';
import { toMath, Z } from '../geometry/layout';
import { arc, lerp, polar, rad, TAU, type V2 } from '../geometry/vec';
import { circle, merge, moved, ring, slab, turned } from './kit';
import { M, metal, studioRotation, type WatchMaterial } from './materials';
import type { PartRegistry } from './movement';

/** Original case, dial, hands, crown and strap. No manufacturer branding or copied design. */

const SUB: V2 = [-9.5, 0];
const SUB_R = 5.0;
const DIAL_R = 18.1;
/** Shared with the relief texture, so that print and engraving line up. */
export const DIAL_SHAPE = { radius: DIAL_R, sub: SUB, subRadius: SUB_R };
const INK = '#04060b';
const SERIF = '"Source Serif 4 Variable", "Source Serif 4", Georgia, serif';

function dialTexture(size: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  // CPU-backed on purpose: some drivers upload GPU-backed canvases as black.
  const g = c.getContext('2d', { willReadFrequently: true })!;
  const k = size / (2 * DIAL_R);
  g.translate(size / 2, size / 2);
  g.scale(k, k);
  g.fillStyle = '#e2dfdb';
  g.fillRect(-DIAL_R, -DIAL_R, 2 * DIAL_R, 2 * DIAL_R);
  const wash = (p: V2, r0: number, r1: number, stops: [number, string][]) => {
    const grad = g.createRadialGradient(p[0], p[1], r0, p[0], p[1], r1);
    for (const [at, c] of stops) grad.addColorStop(at, c);
    g.fillStyle = grad;
    g.beginPath();
    g.arc(p[0], p[1], r1, 0, TAU);
    g.fill();
  };
  // Lacquer is a touch paler in the middle and gathers colour towards the rim, where the bezel also shades it.
  wash([0, 0], 4, DIAL_R, [[0, 'rgba(250,248,244,0.45)'], [0.62, 'rgba(236,230,220,0.16)'], [0.9, 'rgba(140,118,92,0.13)'], [0.975, 'rgba(70,54,38,0.42)'], [1, 'rgba(28,21,15,0.78)']]);
  // The small seconds sit lower: their wall keeps some light out.
  wash([SUB[0], -SUB[1]], 3.4, SUB_R + 0.05, [[0, 'rgba(120,92,58,0)'], [0.72, 'rgba(105,86,64,0.10)'], [1, 'rgba(52,36,20,0.5)']]);

  g.strokeStyle = INK;
  g.fillStyle = INK;
  const strokeRing = (r: number, w: number, p: V2 = [0, 0]) => {
    g.lineWidth = w;
    g.beginPath();
    g.arc(p[0], p[1], r, 0, TAU);
    g.stroke();
  };
  const tick = (a: number, r0: number, r1: number, w: number, p: V2 = [0, 0]) => {
    g.lineWidth = w;
    g.beginPath();
    g.moveTo(p[0] + r0 * Math.sin(a), p[1] - r0 * Math.cos(a));
    g.lineTo(p[0] + r1 * Math.sin(a), p[1] - r1 * Math.cos(a));
    g.stroke();
  };
  // Railway minute track.
  strokeRing(17.15, 0.085);
  strokeRing(16.2, 0.085);
  for (let i = 0; i < 60; i++) {
    const five = i % 5 === 0;
    tick((i / 60) * TAU, five ? 15.8 : 16.2, 17.15, five ? 0.34 : 0.12);
  }
  // Hour numerals; 9 gives way to the small seconds.
  g.textAlign = 'left';
  g.textBaseline = 'alphabetic';
  // Text is set in real pixels so the font's display optical size is used.
  const text = (label: string, x: number, y: number, mm: number, style: string) => {
    g.save();
    g.translate(x, y);
    g.scale(1 / k, 1 / k);
    g.font = `${style} ${mm * k}px ${SERIF}`;
    const m = g.measureText(label);
    g.fillText(label, (m.actualBoundingBoxLeft - m.actualBoundingBoxRight) / 2, (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2);
    g.restore();
  };
  for (let h = 1; h <= 12; h++) {
    if (h === 9) continue;
    const a = (h / 12) * TAU;
    const r = h === 12 || h === 6 ? 13.35 : h === 10 || h === 8 ? 13.5 : 13.4;
    text(String(h), r * Math.sin(a), -r * Math.cos(a), 4.5, '640');
  }
  // Small seconds scale.
  const p: V2 = [SUB[0], -SUB[1]];
  strokeRing(4.55, 0.06, p);
  strokeRing(4.05, 0.045, p);
  for (let i = 0; i < 60; i++) {
    const five = i % 5 === 0;
    tick((i / 60) * TAU, five ? 3.85 : 4.05, 4.55, five ? 0.17 : 0.08, p);
  }
  for (const [t, label] of [[0, '60'], [15, '15'], [30, '30'], [45, '45']] as const) {
    const a = (t / 60) * TAU;
    const r = t % 30 === 0 ? 3.2 : 2.9;
    text(label, p[0] + r * Math.sin(a), p[1] - r * Math.cos(a), 1.42, '620');
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/** Faceted hand: ridge along the middle, falling to both edges. `profile` is [y, halfWidth]. */
function facetedHand(stations: readonly V2[], ridge: number): THREE.BufferGeometry {
  // Resample smoothly, then give each half one steady cross-slope so it reflects as a clean facet.
  const curve = new THREE.CatmullRomCurve3(stations.map(([y, w]) => new THREE.Vector3(w, y, 0)), false, 'centripetal');
  const profile = curve.getSpacedPoints(56).map((p): V2 => [p.y, Math.max(0.015, p.x)]);
  const pos: number[] = [];
  const tri = (a: number[], b: number[], c: number[]) => pos.push(...a, ...b, ...c);
  for (let i = 0; i < profile.length - 1; i++) {
    const [y0, w0] = profile[i]!;
    const [y1, w1] = profile[i + 1]!;
    const h0 = w0 * ridge;
    const h1 = w1 * ridge;
    const L0 = [-w0, y0, 0];
    const L1 = [-w1, y1, 0];
    const R0 = [w0, y0, 0];
    const R1 = [w1, y1, 0];
    const C0 = [0, y0, h0];
    const C1 = [0, y1, h1];
    tri(C0, C1, L0);
    tri(L0, C1, L1);
    tri(C0, R0, C1);
    tri(R0, R1, C1);
    // Thin side walls and back.
    const b = -0.09;
    tri(L0, L1, [-w1, y1, b]);
    tri(L0, [-w1, y1, b], [-w0, y0, b]);
    tri(R0, [w1, y1, b], R1);
    tri(R0, [w0, y0, b], [w1, y1, b]);
    tri([-w0, y0, b], [-w1, y1, b], [w0, y0, b]);
    tri([w0, y0, b], [-w1, y1, b], [w1, y1, b]);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return smoothByAngle(g, 14);
}

/** Cross-section swept along stations: each station gives a ring of points. Flat or smooth by duplication. */
function loft(stations: readonly THREE.Vector3[][], creaseDeg = 30): THREE.BufferGeometry {
  const rows = stations.length;
  const cols = stations[0]!.length;
  const pos: number[] = [];
  for (let i = 0; i < rows - 1; i++) {
    for (let j = 0; j < cols; j++) {
      const a = stations[i]![j]!;
      const b = stations[i]![(j + 1) % cols]!;
      const c = stations[i + 1]![j]!;
      const d = stations[i + 1]![(j + 1) % cols]!;
      pos.push(...a.toArray(), ...b.toArray(), ...c.toArray(), ...b.toArray(), ...d.toArray(), ...c.toArray());
    }
  }
  for (const [row, flip] of [[0, true], [rows - 1, false]] as const) {
    const s = stations[row]!;
    const m = s.reduce((acc, v) => acc.add(v), new THREE.Vector3()).multiplyScalar(1 / cols);
    for (let j = 0; j < cols; j++) {
      const a = s[j]!;
      const b = s[(j + 1) % cols]!;
      if (flip) pos.push(...m.toArray(), ...b.toArray(), ...a.toArray());
      else pos.push(...m.toArray(), ...a.toArray(), ...b.toArray());
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return smoothByAngle(g, creaseDeg);
}

/** Average face normals of coincident vertices that meet below the crease angle. */
function smoothByAngle(g: THREE.BufferGeometry, creaseDeg: number): THREE.BufferGeometry {
  const p = g.attributes.position!;
  const n = g.attributes.normal!;
  const limit = Math.cos(rad(creaseDeg));
  const map = new Map<string, number[]>();
  for (let i = 0; i < p.count; i++) {
    const key = `${Math.round(p.getX(i) * 500)},${Math.round(p.getY(i) * 500)},${Math.round(p.getZ(i) * 500)}`;
    const list = map.get(key);
    if (list) list.push(i);
    else map.set(key, [i]);
  }
  const src = new Float32Array(n.array as Float32Array);
  const out = new THREE.Vector3();
  for (const list of map.values()) {
    for (const i of list) {
      const nx = src[i * 3]!;
      const ny = src[i * 3 + 1]!;
      const nz = src[i * 3 + 2]!;
      out.set(0, 0, 0);
      for (const j of list) {
        const x = src[j * 3]!;
        const y = src[j * 3 + 1]!;
        const z = src[j * 3 + 2]!;
        if (nx * x + ny * y + nz * z >= limit) out.add(new THREE.Vector3(x, y, z));
      }
      out.normalize();
      n.setXYZ(i, out.x, out.y, out.z);
    }
  }
  return g;
}

export class Watch {
  private readonly hour: THREE.Object3D;
  private readonly minute: THREE.Object3D;
  private readonly second: THREE.Object3D;
  private readonly crown: THREE.Object3D;

  constructor(reg: PartRegistry, textureSize: number) {
    // ---- dial ----
    const dial = reg.add('dial', 'dial', [9.4, -12.2, Z.dialFace]);
    const tex = dialTexture(textureSize);
    const mat = metal({ color: 0xefebe4, roughness: 0.52, metalness: 0, finish: 'guilloche', angle: DIAL_R, map: tex, env: 0.52, edgeRoughness: 0.4 });
    const planarUv = (g: THREE.BufferGeometry) => {
      const p = g.attributes.position!;
      const uv = new Float32Array(p.count * 2);
      for (let i = 0; i < p.count; i++) {
        uv[i * 2] = p.getX(i) / (2 * DIAL_R) + 0.5;
        uv[i * 2 + 1] = p.getY(i) / (2 * DIAL_R) + 0.5;
      }
      g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
      return g;
    };
    const plate = slab(circle(DIAL_R, 160), Z.dialBack, Z.dialFace, { bevel: 0.03, holes: [circle(SUB_R, 96, SUB).reverse(), circle(0.95, 32).reverse()] });
    reg.mesh('dial', dial, planarUv(plate), mat);
    const sub = metal({ color: 0xefebe4, roughness: 0.4, metalness: 0.12, finish: 'snail', freq: 8, strength: 0.08, anisotropy: 0.3, map: tex, env: 0.85, edgeRoughness: 0.4 });
    const subGeo = planarUv(moved(slab(circle(SUB_R + 0.3, 96), Z.dialBack, Z.dialFace - 0.2, { holes: [circle(0.5, 24).reverse()] }), SUB[0], SUB[1]));
    const subMesh = reg.mesh('dial', dial, subGeo.translate(-SUB[0], -SUB[1], 0), sub, 'receive');
    subMesh.position.set(SUB[0], SUB[1], 0);
    reg.mesh('dial', dial, moved(turned([[SUB_R - 0.16, Z.dialFace - 0.2], [SUB_R + 0.02, Z.dialFace + 0.015], [SUB_R + 0.1, Z.dialFace + 0.015]] as V2[], 120), SUB[0], SUB[1]), metal({ color: 0xd9c8a6, roughness: 0.28, metalness: 0.55, side: THREE.DoubleSide }), 'none');

    // ---- hands ----
    const blued = () => M.handBlue();
    const hub = (r: number, hole: number, z0: number, z1: number) => ring(hole, r, z0, z1, 0.06, 48);
    const hour = reg.add('hourHand', 'hands', [0, 7.0, Z.handHour + 0.2]);
    const hourGeo = facetedHand([[1.0, 0.27], [2.6, 0.29], [4.4, 0.52], [6.3, 0.84], [7.6, 0.76], [9.4, 0.4], [11.2, 0.11], [11.8, 0.03]], 0.27);
    const hm = blued();
    reg.mesh('hourHand', hour, merge(hourGeo.translate(0, 0, Z.handHour), hub(1.34, 0.84, Z.handHour - 0.12, Z.handHour + 0.2)), hm, 'cast');
    const minute = reg.add('minuteHand', 'hands', [0, 10.6, Z.handMinute + 0.2]);
    const minGeo = facetedHand([[0.8, 0.22], [3.4, 0.24], [6.8, 0.42], [9.6, 0.66], [11.2, 0.58], [13.8, 0.26], [16.1, 0.07], [16.6, 0.025]], 0.29);
    const mm = blued();
    reg.mesh('minuteHand', minute, merge(minGeo.translate(0, 0, Z.handMinute), hub(1.06, 0.44, Z.handMinute - 0.12, Z.handMinute + 0.2)), mm, 'cast');
    reg.mesh('minuteHand', minute, turned([[0.46, Z.handMinute], [0.46, Z.handMinute + 0.14], [0.36, Z.handMinute + 0.24], [0.12, Z.handMinute + 0.28], [0, Z.handMinute + 0.28]], 32), M.gold(), 'none');
    const second = reg.add('secondHand', 'hands', [0, 0, Z.handSecond + 0.14], SUB);
    const secGeo = facetedHand([[-1.75, 0.02], [-1.5, 0.26], [-1.1, 0.3], [-0.8, 0.12], [0, 0.13], [2.6, 0.075], [4.3, 0.03]], 0.5);
    reg.mesh('secondHand', second, merge(secGeo.translate(0, 0, Z.handSecond), ring(0, 0.48, Z.handSecond - 0.08, Z.handSecond + 0.14, 0.05, 36)), blued(), 'cast');
    for (const id of ['hourHand', 'minuteHand', 'secondHand'] as const) reg.parts.get(id)!.follows = true;
    this.hour = hour;
    this.minute = minute;
    this.second = second;

    // ---- crystal and bezel ----
    const cr = reg.add('crystal', 'crystal', [15.6, 14.2, 4.2]);
    const bezel = metal({ color: 0xc6c9ce, roughness: 0.085, env: 0.98, wear: 0.5 });
    reg.mesh(
      'crystal',
      cr,
      turned(
        [
          [17.95, 1.9], [20.3, 1.95], [20.85, 2.12], [20.95, 2.5], [20.75, 3.05], [20.3, 3.55], [19.7, 3.9], [19.1, 4.05], [18.75, 4.02], [18.6, 3.88], [18.55, 3.6],
        ],
        192,
        40,
      ),
      bezel,
    );
    // Inner ring between crystal and dial, satin so that it catches light instead of mirroring the dark room.
    reg.mesh('crystal', cr, turned([[18.56, 3.6], [18.3, 2.75], [18.02, 2.0], [17.9, 1.9]], 160, 40), metal({ color: 0xd3d2cf, roughness: 0.34, finish: 'satin', freq: 9, strength: 0.12, anisotropy: 0.35, env: 1.25, wear: 0.2 }), 'receive');
    const glass = new THREE.MeshStandardMaterial({ color: 0x05070a, roughness: 0.03, metalness: 0, transparent: true, opacity: 0.3, depthWrite: false });
    glass.envMapIntensity = 0.8;
    (glass as { envMapRotation: THREE.Euler }).envMapRotation = studioRotation;
    glass.blending = THREE.AdditiveBlending;
    this.glass = glass;
    const dome = new THREE.Mesh(turned([[18.6, 3.8], [17.6, 4.2], [14, 4.5], [9, 4.64], [4, 4.7], [0, 4.72]], 96, 60), glass);
    dome.renderOrder = 10;
    dome.userData.noPick = true;
    cr.add(dome);

    this.buildCase(reg);
    this.crown = this.buildCrown(reg);
    this.buildStrap(reg);
  }

  readonly glass: THREE.MeshStandardMaterial;

  private buildCase(reg: PartRegistry): void {
    const g = reg.add('case', 'case', [17.5, 22.5, -1.5]);
    const brushed = metal({ color: 0xb7babf, roughness: 0.27, finish: 'satin', freq: 8, strength: 0.16, anisotropy: 0.5, env: 1.1 });
    const polished = M.polished();
    // Mid-case with a polished lower chamfer; the top lip carries the bezel.
    reg.mesh('case', g, turned([[18.6, -5.4], [19.7, -5.4], [20.4, -4.9], [20.7, -3.6], [20.75, 0.6], [20.6, 1.7], [20.2, 1.92], [18.4, 1.92], [18.4, -5.4]], 192, 35), brushed);
    // Inside of the case back, visible only in separated and see-through views.
    reg.mesh('case', g, turned([[18.5, -5.15], [0, -5.15]], 120), metal({ color: 0x3a4048, roughness: 0.38, finish: 'circular', freq: 5, strength: 0.14, anisotropy: 0.55 }));
    reg.mesh('case', g, turned([[0, -6.3], [17.6, -6.3], [18.9, -6.0], [19.6, -5.4], [18.4, -5.3]], 144, 30), polished);

    // Lugs: lofted, with a brushed top, broad polished bevel and a downward curve.
    const lugs: THREE.BufferGeometry[] = [];
    for (const sx of [1, -1]) {
      for (const sy of [1, -1]) {
        const stations: THREE.Vector3[][] = [];
        const N = 16;
        for (let i = 0; i <= N; i++) {
          const t = i / N;
          // Each corner starts on the case wall, so no lug end shows inside the case.
          const yAt = (x: number) => lerp(Math.sqrt(Math.max(0, 19.5 * 19.5 - x * x)), 27.0, t);
          const y = yAt(13);
          const bend = Math.max(0, y - 17);
          const top = 1.55 - 0.052 * bend * bend - 0.05 * bend;
          const thick = lerp(6.6, 3.5, t ** 1.2);
          const bottom = Math.max(top - thick, -7.6 + 0.12 * bend);
          const inner = 11.3;
          const flare = 1 - (1 - t) ** 2;
          const outer = lerp(17.4, 14.2, flare);
          const ch = lerp(1.5, 0.75, t);
          const round = t > 0.93 ? (t - 0.93) / 0.07 : 0;
          const pull = round * round * 0.5;
          const p = (x: number, z: number) => new THREE.Vector3(sx * x, sy * yAt(x), z);
          const s = [
            p(inner, bottom + 0.3 + pull),
            p(outer - 0.5 - pull, bottom + pull),
            p(outer - pull, bottom + 0.6 + pull),
            p(outer - pull, top - ch),
            p(outer - ch * 0.95 - pull, top - pull),
            p(inner + 0.35, top - pull),
            p(inner, top - 0.35 - pull),
          ];
          // Mirrored corners need the opposite order, or the faces point into the lug.
          stations.push(sx * sy > 0 ? s.reverse() : s);
        }
        lugs.push(loft(stations, 24));
      }
    }
    reg.mesh('case', g, merge(...lugs), metal({ color: 0x9d9b98, roughness: 0.34, finish: 'lug', freq: 9, strength: 0.2, anisotropy: 0.4, edgeRoughness: 0.24, env: 0.95 }));
    // Spring bars.
    const bars = [1, -1].map((s) => new THREE.CylinderGeometry(0.75, 0.75, 22.4, 20).rotateZ(Math.PI / 2).translate(0, s * 24.2, -2.6));
    reg.mesh('case', g, merge(...bars), polished, 'none');
    // Crown tube.
    reg.mesh('case', g, ring(0.7, 2.1, 20.2, 21.95, 0.1, 40).rotateY(Math.PI / 2).translate(0, 0, Z.stem), polished);
  }

  private buildCrown(reg: PartRegistry): THREE.Object3D {
    const g = reg.add('crown', 'crown', [24.4, 3.4, Z.stem]);
    const rotor = new THREE.Group();
    // Same axis as the winding stem inside the movement.
    rotor.position.set(0, 0, Z.stem);
    g.add(rotor);
    const flutes = 28;
    const prof: V2[] = new THREE.SplineCurve(([[21.9, 2.4], [22.15, 3.25], [22.85, 3.72], [23.85, 3.9], [24.85, 3.72], [25.55, 3.25], [25.9, 2.6]] as V2[]).map(([x, r]) => new THREE.Vector2(x, r))).getSpacedPoints(22).map((p): V2 => [p.x, p.y]);
    const pos: number[] = [];
    const idx: number[] = [];
    const seg = flutes * 10;
    prof.forEach(([x, r], i) => {
      const depth = 0.34 * Math.sin((Math.PI * i) / (prof.length - 1)) ** 0.5 + 0.02;
      for (let k = 0; k <= seg; k++) {
        const a = (k / seg) * TAU;
        const f = 0.5 + 0.5 * Math.cos(a * flutes);
        const rr = r - depth * (1 - f) ** 1.6;
        pos.push(x, rr * Math.cos(a), rr * Math.sin(a));
        if (i < prof.length - 1 && k < seg) {
          const q = i * (seg + 1) + k;
          idx.push(q, q + seg + 1, q + 1, q + 1, q + seg + 1, q + seg + 2);
        }
      }
    });
    const body = new THREE.BufferGeometry();
    body.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    body.setIndex(idx);
    body.computeVertexNormals();
    // Winding order depends on the sweep direction; make the flutes face outwards.
    const n = body.attributes.normal!;
    if (n.getY(seg * 2 + 4) * (body.attributes.position!.getY(seg * 2 + 4)) < 0) {
      for (let i = 0; i < idx.length; i += 3) [idx[i], idx[i + 1]] = [idx[i + 1]!, idx[i]!];
      body.setIndex(idx);
      body.computeVertexNormals();
    }
    const mat = metal({ color: 0xc2c5ca, roughness: 0.14, env: 1.1 });
    reg.mesh('crown', rotor, body, mat);
    reg.mesh('crown', rotor, merge(turned([[0, 21.85], [2.45, 21.85], [2.45, 21.95]], 64).rotateY(Math.PI / 2), turned([[2.62, 25.89], [2.4, 26.1], [1.8, 26.25], [0, 26.37]], 64, 50).rotateY(Math.PI / 2)), M.polished());
    return rotor;
  }

  private buildStrap(reg: PartRegistry): void {
    const g = reg.add('strap', 'strap', [4, 30, -8]);
    const leather: WatchMaterial = metal({ color: 0x4e2918, roughness: 0.5, metalness: 0, finish: 'leather', strength: 0.4, edgeRoughness: 0.36, env: 0.95 });
    const thread = metal({ color: 0xd9bf8f, roughness: 0.8, metalness: 0, env: 0.5, wear: 0 });
    const stitches: THREE.Matrix4[] = [];

    for (const s of [1, -1]) {
      const path = new THREE.CatmullRomCurve3(
        [
          [23.4, -2.7], [26.4, -3.3], [29.6, -6.2], [31.8, -11.5], [32.6, -19], [31, -30], [25.5, -41], [14, -49], [0, -51.5],
        ].map(([y, z]) => new THREE.Vector3(0, s * y!, z!)),
        false,
        'centripetal',
      );
      const N = 90;
      const pts = path.getSpacedPoints(N);
      const pos: number[] = [];
      const uv: number[] = [];
      const idx: number[] = [];
      // Padded cross-section, counted from the left edge over the top and back underneath.
      const section: V2[] = [[-1, -0.1], [-0.985, 0.28], [-0.93, 0.5], [-0.84, 0.56], [-0.78, 0.6], [-0.5, 0.9], [0, 1], [0.5, 0.9], [0.78, 0.6], [0.84, 0.56], [0.93, 0.5], [0.985, 0.28], [1, -0.1], [0.95, -0.42], [0, -0.5], [-0.95, -0.42]];
      let along = 0;
      for (let i = 0; i <= N; i++) {
        const p = pts[i]!;
        const q = pts[Math.min(N, i + 1)]!;
        const o = pts[Math.max(0, i - 1)]!;
        const tan = q.clone().sub(o).normalize();
        const nrm = new THREE.Vector3(0, -tan.z * s, tan.y * s);
        if (i > 0) along += p.distanceTo(pts[i - 1]!);
        const t = i / N;
        const half = lerp(11.05, 9.2, Math.min(1, t * 1.7));
        const thick = lerp(2.5, 1.5, Math.min(1, t * 2.6));
        const capped = i === 0 ? 0.55 : i === 1 ? 0.86 : 1;
        let girth = 0;
        section.forEach(([sx, sz], j) => {
          if (j > 0) girth += Math.hypot((sx - section[j - 1]![0]) * half, (sz - section[j - 1]![1]) * thick);
          const h = sz * thick * capped;
          pos.push(sx * half, p.y + nrm.y * h, p.z + nrm.z * h);
          uv.push(girth / 14, along / 14);
        });
        const c = section.length;
        if (i < N) {
          for (let j = 0; j < c; j++) {
            const a = i * c + j;
            const b = i * c + ((j + 1) % c);
            if (s > 0) idx.push(a, b, a + c, b, b + c, a + c);
            else idx.push(a, a + c, b, b, a + c, b + c);
          }
        }
        // Saddle stitching along both edges.
        if (i % 2 === 1 && t < 0.72) {
          for (const e of [-1, 1]) {
            const m = new THREE.Matrix4();
            const h = 0.6 * thick;
            const centre = new THREE.Vector3(e * 0.86 * half, p.y + nrm.y * h, p.z + nrm.z * h);
            const quat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), tan);
            stitches.push(m.compose(centre, quat, new THREE.Vector3(1, 1, 1)));
          }
        }
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      geo.setIndex(idx);
      geo.computeVertexNormals();
      reg.mesh('strap', g, geo, leather);
    }
    const st = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.17, 0.75, 3, 8), thread, stitches.length);
    stitches.forEach((m, i) => st.setMatrixAt(i, m));
    st.castShadow = false;
    st.receiveShadow = false;
    st.userData.component = 'strap';
    reg.parts.get('strap')!.materials.push(thread);
    g.add(st);
  }

  pose(q: number, stemAngle: number): void {
    const h = handAngles(q);
    this.hour.rotation.z = toMath(h.hour);
    this.minute.rotation.z = toMath(h.minute);
    this.second.rotation.z = toMath(h.second);
    this.crown.rotation.x = stemAngle;
  }
}

/** Thin reference outline of the movement, shown when the plate is hidden. */
export function movementOutline(radius: number): THREE.LineSegments {
  const pts: number[] = [];
  const seg = (a: V2, b: V2) => pts.push(a[0], a[1], 0, b[0], b[1], 0);
  const c = arc(radius, 0, TAU, 180);
  for (let i = 0; i < c.length - 1; i++) seg(c[i]!, c[i + 1]!);
  for (let h = 0; h < 12; h++) {
    const a = rad(90 - h * 30);
    seg(polar(radius + 0.35, a), polar(radius + (h % 3 === 0 ? 1.5 : 0.9), a));
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  return new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0x8f9aa6, transparent: true, opacity: 0.34 }));
}
