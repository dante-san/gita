// Grass, flowers, leaves and tulsi pots.
import { BoxGeometry, BufferGeometry, DoubleSide, Float32BufferAttribute, Group, IcosahedronGeometry, Mesh } from "three";
import { mat, shadowy } from "./base";

export function makeTulsi() {
  const g = new Group();
  const pot = shadowy(new Mesh(new BoxGeometry(0.2, 0.18, 0.2), mat("#c2410c")));
  pot.position.y = 0.09;
  g.add(pot);
  const bush = shadowy(new Mesh(new IcosahedronGeometry(0.14, 0), mat("#2f6b34")));
  bush.position.y = 0.28;
  bush.scale.y = 1.3;
  g.add(bush);
  return g;
}

// --- Grass: three thin blades from one spot ------------------------------------------------------
export function grassGeometry() {
  const pos = [];
  for (const [lean, h] of [
    [-0.035, 0.11],
    [0.0, 0.14],
    [0.04, 0.1],
  ]) {
    pos.push(lean * 0.2 - 0.012, 0, 0, lean * 0.2 + 0.012, 0, 0, lean, h, 0);
  }
  const geo = new BufferGeometry();
  geo.setAttribute("position", new Float32BufferAttribute(pos, 3));
  geo.computeVertexNormals();
  return geo;
}

// --- Leaves ----------------------------------------------------------------------------------------
// A pointed leaf with a raised middle vein, standing up along +y
export function leafGeometry(len, wid) {
  const N = 6;
  const pos = [];
  const mid = (i) => [0, (i / N) * len, wid * 0.22 * Math.sin((Math.PI * i) / N)];
  const edge = (i, side) => {
    const t = i / N;
    return [side * wid * Math.pow(Math.sin(Math.PI * t), 0.8), t * len + wid * 0.15 * Math.sin(Math.PI * t), 0];
  };
  for (let i = 0; i < N; i++) {
    for (const side of [1, -1]) {
      const m0 = mid(i);
      const m1 = mid(i + 1);
      const e0 = edge(i, side);
      const e1 = edge(i + 1, side);
      pos.push(...m0, ...e0, ...e1, ...m0, ...e1, ...m1);
    }
  }
  const geo = new BufferGeometry();
  geo.setAttribute("position", new Float32BufferAttribute(pos, 3));
  geo.computeVertexNormals();
  return geo;
}

// A clump of big leaves fanning up from the bottom edge
export function makeLeafClump(seed) {
  const clump = new Group();
  const leaves = [];
  const count = 7;
  for (let i = 0; i < count; i++) {
    const len = 0.62 + ((i * 37 + seed * 11) % 10) / 24;
    const leaf = new Mesh(
      leafGeometry(len, 0.1 + (i % 3) * 0.015),
      mat(["#2f6b34", "#3f7d3a", "#4c8a3c", "#356f2f"][(i + seed) % 4], { side: DoubleSide }),
    );
    const tilt = -1.05 + (i / (count - 1)) * 2.1 + Math.sin(seed + i) * 0.12;
    leaf.rotation.set(-0.35, Math.sin(seed * 3 + i) * 0.5, tilt);
    leaf.position.set(Math.sin(i * 2.1 + seed) * 0.08, 0, (i % 2) * 0.04);
    leaf.receiveShadow = true;
    clump.add(leaf);
    leaves.push({ leaf, tilt, phase: seed * 1.3 + i * 0.7 });
  }
  return { clump, leaves };
}

// A small flower facing up: five petals round a centre. The petals take each flower's own colour;
// the centre stays warm yellow.
export function flowerGeometry() {
  const pos = [];
  const col = [];
  const add = (x, y, z, c) => {
    pos.push(x, y, z);
    col.push(...c);
  };
  const petal = [1, 1, 1];
  const centre = [1, 0.78, 0.25];
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const side = 0.42;
    const tip = [Math.cos(a) * 0.05, 0.008, Math.sin(a) * 0.05];
    const l = [Math.cos(a - side) * 0.024, 0.003, Math.sin(a - side) * 0.024];
    const r = [Math.cos(a + side) * 0.024, 0.003, Math.sin(a + side) * 0.024];
    add(0, 0, 0, petal);
    add(...l, petal);
    add(...tip, petal);
    add(0, 0, 0, petal);
    add(...tip, petal);
    add(...r, petal);
  }
  for (let i = 0; i < 6; i++) {
    const a0 = (i / 6) * Math.PI * 2;
    const a1 = ((i + 1) / 6) * Math.PI * 2;
    add(0, 0.012, 0, centre);
    add(Math.cos(a1) * 0.014, 0.01, Math.sin(a1) * 0.014, centre);
    add(Math.cos(a0) * 0.014, 0.01, Math.sin(a0) * 0.014, centre);
  }
  const geo = new BufferGeometry();
  geo.setAttribute("position", new Float32BufferAttribute(pos, 3));
  geo.setAttribute("color", new Float32BufferAttribute(col, 3));
  geo.computeVertexNormals();
  return geo;
}
