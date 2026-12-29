// The Yamuna: its bends, width and sandbanks.
import { BufferGeometry, DoubleSide, Float32BufferAttribute, Mesh, Vector2 } from "three";
import { mat } from "./base";

export const RIVER_W = 0.62; // the river's usual width; it swells and narrows a little along the way
const RIVER_NEAR = -0.45; // its bends swing between here (nearest us; the kirtan walks in front of it)
const RIVER_FAR = -2.55; // … and here, far back: its far bank stays on the land, short of the hills' foot

// How sharply the river turns at each point of its middle line, per unit along it: > 0 turning
// towards its left-hand side (the +normal side below), smoothed over a few points
function riverBends(line) {
  const raw = line.map((p, i) => {
    if (i === 0 || i === line.length - 1) return 0;
    const a = line[i - 1];
    const b = line[i + 1];
    const d1x = p.x - a.x;
    const d1z = p.y - a.y;
    const d2x = b.x - p.x;
    const d2z = b.y - p.y;
    const turn = Math.atan2(d1x * d2z - d1z * d2x, d1x * d2x + d1z * d2z);
    return turn / ((Math.hypot(d1x, d1z) + Math.hypot(d2x, d2z)) / 2 || 1);
  });
  return raw.map((_, i) => {
    let sum = 0;
    let n = 0;
    for (let j = Math.max(0, i - 3); j <= Math.min(raw.length - 1, i + 3); j++, n++) sum += raw[j];
    return sum / n;
  });
}

// The river's width at each point, and how far its middle is pushed sideways: it swells and narrows
// slowly, and in the bends it widens on the outside (the current cuts the outer bank). It keeps its
// usual width at point `calm` (the ghat's steps) so they reach the water.
function riverShape(line, calm, bends) {
  const s = [0];
  for (let i = 1; i < line.length; i++) s.push(s[i - 1] + line[i].distanceTo(line[i - 1]));
  const at = s[Math.min(calm, s.length - 1)] ?? 0;
  const widths = [];
  const shift = [];
  s.forEach((d, i) => {
    const settle = Math.min(1, Math.abs(d - at) / 1.5);
    const swell = settle * Math.min(0.16, Math.abs(bends[i]) * 0.13);
    widths.push(RIVER_W + settle * (0.03 * Math.sin(d * 0.83) + 0.02 * Math.sin(d * 2.1 + 1.3)) + swell);
    shift.push(-Math.sign(bends[i]) * swell * 0.5);
  });
  return { widths, shift };
}

// the unit normal (left-hand side) of a line at point i
const lineNormal = (line, i) => {
  const a = line[Math.max(0, i - 1)];
  const b = line[Math.min(line.length - 1, i + 1)];
  const n = Math.hypot(b.x - a.x, b.y - a.y) || 1;
  return new Vector2(-(b.y - a.y) / n, (b.x - a.x) / n);
};

// The river as a flat ribbon along its middle line (points are Vector2 x, z; widths and sideways
// shifts one per point)
function riverGeometry(line, widths, shift) {
  const pos = [];
  const index = [];
  line.forEach((p, i) => {
    const n = lineNormal(line, i);
    const cx = p.x + n.x * shift[i];
    const cz = p.y + n.y * shift[i];
    const h = widths[i] / 2;
    pos.push(cx + n.x * h, 0.012, cz + n.y * h, cx - n.x * h, 0.012, cz - n.y * h);
    if (i) index.push((i - 1) * 2, i * 2, (i - 1) * 2 + 1, (i - 1) * 2 + 1, i * 2, i * 2 + 1);
  });
  const geo = new BufferGeometry();
  geo.setAttribute("position", new Float32BufferAttribute(pos, 3));
  geo.setIndex(index);
  geo.computeVertexNormals();
  return geo;
}

// Pale sandbanks on the inside of the river's bigger bends (between points from and to), where
// slow water drops its sand: crescents, widest at the bend. Also returns round spots covering them,
// so grass and trees can keep off.
function sandGeometry(line, widths, shift, bends, from, to) {
  const pos = [];
  const index = [];
  const spots = [];
  const ds = line[1] ? line[1].distanceTo(line[0]) : 0.2;
  const half = Math.round(1.1 / ds); // points either side of the bend's tip
  let last = -1e9;
  for (let m = from + 1; m < to - 1; m++) {
    const k = Math.abs(bends[m]);
    if (k < 0.35 || k < Math.abs(bends[m - 1]) || k < Math.abs(bends[m + 1]) || m - last < half * 2) continue;
    last = m;
    const side = Math.sign(bends[m]); // the inside of the bend
    const reach = Math.min(0.42, 0.18 + k * 0.2);
    const base = pos.length / 3;
    let count = 0;
    for (let i = Math.max(0, m - half); i <= Math.min(line.length - 1, m + half); i++, count++) {
      const t = (i - (m - half)) / (2 * half);
      const n = lineNormal(line, i);
      const cx = line[i].x + n.x * shift[i];
      const cz = line[i].y + n.y * shift[i];
      const inner = widths[i] / 2 - 0.06;
      const outer = widths[i] / 2 + reach * Math.pow(Math.sin(Math.PI * t), 1.4);
      pos.push(cx + n.x * side * inner, 0.006, cz + n.y * side * inner, cx + n.x * side * outer, 0.006, cz + n.y * side * outer);
      const mid = (inner + outer) / 2;
      spots.push({ x: cx + n.x * side * mid, z: cz + n.y * side * mid, r: (outer - inner) / 2 + 0.04 });
    }
    for (let j = 1; j < count; j++) {
      const a = base + (j - 1) * 2;
      const b = base + j * 2;
      index.push(a, b, a + 1, a + 1, b, b + 1);
    }
  }
  const geo = new BufferGeometry();
  geo.setAttribute("position", new Float32BufferAttribute(pos, 3));
  geo.setIndex(index);
  geo.computeVertexNormals();
  return { geo, spots };
}

// The river and its sand. lay() works out its shape for a width; the rest answers questions about it.
export function createRiver(scene) {
  let line = []; // its middle line (Vector2 x, z), from the right edge
  let toGhat = 0; // how many of its points lead from the right edge to the ghat
  let widths = []; // its width at each of those points
  let shift = []; // and how far its middle is pushed sideways there (towards the outside of a bend)
  let lens = [0]; // distance along it at each point
  let sandSpots = []; // round spots covering the sandbanks
  const water = new Mesh(new BufferGeometry(), mat("#5aa7c8", { roughness: 0.25, metalness: 0.15, flatShading: false, side: DoubleSide }));
  water.receiveShadow = true;
  scene.add(water);
  const sand = new Mesh(new BufferGeometry(), mat("#e6d2a8", { flatShading: false }));
  sand.receiveShadow = true;
  scene.add(sand);
  const inSand = (x, z) => sandSpots.some((q) => Math.hypot(x - q.x, z - q.z) < q.r);
  // is (x, z) in the water? (or within `margin` of it)
  const inRiver = (x, z, margin = 0.06) => {
    for (let i = 1; i < line.length; i++) {
      const a = line[i - 1];
      const b = line[i];
      const off = Math.max(Math.abs(shift[i - 1]), Math.abs(shift[i]));
      const dx = b.x - a.x;
      const dz = b.y - a.y;
      const t = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.y) * dz) / (dx * dx + dz * dz || 1)));
      const r = (widths[i - 1] + t * (widths[i] - widths[i - 1])) / 2 + off + margin;
      if (Math.hypot(x - a.x - t * dx, z - a.y - t * dz) < r) return true;
    }
    return false;
  };
  // a spot on the river: distance d along it, off to its left (+) or right (−) of its middle;
  // also its direction there and half its width
  const riverAt = (d, off) => {
    const last = lens.length - 1;
    const dd = Math.min(lens[last], Math.max(0, d));
    let lo = 0;
    let hi = last;
    while (hi - lo > 1) {
      const m = (lo + hi) >> 1;
      if (lens[m] <= dd) lo = m;
      else hi = m;
    }
    const t = (dd - lens[lo]) / (lens[hi] - lens[lo] || 1);
    const a = line[lo];
    const b = line[hi];
    const n = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    const dx = (b.x - a.x) / n;
    const dz = (b.y - a.y) / n;
    const sh = shift[lo] + t * (shift[hi] - shift[lo]) + off;
    return { x: a.x + (b.x - a.x) * t - dz * sh, z: a.y + (b.y - a.y) * t + dx * sh, dx, dz, half: (widths[lo] + t * (widths[hi] - widths[lo])) / 2 };
  };

  // land: where the ghat's steps meet the water; turn: the temple's turn. Returns where the meadow starts.
  const lay = (land, turn, viewW) => {
    // the river: in from the right edge, it winds across the whole meadow in a few long, slow
    // S-bends (a "sine-generated" curve, the shape real rivers wind in: the heading swings to and
    // fro along the water, so the bends are round and even), then from B one last curve round to
    // the ghat's steps at G (with the bend before it, an S), then on towards us and out at the
    // bottom. The bends swing between RIVER_NEAR and RIVER_FAR; wide screens get longer bends.
    const across = new Vector2(Math.cos(turn), -Math.sin(turn)); // from the steps into the water
    const flow = new Vector2(-across.y, across.x); // past the steps: towards us, to the left
    const G = new Vector2(land.x, land.z).addScaledVector(across, RIVER_W / 2 - 0.16);
    const bx = G.x + 1.6;
    const span = viewW / 2 + 0.6 - bx; // from B to just past the right edge
    const bendWide = Math.min(14, Math.max(5.5, viewW / 3.4)); // one S-bend, across the strip
    const loops = Math.max(1, span / bendWide);
    // walk the curve upstream from B in unit bends, then stretch it to fit the span and the depth
    const raw = [new Vector2(0, 0)];
    for (let u = 0.004, x = 0, z = 0; u <= loops + 1e-9; u += 0.004) {
      const th = 1.05 * (Math.sin(2 * Math.PI * u) + 0.18 * Math.sin(4 * Math.PI * u + 0.9));
      x += Math.cos(th) * 0.004;
      z -= Math.sin(th) * 0.004; // heading > 0: turning away from us
      raw.push(new Vector2(x, z));
    }
    const rawTop = Math.max(...raw.map((q) => q.y));
    const rawDepth = rawTop - Math.min(...raw.map((q) => q.y));
    const sx = span / raw[raw.length - 1].x;
    const sz = (RIVER_NEAR - RIVER_FAR) / (rawDepth || 1);
    const up = [];
    raw.forEach((q) => {
      const p = new Vector2(bx + q.x * sx, RIVER_NEAR - (rawTop - q.y) * sz);
      if (!up.length || p.distanceTo(up[up.length - 1]) >= 0.2) up.push(p); // about every 0.2 along
    });
    const B = up[0];
    line = up.reverse();
    const meanderEnd = line.length - 1; // B
    const outOfB = new Vector2(B.x - up[up.length - 2].x, B.y - up[up.length - 2].y).normalize();
    const c1 = B.clone().addScaledVector(outOfB, 1.0);
    const c2 = G.clone().addScaledVector(flow, -1.0);
    for (let i = 1; i <= 40; i++) {
      const u = i / 40;
      const v = 1 - u;
      line.push(
        new Vector2(
          v * v * v * B.x + 3 * v * v * u * c1.x + 3 * v * u * u * c2.x + u * u * u * G.x,
          v * v * v * B.y + 3 * v * v * u * c1.y + 3 * v * u * u * c2.y + u * u * u * G.y,
        ),
      );
    }
    toGhat = line.length;
    for (let d = 0.3; G.y + flow.y * d < 2.2; d += 0.3) line.push(G.clone().addScaledVector(flow, d));
    const bends = riverBends(line);
    ({ widths, shift } = riverShape(line, toGhat - 1, bends));
    water.geometry.dispose();
    water.geometry = riverGeometry(line, widths, shift);
    const banks = sandGeometry(line, widths, shift, bends, 0, meanderEnd + 8);
    sand.geometry.dispose();
    sand.geometry = banks.geo;
    sandSpots = banks.spots;
    lens = [0];
    for (let i = 1; i < line.length; i++) lens.push(lens[i - 1] + line[i].distanceTo(line[i - 1]));
    return B.x + 0.45; // trees, cows and the rest start past the river's last bend
  };
  return {
    lay,
    inRiver,
    inSand,
    at: riverAt,
    line: () => line,
    toGhat: () => toGhat,
    length: () => lens[lens.length - 1],
    toSteps: () => lens[Math.max(0, toGhat - 1)],
  };
}
