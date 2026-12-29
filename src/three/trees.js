// The trees, bushes and banana plants. Each maker gives { tree, crown }; the crown sways in the wind.
import { BufferGeometry, ConeGeometry, CylinderGeometry, DoubleSide, Float32BufferAttribute, Group, IcosahedronGeometry, Mesh, SphereGeometry } from "three";
import { mat, shadowy } from "./base";
import { mergeParts } from "./merge";

// --- Trees, bushes, flowers ---------------------------------------------------------------------
const LEAF_GREENS = ["#3f7d3a", "#4f8f3f", "#2f6b34", "#5c9a44"];

function makeTree(scale, seed) {
  const tree = new Group();
  const trunk = shadowy(new Mesh(new CylinderGeometry(0.05, 0.08, 0.6, 6), mat("#6b4226")));
  trunk.position.y = 0.3;
  tree.add(trunk);
  const crown = new Group();
  const blobs = [
    [0, 0.85, 0, 0.42],
    [0.28, 0.75, 0.05, 0.3],
    [-0.27, 0.78, -0.05, 0.32],
    [0.05, 1.12, 0, 0.3],
  ];
  blobs.forEach(([x, y, z, r], i) => {
    const leaf = shadowy(new Mesh(new IcosahedronGeometry(r, 0), mat(LEAF_GREENS[(i + seed) % LEAF_GREENS.length])));
    leaf.position.set(x, y, z);
    leaf.rotation.set(seed, i, seed * 0.5);
    crown.add(leaf);
  });
  // a few round yellow kadamba flowers
  for (let i = 0; i < 4; i++) {
    const bloom = new Mesh(new SphereGeometry(0.045, 6, 5), mat("#f5c518", { emissive: "#6b4f00", emissiveIntensity: 0.15 }));
    const a = seed * 2 + i * 1.7;
    bloom.position.set(Math.cos(a) * 0.36, 0.8 + (i % 2) * 0.25, Math.sin(a) * 0.2 + 0.25);
    crown.add(bloom);
  }
  tree.add(crown);
  tree.scale.setScalar(scale);
  return { tree, crown };
}

// --- More kinds of tree for the meadow: each gives { tree, crown }; the crown sways in the wind ---
// A long leaf or frond as one bent strip along +x: it rises from its base, arches over and droops
// (rise, droop); its half width at t (0 base … 1 tip) comes from w; comb (0–1) cuts its edges into
// leaflets. The edges hang a little below the midrib, as real leaves do.
function archedLeaf(len, rise, droop, w, comb = 0, steps = 12) {
  const pos = [];
  const index = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const x = len * t;
    const y = rise * Math.sin(Math.PI * t * 0.7) - droop * t * t;
    const hw = w(t) * (comb && i % 2 ? 1 - comb : 1);
    pos.push(x, y, 0, x, y - hw * 0.35, hw, x, y - hw * 0.35, -hw);
    if (i) {
      const a = (i - 1) * 3;
      const b = i * 3;
      index.push(a, b, a + 1, a + 1, b, b + 1, a, a + 2, b, b, a + 2, b + 2);
    }
  }
  const geo = new BufferGeometry();
  geo.setAttribute("position", new Float32BufferAttribute(pos, 3));
  geo.setIndex(index);
  geo.computeVertexNormals();
  return geo;
}
const FROND = archedLeaf(0.62, 0.14, 0.42, (t) => 0.11 * Math.sin(Math.PI * Math.min(1, 0.15 + t)), 0.6, 16);
const DEAD_FROND = archedLeaf(0.5, 0.02, 0.45, (t) => 0.08 * Math.sin(Math.PI * Math.min(1, 0.15 + t)), 0.6, 12);
const BANANA_LEAF = archedLeaf(0.5, 0.2, 0.22, (t) => 0.14 * Math.pow(Math.sin(Math.PI * t), 0.6), 0, 10);
const TORN_LEAF = archedLeaf(0.46, 0.16, 0.26, (t) => 0.13 * Math.pow(Math.sin(Math.PI * t), 0.6), 0.35, 10);

// A coconut palm: a tall slim ringed trunk curving up, a crown of long arching feathery fronds,
// a couple of old brown ones hanging, and a bunch of coconuts
function makePalm(scale, seed) {
  const tree = new Group();
  const barkA = mat("#8a6a45");
  const barkB = mat("#73573a");
  const lean = 0.035 + (seed % 4) * 0.025;
  const side = seed % 2 ? 1 : -1;
  let x = 0;
  let y = 0;
  for (let i = 0; i < 10; i++) {
    const a = lean * i * side;
    const r = 0.045 - i * 0.0017;
    const seg = shadowy(new Mesh(new CylinderGeometry(r * 0.92, i ? r : r * 1.35, 0.17, 7), i % 2 ? barkA : barkB));
    seg.position.set(x + Math.sin(a) * 0.085, y + Math.cos(a) * 0.085, 0);
    seg.rotation.z = -a;
    x += Math.sin(a) * 0.17;
    y += Math.cos(a) * 0.17;
    tree.add(seg);
  }
  const crown = new Group();
  crown.position.set(x, y, 0);
  const greens = [mat("#3f8a3a", { side: DoubleSide }), mat("#4f9a42", { side: DoubleSide })];
  for (let i = 0; i < 11; i++) {
    const frond = shadowy(new Mesh(FROND, greens[i % 2]));
    frond.rotation.set(0, (i / 11) * Math.PI * 2 + seed, 0.35 - (i % 3) * 0.18, "YZX");
    crown.add(frond);
  }
  const dead = mat("#9a7b45", { side: DoubleSide });
  for (let i = 0; i < 2; i++) {
    const frond = new Mesh(DEAD_FROND, dead);
    frond.rotation.set(0, seed * 1.3 + i * 2.6, -0.5, "YZX");
    frond.position.y = -0.04;
    crown.add(frond);
  }
  for (let i = 0; i < 5; i++) {
    const nut = new Mesh(new SphereGeometry(0.038, 7, 5), mat(i % 2 ? "#6b4a2a" : "#6f7a2c"));
    nut.position.set(Math.cos(i * 1.3 + seed) * 0.05, -0.06 - (i % 2) * 0.03, Math.sin(i * 1.3 + seed) * 0.05);
    crown.add(nut);
  }
  tree.add(crown);
  tree.scale.setScalar(scale);
  return { tree, crown };
}

// A tall slim ashoka (the mast tree): a column of drooping dark green tiers
function makeAshoka(scale, seed) {
  const tree = new Group();
  const trunk = shadowy(new Mesh(new CylinderGeometry(0.025, 0.04, 0.3, 5), mat("#5a3d24")));
  trunk.position.y = 0.15;
  tree.add(trunk);
  const crown = new Group();
  for (let i = 0; i < 6; i++) {
    const tier = shadowy(new Mesh(new ConeGeometry(0.2 - i * 0.022, 0.32, 7), mat(i % 2 ? "#2c5f30" : "#356b36")));
    tier.position.y = 0.32 + i * 0.19;
    tier.rotation.y = seed + i;
    crown.add(tier);
  }
  tree.add(crown);
  tree.scale.setScalar(scale);
  return { tree, crown };
}

// A big old mango tree: a thick trunk and a broad, dark, rounded crown
function makeMango(scale, seed) {
  const tree = new Group();
  const trunk = shadowy(new Mesh(new CylinderGeometry(0.07, 0.11, 0.55, 6), mat("#5b3a22")));
  trunk.position.y = 0.27;
  tree.add(trunk);
  const crown = new Group();
  const greens = ["#2f6b34", "#3a7a3a", "#285f2e"];
  [
    [0, 0.85, 0, 0.42],
    [0.38, 0.72, 0.08, 0.34],
    [-0.38, 0.74, -0.06, 0.35],
    [0.18, 1.05, -0.1, 0.32],
    [-0.16, 1.02, 0.12, 0.3],
    [0, 0.7, 0.28, 0.3],
  ].forEach(([x, y, z, r], i) => {
    const leaf = shadowy(new Mesh(new IcosahedronGeometry(r, 0), mat(greens[(i + seed) % greens.length])));
    leaf.position.set(x, y, z);
    leaf.scale.y = 0.8;
    leaf.rotation.set(seed, i, 0);
    crown.add(leaf);
  });
  tree.add(crown);
  tree.scale.setScalar(scale);
  return { tree, crown };
}

// A small round bush, some with pink flowers
function makeBush(scale, seed) {
  const tree = new Group();
  const crown = new Group();
  [
    [0, 0.16, 0, 0.18],
    [0.15, 0.11, 0.04, 0.13],
    [-0.14, 0.12, -0.03, 0.14],
  ].forEach(([x, y, z, r], i) => {
    const leaf = shadowy(new Mesh(new IcosahedronGeometry(r, 0), mat(LEAF_GREENS[(i + seed) % LEAF_GREENS.length])));
    leaf.position.set(x, y, z);
    leaf.rotation.set(seed, i, 0);
    crown.add(leaf);
  });
  if (seed % 2) {
    for (let i = 0; i < 6; i++) {
      const bloom = new Mesh(new SphereGeometry(0.03, 5, 4), mat("#e0559a"));
      const a = i * 1.1 + seed;
      bloom.position.set(Math.cos(a) * 0.16, 0.14 + (i % 3) * 0.06, Math.sin(a) * 0.1 + 0.08);
      crown.add(bloom);
    }
  }
  tree.add(crown);
  tree.scale.setScalar(scale);
  return { tree, crown };
}

// A clump of banana plants: soft green stems, big paddle leaves arching out (one or two torn or
// yellowing), and on the biggest a hanging bunch of green bananas with its purple flower
function makeBanana(scale, seed) {
  const tree = new Group();
  const crown = new Group(); // the whole clump sways a little, from the ground
  const stemMat = mat("#8a9a3e");
  const leafMats = [mat("#7cb342", { side: DoubleSide }), mat("#8bc34a", { side: DoubleSide }), mat("#b5b348", { side: DoubleSide })];
  const plants = [
    [0, 0, 1],
    [0.16, 0.08, 0.72],
    [-0.12, -0.1, 0.6],
  ].slice(0, 2 + (seed % 2));
  plants.forEach(([px, pz, size], k) => {
    const plant = new Group();
    plant.position.set(px, 0, pz);
    plant.scale.setScalar(size);
    plant.rotation.y = seed + k * 2;
    const stem = shadowy(new Mesh(new CylinderGeometry(0.04, 0.06, 0.46, 7), stemMat));
    stem.position.y = 0.23;
    plant.add(stem);
    for (let i = 0; i < 7; i++) {
      const old = i === 6;
      const leaf = shadowy(new Mesh(i % 3 === 2 ? TORN_LEAF : BANANA_LEAF, leafMats[old ? 2 : i % 2]));
      leaf.position.y = 0.44;
      leaf.rotation.set(0, (i / 7) * Math.PI * 2 + k, old ? -0.4 : 0.55 - (i % 3) * 0.2, "YZX");
      plant.add(leaf);
    }
    if (k === 0) {
      // the bunch, hanging from a bent stalk, and the purple flower at its tip
      const stalk = new Mesh(new CylinderGeometry(0.01, 0.01, 0.18, 4), stemMat);
      stalk.position.set(0.07, 0.38, 0);
      stalk.rotation.z = -0.9;
      plant.add(stalk);
      const fruit = mat("#a8b83a");
      for (let i = 0; i < 9; i++) {
        const finger = new Mesh(new CylinderGeometry(0.011, 0.009, 0.06, 4), fruit);
        const a = (i % 3) * 2.1;
        finger.position.set(0.13 + Math.cos(a) * 0.025, 0.31 - Math.floor(i / 3) * 0.035, Math.sin(a) * 0.025);
        finger.rotation.z = 0.4;
        plant.add(finger);
      }
      const bud = new Mesh(new ConeGeometry(0.022, 0.06, 6), mat("#6d2448"));
      bud.position.set(0.14, 0.2, 0);
      bud.rotation.z = Math.PI;
      plant.add(bud);
    }
    crown.add(plant);
  });
  tree.add(crown);
  tree.scale.setScalar(scale);
  return { tree, crown };
}

// The meadow's trees: kinds in turn, sizes varied (small bushes to big mango trees)
export const MEADOW_TREES = [
  ["kadamba", 0.95],
  ["palm", 1.0],
  ["banana", 1.0],
  ["mango", 1.15],
  ["palm", 1.15],
  ["bush", 1.0],
  ["ashoka", 0.95],
  ["banana", 0.9],
  ["palm", 0.9],
  ["kadamba", 0.75],
  ["mango", 0.85],
  ["palm", 1.2],
  ["banana", 1.1],
  ["bush", 0.8],
  ["palm", 1.05],
  ["kadamba", 1.15],
  ["ashoka", 1.1],
  ["banana", 0.85],
  ["palm", 0.95],
  ["mango", 1.3],
  ["bush", 1.2],
  ["palm", 1.1],
  ["kadamba", 0.85],
  ["banana", 1.0],
  ["palm", 1.0],
  ["ashoka", 0.8],
  ["mango", 1.0],
  ["banana", 1.05],
];
const TREE_MAKERS = { kadamba: makeTree, palm: makePalm, ashoka: makeAshoka, mango: makeMango, bush: makeBush, banana: makeBanana };

// One tree of the given kind, its parts joined into a few shapes
export const plantTree = (kind, size, seed) => mergeParts(TREE_MAKERS[kind](size, seed), "tree");
