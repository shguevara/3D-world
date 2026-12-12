// Parametric strands. Each vertex stores a resting position, a displacement vector,
// a fractional spectral band, radiance, resonator, family, curve coordinate and bead size.
'use strict';
const { sin, cos, pow, sqrt, abs, PI } = Math;
const xyz = (x, y, z, r, a, e = 0) => [x + r * cos(a), y + e, z + r * sin(a)];
function vertex(pos, d, hue, light) {
  return [...pos, ...d, hue, light];
}
class Loom {
  constructor(seed) {
    this.rng = randomSource(seed);
    this.data = [];
    this.idx = [[], [], [], [], [], []];
    this.row = 0;
    this.surface = 0;
    this.route = 0;
  }
  // Encode the two ends of a rib and the height of its keystone in the
  // unused upper bits of the family number. Zero means a free-standing strand.
  connect(from, to = from, peak = 0) {
    this.route = 16 * (from + 1) + 256 * (to + 1) + 4096 * Math.round(peak);
  }
  strand(voice, family, n, fn, fine = false, dots = 0) {
    let last = this.data.length / 12;
    const ix = this.idx[+fine];
    // A second index list decimates secondary strands and reuses the same coordinates.
    const simple = !fine && (this.row++ % 3 !== 1 || n < 12);
    const step = n > 120 ? 3 : n >= 28 ? 2 : 1;
    let previous = last;
    for (let k = 0; k <= n; k++) {
      let p = fn(k / n, k);
      const bead = dots && this.rng() < dots ? 0.65 + this.rng() ** 3 * 3.5 : 0;
      this.data.push(...p, voice, family + this.route, k / n, bead);
      if (k) ix.push(last - 1, last);
      if (k && simple && (k % step === 0 || k === n)) {
        this.idx[4].push(previous, last);
        previous = last;
      }
      if (bead) this.idx[3].push(last);
      last++;
    }
  }
  veil(voice, family, n, m, fn) {
    let next = this.data.length / 12;
    const ix = this.idx[2],
      lod = this.idx[5];
    const drawLow = this.surface++ % 3 === 0 || family === 2,
      skip = 5;
    const start = next;
    if (drawLow)
      for (let j = 0; j < m; j += 3)
        for (let i = 0; i < n; i += skip) {
          const a = start + j * (n + 1) + i,
            b = a + Math.min(skip, n - i),
            c = Math.min(m - j, 3) * (n + 1);
          lod.push(a, a + c, b + c, a, b + c, b);
        }
    for (let j = 0; j <= m; j++)
      for (let i = 0; i <= n; i++) {
        this.data.push(...fn(i / n, j / m), voice, family + this.route, i / n, 0);
        if (i * j) ix.push(next - m - 2, next - 1, next, next - m - 2, next, next - m - 1);
        next++;
      }
  }
  pearl(voice, family, p, size, u = 0) {
    this.idx[3].push(this.data.length / 12);
    this.data.push(...p, voice, family + this.route, u, size);
  }
  ring(x, y, z, r, hue, power, v = 0, family = 3, arc = TAU, angle = 0, tilt = 0, fine = false) {
    this.strand(
      v,
      family,
      Math.ceil(8 + (Math.min(120, r * 6) * arc) / TAU),
      (u) => {
        let a = angle + arc * u;
        return vertex(
          xyz(x, y, z, r, a, tilt * sin(a)),
          [0.035 * r * cos(a), 0.07, 0.035 * r * sin(a)],
          hue,
          power,
        );
      },
      fine,
      0.024,
    );
  }
}
function pillars(g, s, id, x, z, j, outer) {
  const rand = g.rng,
    side = Math.sign(x),
    voice = pillarVoice(j, side);
  const partial = s.ratios[voice],
    size = outer ? 0.64 : 1,
    reach = outer ? 84 : 164;
  const n = outer ? 12 : 36,
    width = size * [3.52, 5.8, 2.4, 5.1, 4.8][id],
    spacing = (28 + 26 / sqrt(partial)) * [1, 0.73, 0.91, 1.47, 1.18][id];
  for (let k = 0; k < n; k++) {
    const v = (voice + (k % 3)) % 8,
      core = k < 6,
      braid = k % 4,
      group = Math.floor(k / 4);
    const offset = group * 0.034 + (k % 2) * 0.21;
    const gold = k % 11 === 3 || k === 1 || k === 20;
    const shade = gold ? 3.3 + rand() * 0.7 : k % 5 === 0 ? 1.88 : 0.28 + rand() * 0.93;
    const gain = (core ? 0.61 : gold ? 0.67 : 0.22 + rand() * 0.17) * (outer ? 0.69 : 1);
    const r0 = core ? 0.08 + rand() * 0.11 : 0.65 + group * 0.06;
    const point = (u) => {
      const y = reach * u,
        t = (y / spacing) * PI,
        wave = sin(t);
      let a = braid * 1.571 + offset + side * (k % 2 ? 1 : -1) * (t * 0.78 + sin(t * 2) * 0.24);
      let r = width * r0 * (0.237 + 0.7 * wave * wave + 1.57 * Math.exp(-0.49 * y));
      let bend = 0;
      if (id === 1) {
        a = k * 2.399 + 0.075 * t;
        r = width * r0 * (0.54 + 0.79 * wave * wave + 0.09 * cos(6 * t));
      } else if (id === 2) {
        a = ((k % 8) * PI) / 4 + (k % 2 ? 0 : 0.18);
        let tooth = abs((((y / spacing) * 2.4) % 2) - 1);
        r = width * r0 * (0.19 + 1.96 * tooth);
      } else if (id === 3) {
        a = k * 2.4 + 1.92 * t + side * sin(t * 0.51) * 1.7;
        r = width * r0 * (1.03 + 0.54 * cos(1.57 * t));
        bend = sin(t) * 7.1;
      } else if (id === 4) {
        a = k * 2.399;
        r = width * (0.34 + (k % 5) * 0.177 + 0.034 * sin(t * 5));
      }
      const dx = cos(a),
        dz = sin(a);
      return vertex(
        xyz(x + bend, y, z, r, a),
        [dx * size * 2 * sin(t + 0.3), 0.31 * sin(t), dz * size * 2 * sin(t + 0.3)],
        shade,
        gain * (0.74 + 0.26 * cos(2 * t - offset)),
      );
    };
    g.strand(v, 0, id === 4 ? 26 : outer ? 48 : 112, point, k >= 25, 0.026);
    if (k < 4 && !outer && id !== 2)
      g.veil(v, 0, 112, 3, (u, b) => {
        let p = point(u),
          a = TAU * (b - 0.5) * 0.19;
        let dx = p[0] - x,
          dz = p[2] - z;
        p[0] = x + dx * cos(a) - dz * sin(a);
        p[2] = z + dz * cos(a) + dx * sin(a);
        p[7] = (0.006 + 0.021 * (1 - b)) * (0.7 + 0.3 * sin(u * 42));
        p[6] = k % 2 ? 1 : 0.45;
        return p;
      });
  }
  if (!outer) ornaments(g, s, id, x, z, voice, spacing);
  for (let k = 0; k < (outer ? 4 : 12); k++) {
    const a = k * 2.4,
      r = size * (0.3 + rand() * 0.6);
    g.strand(
      voice,
      0,
      51,
      (u) => {
        let t = a + u * 2,
          rad = r * (1.4 + cos(u * 32)) + 1.9 * Math.exp(-u * 72);
        return vertex(
          xyz(x, u * reach, z, rad, t),
          [0.53 * cos(t), 0.24, 0.53 * sin(t)],
          k % 5 === 0 ? 3.69 : 1.74,
          k % 3 === 0 ? 0.55 : 0.33,
        );
      },
      k >= 8,
      0.045,
    );
  }
  // Near the ear, a second, much finer family winds around the pressure nodes.
  for (let k = 0; k < (outer ? 3 : id === 0 ? 13 : 6); k++) {
    const v = (voice + k) % 8;
    g.strand(
      v,
      0,
      100,
      (u) => {
        let y = u * 17,
          a = k * 2.4 + side * y * (0.12 + 0.009 * k),
          r = (2.74 + 0.48 * cos(y * 0.92 + k * 0.45) + y * 0.09) * size;
        return vertex(
          xyz(x, y, z, r, a),
          [cos(a), sin(a), sin(a)],
          k % 3 === 0 ? 3.44 : 1.65,
          0.085 + 0.225 * pow(sin(u * PI), 2),
        );
      },
      k >= 6,
      0.045,
    );
  }
  for (let k = 0; k < 13; k++) {
    let r = size * (2.4 + k * 0.48);
    g.ring(
      x,
      0.08 + (k % 5) ** 2 * 0.068,
      z,
      r,
      k % 3 ? 1.26 : 3.31,
      (0.17 + rand() * 0.28) * (1.1 - 0.038 * k),
      voice,
      3,
      TAU * (0.24 + rand() * 0.72),
      rand() * TAU,
      0.03,
      k >= 8,
    );
  }
  for (let k = 0; k < (id === 3 ? 4 : 7); k++) {
    let h = k * spacing * 0.5,
      r = (k % 2 ? 5.96 : 2.05) * size;
    if (h > reach) break;
    g.ring(x, h + 0.51, z, r, k % 2 ? 0.57 : 3.61, 0.38, voice, 0, TAU, 0, 0.42);
    g.ring(x, h + 0.73, z, r * 1.04, 1.8, 0.23, voice, 0, TAU, 0, 0.47, true);
    for (let l = 0; l < 24; l++) {
      let a = (TAU * l) / 24;
      g.pearl(
        voice,
        0,
        vertex(xyz(x, h + 0.56, z, r * 0.94, a, 0.45 * sin(a)), [0.2, 0, 0.3], 3.62, 0.62),
        l % 6 === 0 ? 3.9 : 1.47,
        h / reach,
      );
    }
  }
}
// A half rib has a nearly vertical springing and an inclined apex. Neighbouring
// wavefronts sweep in depth, forming a ruled surface between pairs of ribs.
function rib(g, s, id, x, z, tx, tz, height, width, voice, count, kind) {
  const side = Math.sign(x),
    amplitude = height * 0.116,
    rand = g.rng;
  function at(u, b) {
    let a = u * PI * 0.5,
      l = 1 - cos(a),
      arch = sin(a) * 0.74 + 0.26 * u;
    if (id === 1) {
      l = 1 - pow(cos(a), 1.15);
      arch = sin(a);
    }
    if (id === 2) {
      l = u < 0.48 ? 0.06 * u : u < 0.77 ? 0.0288 + 1.11 * (u - 0.48) : 0.3507 + (0.6493 * (u - 0.77)) / 0.23;
      arch = u;
    }
    if (id === 3) {
      l += sin(u * PI * 2) * 0.27;
      arch = pow(arch, 0.85 + side * 0.39);
    }
    if (id === 4) {
      l = pow(u, 3.1);
      arch = 0.76 * u + 0.24 * sin(a);
    }
    let scallop = sin(PI * u),
      h = 1.5 + height * arch;
    let flutter = sin(l * TAU + b * PI) * scallop;
    let dx = 0,
      dz = 0,
      dy = (b - 0.5) * amplitude * scallop;
    if (kind === 0) {
      dz = width * (b - 0.5) * (0.07 + scallop * 1.41) + flutter * 1.25;
      dx = side * width * (b - 0.5) * scallop * 0.37;
      dy += scallop * (2.2 + sin(b * PI * 2) * 2.3);
    } else {
      dx = width * (b - 0.5) * (0.11 + scallop);
      dz = (b - 0.5) * width * scallop * 0.33;
    }
    if (id === 1) {
      dy *= 1.8;
      dz *= 1.43;
    }
    if (id === 2) {
      dy = (b - 0.5) * 12 * sin(PI * u);
      dx *= 0.67;
      dz *= 0.56;
    }
    if (id === 3) {
      dx += scallop * 14 * cos(TAU * u + b + voice);
      dz += scallop * 18 * sin(TAU * u + b + voice);
    }
    if (id === 4) {
      dy = (b - 0.6) * height * 0.29 * u;
      dz *= 0.6;
      dx *= 0.45;
    }
    const px = mix(x, tx, l) + dx,
      pz = mix(z, tz, l) + dz;
    return [px, h + dy, pz, scallop * (2.45 + b) * side, scallop * (2 + b * 3), flutter * 4.9];
  }
  for (let k = 0; k < count; k++) {
    let b = k / (count - 1),
      edge = k === 0 || k === count - 1,
      accent = k % 13 === 0;
    let hue = accent ? 3.42 : edge || k % 8 === 1 ? 1.95 : 0.23 + 1.06 * b;
    let light = (accent ? 0.49 : edge ? 0.56 : 0.16 + rand() * 0.187) * (kind === 0 ? 1 : 0.8);
    g.strand(
      (voice + Math.floor(b * 3)) % 8,
      1,
      id === 2 ? 14 : kind === 0 ? 48 : 30,
      (u) => {
        let p = at(u, b);
        return [...p, hue, light * (0.64 + 0.36 * sin(u * PI))];
      },
      !edge && k % 3 === 2,
      0.019,
    );
  }
  g.veil(voice, 1, kind === 0 ? 46 : 28, 6, (u, b) => [
    ...at(u, b),
    0.23 + b * 0.85,
    (0.007 + 0.027 * pow(abs(2 * b - 1), 3)) * (0.6 + 0.4 * sin(PI * u)),
  ]);
}
// Moving filaments keep their own 3D coordinates around the axis. The shader
// translates the collar, tapered wake and water ripples by the age of the note.
function wavefront(g, x, z, voice, outer) {
  const height = outer ? 84 : 164,
    scale = outer ? 0.62 : 1;
  for (let k = 0; k < (outer ? 3 : 6); k++) {
    const ribbon = (u) => {
      const a = 2.4 * k + u * TAU * (k === 0 ? 1 : 0.69);
      const r = scale * (3.5 + 0.46 * k + 0.5 * sin(a * 3 + k));
      return vertex(
        [x, 0.56 * sin(a + k) - k * 0.51, z],
        [r * cos(a), height, r * sin(a)],
        k % 3 ? 3.75 : 1.9,
        (1.35 - 0.14 * k) * (k ? sin(PI * u) : 1),
      );
    };
    g.strand(voice, 8, 54, ribbon);
    for (let n = 0; n < 4; n++) g.pearl(voice, 8, ribbon((n + 0.35) / 4), n ? 1.4 : 3.1);
  }
  for (let k = 0; k < (outer ? 6 : 14); k++) {
    g.strand(voice, 9, 24, (u) => {
      const a = k * 2.4 + (k % 2 ? 1 : -1) * u * 3.7;
      const r = scale * (k < 5 ? 0.44 : 3.6) * (0.13 + sin(PI * u) ** 2);
      return vertex(
        [x, -u * (17 + k * 0.8), z],
        [r * cos(a), height, r * sin(a)],
        k < 5 ? 3.96 : 1.78,
        (k < 5 ? 2.5 : 0.94) * (1 - u) ** 2,
      );
    });
  }
  if (!outer) {
    for (let k = 0; k < 4; k++) {
      g.strand(voice, 10, 96, (u) => {
        const a = u * TAU;
        return vertex(
          [x, 0.055 + 0.021 * sin(a * 7 + k), z],
          [cos(a), k, sin(a)],
          k % 2 ? 1.65 : 3.68,
          0.95 - 0.17 * k,
        );
      });
    }
  }
}
function* nave(g, s, id) {
  for (const side of [-1, 1])
    for (let j = 0; j < bays.length; j++) {
      yield;
      const z = bays[j],
        x = s.span * side,
        v = j % 6,
        from = pillarVoice(j, side),
        across = pillarVoice(j, -side);
      if (id === 0) g.connect(from);
      pillars(g, s, id, x, z, j, false);
      pillars(g, s, id, x * 2.11, z, j, true);
      const h = [87, 89, 86, 104, 145, 151, 74, 52, 49][j];
      const targetZ = z - (j < 4 ? 15 : 0);
      if (id === 0) g.connect(from, across, h + 1.5);
      rib(g, s, id, x, z, 0, targetZ, h, 23, v, 25, 0);
      if (id === 0) g.connect(from, across, h * 0.96 + 1.5);
      rib(g, s, id, x, z, 0, z + 18, h * 0.96, 10, v + 1, 11, 0);
      if ((id === 0 || id === 4) && (j === 3 || j === 2 || j === 6 || j === 7)) {
        const front = j === 2 || j === 3;
        let yy = front ? (j === 2 ? 66 : 105) : 37;
        let zz = z - (front ? 8 : 0);
        if (id === 0) g.connect(from, across, yy + 1);
        for (let k = 0; k < (front ? 16 : 10); k++) {
          const b = k / 15;
          g.strand(
            (k % 3) + 1,
            1,
            67,
            (u) => {
              const a = u * PI * 0.5;
              let l = 1 - cos(a);
              let r = x * (1 - l) * (1 - b * 0.16);
              let depth = zz + 5 * b * sin(u * PI);
              let y = yy * (0.56 * sin(a) + 0.44 * u) + b * 2.2 + 0.18;
              return vertex(
                [r, y, depth],
                [1.2 * sin(a * 3) * side, 0.4 + 1.8 * sin(3 * a), 0.68 * cos(a)],
                k % 5 === 0 ? 3.52 : 0.5 + 1.4 * b,
                k % 5 === 0 ? 0.89 : 0.5,
              );
            },
            k % 3 === 2,
            0.023,
          );
        }
      }
      if (id === 0) g.connect(from, from, 47.5);
      rib(g, s, id, x, z, x * 1.55, z - 7, 46, 8, v, 12, 1);
      rib(g, s, id, x * 2.11, z, x * 1.55, z - 7, 46, 8, v, 12, 1);
      for (const sign of [-1, 1]) {
        if ((j === 0 && sign > 0) || (j === bays.length - 1 && sign < 0)) continue;
        if (id === 0) g.connect(from, pillarVoice(j - sign, side), 35.5);
        rib(g, s, id, x, z, x, z + sign * 17.5, 34, 8, v, 14, 1);
        if (id === 0) g.connect(from, pillarVoice(j - sign, side), 27.5);
        rib(g, s, id, x * 2.11, z, x * 2.11, z + sign * 17.5, 26, 7, v, 7, 1);
      }
      if (id === 0) {
        g.connect(from);
        wavefront(g, x, z, from, false);
        wavefront(g, 2.11 * x, z, from, true);
        g.route = 0;
      }
    }
}
const crownCenter = [0, 80, -27];
function flowerPoint(a, r, h) {
  const v = sin(a) * r;
  return [cos(a) * r, 80 + 0.82 * v - 0.572 * h, -27 + 0.572 * v + 0.82 * h];
}
function blossom(g, s) {
  const rand = g.rng;
  // Opposing shells of petals wrap around the focus on a tilted torus.
  for (let layer = 0; layer < 4; layer++) {
    const petals = layer === 3 ? 8 : s.order,
      rays = [16, 13, 10, 9][layer];
    for (let k = 0; k < petals; k++) {
      const axis = (TAU * (k + 0.5 * (layer % 2))) / petals,
        v = k % 8;
      function petal(u, b) {
        const a = u * TAU,
          l = pow(0.5 - 0.5 * cos(a), 0.89);
        let theta =
          axis + sin(a) * (0.17 + 0.125 * b + layer * 0.011) + 0.21 * (1 - l) * (layer % 2 ? -1 : 1);
        const r = 5 + layer * 0.7 + l * ([44, 35, 23, 12][layer] - b * 5);
        const h = cos(a) * [12, 11, 9, 5][layer] + sin(a) * 4 + (layer - 1) * 6 + b * 9;
        const p = flowerPoint(theta, r, h);
        const d = flowerPoint(theta + PI * 0.5, l * 7 + 2, 8 * sin(a * 2 + 0.8));
        return [...p, d[0], d[1] - 80, d[2] + 27];
      }
      for (let q = 0; q < rays; q++) {
        let b = q / (rays - 1),
          bright = q === 0 || q === rays - 1,
          warm = layer % 2 || bright;
        let hue = warm ? 3.02 + b * 0.78 : 0.54 + b * 1.4;
        g.strand(
          v,
          2,
          76,
          (u) => [...petal(u, b), hue, (bright ? 0.84 : 0.2 + 0.085 * rand()) * (0.44 + 0.56 * sin(u * PI))],
          !bright && q % 3 === 2,
          0.028,
        );
      }
      g.veil(v, 2, 44, 4, (u, b) => [
        ...petal(u, b),
        layer % 2 ? 3.17 : 0.85,
        (0.01 + 0.016 * b) * sin(u * PI),
      ]);
      g.pearl(v, 2, [...petal(0.5, 0), 3.78, 1], 4.5, 0.5);
    }
  }
  for (let k = 0; k < 24; k++) {
    const a = (TAU * k) / 24;
    for (let j = 0; j < 7; j++)
      g.strand(
        k % 8,
        6,
        54,
        (u) => {
          const r = 26 + sin(PI * u) ** 2 * (32 - j * 0.62);
          return vertex(
            flowerPoint(a + 0.14 * sin(u * TAU), r, 17 * sin(TAU * u) + 7 * cos(a * 6)),
            [3 * cos(a), 3 * sin(a), 4],
            j % 3 === 0 ? 3.68 : 1.85,
            0.52,
          );
        },
        j % 3 === 1,
        0.035,
      );
  }
  for (let k = 0; k < 30; k++) {
    const r = [8, 14, 23, 36, 47][k % 5] + rand() * 3;
    g.strand(
      k % 8,
      2,
      156,
      (u) => {
        const a = u * TAU,
          h = ((k % 3) + 1) * 3.95 * sin(a * (k % 2 ? 3 : 1) + k * 0.94),
          rr = r + sin(12 * a + k) * 1.3;
        return vertex(
          flowerPoint(a, rr, h),
          [sin(k) * 6, cos(k) * 6, 5],
          k % 3 === 1 ? 1.68 : 3.52,
          0.19 + 0.03 * (k % 6),
        );
      },
      k % 3 === 0,
      0.06,
    );
  }
}
function nexus(g, s, id) {
  const rand = g.rng;
  for (let k = 0; k < 33; k++) {
    const a = k * 2.4,
      rad = k % 6 === 0 ? 0.28 : 1.32 + rand() * 8;
    g.strand(
      k % 8,
      5,
      105,
      (u) => {
        const r = rad * (0.12 + pow(sin(u * PI * 2), 2) * 0.48 + pow(u, 6) * 1.7);
        const t = a + u * 3.5;
        return vertex(
          xyz(0, u * 159, -27, r, t),
          [sin(t), 0.41, cos(t)],
          k % 3 ? 3.5 : 1.74,
          (0.146 + rand() * 0.34) * (0.61 + 0.43 * cos(u * PI * 4)),
        );
      },
      k > 21,
      0.045,
    );
  }
  for (let k = 0; k < 32; k++) {
    const a = k * 2.4;
    g.strand(
      k % 8,
      5,
      52,
      (u) => {
        let r = (3.1 + 1.48 * sin(a * 3)) * sin(u * PI * 2);
        return vertex(
          [r * sin(a), 80 + (3.2 + sin(a * 5)) * cos(u * TAU), -27 + r * cos(a)],
          [sin(a), 1, cos(a)],
          3.5 + 0.29 * sin(a),
          0.44,
        );
      },
      false,
      0.039,
    );
  }
  for (let k = 0; k < 42; k++) {
    let r = 1 + 0.45 * k + 0.015 * k * k;
    g.ring(
      0,
      0.18 + 0.09 * (k % 6),
      -27,
      r,
      k % 3 === 1 ? 3.4 : 0.88,
      0.15 + rand() * 0.33,
      k % 8,
      3,
      TAU * (0.33 + 0.67 * rand()),
      rand() * TAU,
      0,
      k % 3 === 2,
    );
  }
  // Expanding nodes sweep upwards from the focus.
  for (let k = 0; k < (id === 0 ? 8 : 6); k++)
    for (let l = 0; l < 7; l++) {
      let off = (id === 0 ? 0 : k / 6) + l * 0.0019;
      g.strand(
        k,
        7,
        124,
        (u) => {
          let a = TAU * u;
          return vertex(
            [cos(a), off, sin(a)],
            [cos(a), sin(8 * a + k), sin(a)],
            l === 0 ? 3.5 : 0.5 + l * 0.2,
            l === 0 ? 0.77 : 0.2,
          );
        },
        l > 3,
        0.018,
      );
    }
  for (let k = 0; k < 4700; k++) {
    const x = (rand() - 0.5) * 149,
      y = rand() ** 2 * 101,
      z = rand() * 325 - 168;
    g.pearl(
      k % 8,
      4,
      vertex([x, y, z], [2 * cos(x), 2.7 + rand() * 4, 2 * sin(z)], k % 3 ? 3.5 : 1.78, 0.23 + 0.75 * rand()),
      0.59 + rand() ** 5 * 3.1,
      rand(),
    );
  }
}
function architecture(id) {
  const s = scores[id],
    g = new Loom(721 + id * 139);
  for (const _ of nave(g, s, id)) {
  }
  completeField(g, s, id);
  return g;
}
function completeField(g, s, id) {
  [blossom, chambers, jewel, cosmos, rosette][id](g, s);
  nexus(g, s, id);
}

// The secondary formations share the same eight resonators as the main nave.
function ornaments(g, s, id, x, z, v, spacing) {
  const S = Math.sign(x),
    rand = g.rng;
  if (id === 1) {
    for (let j = 0; j < 6; j++)
      for (let k = 0; k < 8; k++) {
        const b = k / 7,
          y = (j + 0.5) * spacing + b * 4;
        if (y > 163) continue;
        g.ring(
          x,
          y,
          z,
          8 + b * 2 + sin(b * PI),
          k % 3 === 0 ? 3.77 : 1.46,
          0.32,
          v,
          0,
          TAU,
          0,
          0.3,
          k % 3 === 0,
        );
      }
  } else if (id === 2) {
    for (let k = 0; k < 14; k++) {
      const a = k * 2.4,
        h = 8 + rand() * 25;
      for (let side of [-1, 1]) {
        const ridge = (u) => {
          const r = (u < 0.37 ? u * 2.7 : (1 - u) * 1.59) * (3 + rand() * 1.4);
          return xyz(x, u * h, z, r, a + side * 0.24);
        };
        g.strand(v, 0, 5, (u) => vertex(ridge(u), [S * 0.5, u, 0], k % 2 ? 1.28 : 3.83, 0.57), false, 0.27);
      }
      const y = 13 + (k % 5) * 11;
      g.strand(
        v,
        1,
        3,
        (u) => vertex(xyz(x, y + u * 19, z, u * (10 + k * 0.44), a), [0, u * 2, u], 2.4, 0.67),
        false,
        0.45,
      );
      g.veil(v, 0, 2, 2, (u, b) =>
        vertex(xyz(x, h * u, z, sin(u * PI) * 5, a + b * 0.9), [0.3, 0.1, 0.1], k % 2 ? 1.39 : 2.76, 0.038),
      );
    }
  } else if (id === 3) {
    for (let k = 0; k < 8; k++) {
      const a = (TAU * k) / 8;
      g.strand(
        v,
        0,
        180,
        (u) => {
          let r = 3 + u * 27,
            t = a + u * TAU * 1.8;
          return vertex(
            xyz(x, u * 85, z, r, t),
            [cos(t) * 6, 4, sin(t) * 6],
            k % 3 ? 1.41 : 3.2,
            0.325 * (1 - u * 0.57),
          );
        },
        false,
        0.113,
      );
    }
  } else if (id === 4) {
    for (let k = -6; k <= 6; k++) {
      let xx = x + S * (abs(k) * 0.93 - 3),
        zz = z + k * 1.45;
      let h = 38 + 35 * cos(k * 0.23) ** 2,
        r = 0.9;
      for (let bend of [-1, 0, 1])
        g.strand(
          v,
          0,
          12,
          (u) => vertex([xx + bend * r, u * h, zz], [0, 0.35, 0.15], bend === 0 ? 1.3 : 3.42, 0.56),
          false,
          0.14,
        );
      for (let j = 0; j < 3; j++) g.ring(xx, h - j * 0.42, zz, r + 0.075 * j, 3.6, 0.74, v, 0);
    }
  }
}
// Nested equatorial and meridian sections of a torus. The layers part like a bell.
function chambers(g, s) {
  for (let j = 0; j < 4; j++) {
    const R = [42, 32, 23, 13][j],
      minor = 7 - j * 0.96;
    function torus(a, b) {
      let r = R + minor * cos(b);
      let h = minor * sin(b) + sin(a * 2 + j) * [11, 9, 7, 5][j];
      const p = flowerPoint(a, r, h);
      return [...p, cos(a) * 6, sin(a) * 4 + sin(b) * 2, -cos(b) * 7];
    }
    for (let k = 0; k < 28; k++) {
      let b = (k / 28) * TAU;
      g.strand(
        k % 8,
        2,
        138,
        (u) => [
          ...torus(u * TAU, b),
          k % 7 === 0 ? 3.93 : 0.35 + 1.03 * abs(cos(b)),
          k % 7 === 0 ? 0.78 : 0.3,
        ],
        k % 3 === 1,
        0.021,
      );
    }
    for (let k = 0; k < 92; k++) {
      let a = (k / 92) * TAU;
      g.strand(
        k % 8,
        2,
        32,
        (u) => [...torus(a, u * TAU), k % 4 === 0 ? 3.62 : 1.28, 0.36],
        k % 3 === 2,
        0.009,
      );
    }
    g.veil(j, 2, 96, 12, (u, b) => [...torus(u * TAU, b * TAU), 1.55, 0.026]);
  }
  for (let k = 0; k < 28; k++) {
    const radius = 15 + k * 1.8;
    g.strand(
      k % 8,
      6,
      140,
      (u) => {
        const a = u * TAU;
        return vertex(
          xyz(0, 76 + sin(k * 0.21) * 20, -27, radius, a),
          [cos(a) * 5, 2, sin(a) * 5],
          k % 4 === 0 ? 3.85 : 1.32,
          0.55,
        );
      },
      k % 3 === 1,
      0.04,
    );
  }
}
// A faceted, double-ended resonator with counter-rotating offset girdles.
function jewel(g, s) {
  const lerp3 = (p, q, t) => p.map((n, i) => mix(n, q[i], t));
  const pt = (p, vo = 1) =>
    vertex(p, [p[0] * 0.11 * vo, (p[1] - 80) * 0.18 * vo, (p[2] + 27) * 0.22 * vo], 3.76, 0.7);
  for (let layer = 0; layer < 5; layer++) {
    const size = 1 - layer * 0.155;
    const corners = (k, row) => {
      let a = (TAU * k) / s.order + (layer * PI) / 10 + ((row % 2) * PI) / 8;
      let x = [0, 23, 41, 32, 0][row] * size * cos(a),
        y = [55, 24, 6, -17, -54][row] * size;
      let z = [0, 21, 38, 29, 0][row] * size * sin(a);
      return [x, 80 + y * 0.88 - 0.48 * z, -27 + z * 0.88 + 0.48 * y];
    };
    for (let row = 0; row < 4; row++)
      for (let k = 0; k < s.order; k++) {
        const a = corners(k, row),
          b = corners(k + 1, row),
          c = corners(k, row + 1),
          d = corners(k + 1, row + 1);
        const v = k % 8;
        for (const [p, q] of [
          [a, c],
          [a, d],
          [b, c],
          [c, d],
        ]) {
          for (let offs of [-0.62, 0, 0.62]) {
            g.strand(
              v,
              2,
              8,
              (u) => {
                let t = pt(lerp3(p, q, u));
                t[1] += offs;
                t[6] = offs === 0 ? 3.88 : 1.25;
                t[7] = offs === 0 ? 1 : 0.49;
                return t;
              },
              false,
              0.035,
            );
          }
        }
        for (let l = 1; l < 9; l++) {
          g.strand(
            v,
            2,
            5,
            (u) => [
              ...pt(lerp3(lerp3(a, c, l / 9), lerp3(b, d, (9 - l) / 9), u)).slice(0, 6),
              l % 2 ? 3.14 : 1.62,
              0.29,
            ],
            l % 2 === 1,
          );
        }
        g.veil(v, 2, 2, 2, (u, w) => [
          ...pt(lerp3(lerp3(a, c, u), lerp3(b, d, u), w)).slice(0, 6),
          k % 3 === 1 ? 3.07 : 1.45,
          0.064,
        ]);
        g.pearl(v, 2, pt(c), 5.8, 0.6);
      }
  }
  for (let k = 0; k < 16; k++) {
    const a = (TAU * k) / 16;
    for (let j = 0; j < 5; j++)
      g.strand(
        k % 8,
        6,
        6,
        (u) => {
          const r = 38 + sin(u * PI) * (16 - j);
          return vertex(
            flowerPoint(a + 0.48 * (u - 0.5), r, 10 * sin(a * 2)),
            [2, 1, 2],
            j === 0 ? 3.91 : 1.2,
            0.69,
          );
        },
        false,
        0.33,
      );
  }
}
// Log-like spirals, bent in two planes, gather on opposite sides of an orbital disk.
function cosmos(g, s) {
  const rand = g.rng;
  for (let q = 0; q < s.order; q++)
    for (let k = 0; k < 42; k++) {
      let b = k / 42,
        wide = k % 6 === 0;
      g.strand(
        (k + q) % 8,
        2,
        172,
        (u) => {
          let r = 5 + pow(u, 1.63) * (wide ? 99 : 68) + sin(b * 3.14) * 4;
          let a = (TAU * q) / s.order + b * 0.91 + u * 7.6;
          let y = sin(b * 6.28 + u * 2.21) * (2 + u * 8) + u * cos(a) * 17;
          let p = [r * cos(a), 80 + y + sin(a) * r * 0.095, -27 + r * sin(a)];
          return vertex(
            p,
            [cos(a) * 9, sin(a) * 6, sin(a) * 11],
            wide ? 3.51 : 0.28 + 1.29 * b,
            (0.33 + 0.16 * b) * (1 - u * 0.49),
          );
        },
        !wide && k % 3 === 1,
        0.077,
      );
    }
  for (let k = 0; k < 45; k++) {
    let a = k * 2.4,
      r = 15 + rand() * 36;
    g.strand(
      k % 8,
      2,
      148,
      (u) => {
        let b = TAU * u;
        return vertex(
          [r * cos(b), 80 + r * sin(b) * cos(a), -27 + r * sin(b) * sin(a)],
          [cos(b) * 6, cos(a) * 7, 4],
          k % 3 ? 1.68 : 3.43,
          0.53,
        );
      },
      false,
      0.084,
    );
  }
  for (let k = 0; k < 72; k++) {
    let a = k * 2.4,
      r = 22 + rand() * 124;
    g.strand(
      k % 8,
      6,
      123,
      (u) => {
        let b = u * TAU;
        return vertex(
          [r * cos(b), 45 + sin(a) * 28 + r * sin(b) * 0.33, -27 + r * sin(b)],
          [8, 6, 7],
          k % 2 ? 1.2 : 3.11,
          0.4,
        );
      },
      k % 3 === 1,
      0.046,
    );
  }
}
// A multi-tier, vaulted rose with pointed lancets on an undulating spherical shell.
function rosette(g, s) {
  for (let j = 0; j < 4; j++) {
    let R = 48 - j * 11,
      n = j < 2 ? s.order : 8;
    for (let k = 0; k < n; k++)
      for (let q = 0; q < 12; q++) {
        let b = q / 11,
          theta = ((k + 0.5 * (j % 2)) * TAU) / n;
        g.strand(
          k % 8,
          2,
          56,
          (u) => {
            let a = TAU * u,
              t = 1 - abs(2 * u - 1),
              r = R * (0.49 + 0.51 * t) - b * 3.1;
            let h = 8 * cos(a) + sin(j * 2.41) * 14;
            let p = flowerPoint(theta + (sin(a) * (0.96 - b * 0.23) * PI) / n, r, h);
            return vertex(
              p,
              [cos(theta) * 5, sin(theta) * 5, sin(a) * 6],
              q % 4 === 0 ? 3.72 : 0.6 + b * 1.36,
              0.42 + 0.16 * cos(PI * b),
            );
          },
          q % 3 === 2,
          0.03,
        );
      }
    for (let k = 0; k < 14; k++) {
      g.strand(
        k % 8,
        2,
        228,
        (u) => {
          let a = TAU * u;
          const r = R + k * 0.27 - 0.93 + sin(a * n) * 0.74;
          return vertex(
            flowerPoint(a, r, sin(a * 4) * 5 + k * 0.38),
            [cos(a) * 3, sin(a) * 2, 5],
            k % 3 === 0 ? 3.46 : 1.33,
            0.49,
          );
        },
        k % 4 === 3,
        0.051,
      );
    }
  }
  for (let k = 0; k < 32; k++) {
    let a = (k * TAU) / 32;
    for (let j = 0; j < 5; j++)
      g.strand(
        k % 8,
        6,
        22,
        (u) => {
          let l = sin(PI * u);
          return vertex(
            flowerPoint(a + 0.051 * (2 * u - 1), 48 + (k % 2 ? 9 : 17) * l - j * 0.56, -6 + 8 * l),
            [cos(a) * 7, sin(a) * 7, 2],
            j % 2 ? 2.16 : 3.76,
            0.77,
          );
        },
        false,
        0.083,
      );
  }
}

function pack(g) {
  return { vertices: new Float32Array(g.data), indices: g.idx.map((a) => new Uint32Array(a)) };
}
function packedArchitecture(id) {
  return pack(architecture(id));
}
