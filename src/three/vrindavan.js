// A small low-poly Vrindavan behind the header: Sri Mandir of Puri (the Odisha-style curved tower
// and stepped halls) with its saffron flag, on a stone ghat with steps down into the Yamuna, which
// winds across the meadow in big bends with sandbanks and passes under an old stone bridge. A
// boatman rows along it: where the boat is shows how far the reader is through the Gita. Devotees
// in saffron do sankirtan in the meadow and one does aarti at the ghat. Kadamba trees, tulsi,
// flowers, cows that walk and graze, birds, far mountains rising out of the mist and above the
// clouds, leafy plants along the bottom and leaves drifting in the wind.
// Seen from above at 30°, like an isometric game, with the temple turned to its side. A breeze
// with gusts moves the grass, trees, leaves, flag and clouds together. The scene itself stays
// still; the sun leans gently towards the mouse, the shadows follow it and the clouds slide a little.
// Colours come from the verse's mood (CSS variables on <html>).
//
// Kept light: one directional light with one shadow map, simple shapes, at most 1.5× pixels,
// and drawing stops while the header is off screen or the tab is hidden.
import {
  AdditiveBlending,
  BoxGeometry,
  BufferGeometry,
  CanvasTexture,
  CapsuleGeometry,
  CircleGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  DirectionalLight,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  HemisphereLight,
  IcosahedronGeometry,
  InstancedMesh,
  LatheGeometry,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  MeshStandardMaterial,
  Object3D,
  OrthographicCamera,
  PCFSoftShadowMap,
  PlaneGeometry,
  RingGeometry,
  Scene,
  SphereGeometry,
  Sprite,
  SpriteMaterial,
  SRGBColorSpace,
  TorusGeometry,
  Vector2,
  Vector3,
  WebGLRenderer,
} from "three";

const VIEW_H = 3.6; // world units visible top to bottom
const TARGET = new Vector3(0, 1.57, 0);
const CAM_DIST = 20.485; // camera distance from TARGET
const CAM_TILT = Math.PI / 6; // the camera looks down 30°, like an isometric game
// Height y at depth z that shows at screen height sy (-1.8 bottom … 1.8 top), camera straight on
const yAt = (sy, z) => TARGET.y + (sy + Math.sin(CAM_TILT) * z) / Math.cos(CAM_TILT);

const mat = (color, extra = {}) => new MeshStandardMaterial({ color, roughness: 0.85, flatShading: true, ...extra });
const shadowy = (mesh, cast = true, receive = true) => {
  mesh.castShadow = cast;
  mesh.receiveShadow = receive;
  return mesh;
};

// --- Shapes for Odisha temples --------------------------------------------------------------------
// Ground plan of a pancha-ratha temple: each face steps out twice towards its middle
// (corner, side and centre parts), which gives the tower its upright ribs.
const FACE = [
  [1, -1],
  [1, -0.64],
  [1.05, -0.64],
  [1.05, -0.32],
  [1.12, -0.32],
  [1.12, 0.32],
  [1.05, 0.32],
  [1.05, 0.64],
  [1, 0.64],
];
const PLAN = [];
for (let f = 0; f < 4; f++) {
  const c = Math.cos((f * Math.PI) / 2);
  const s = Math.sin((f * Math.PI) / 2);
  for (const [x, z] of FACE) PLAN.push([x * c - z * s, x * s + z * c]);
}

// Stack the plan into a solid: rings are [height, half-width]; a ring at the same height as the
// one before makes a ledge. Closed on top.
function loft(rings) {
  const pos = [];
  const n = PLAN.length;
  const at = (j, r) => [PLAN[j % n][0] * r[1], r[0], PLAN[j % n][1] * r[1]];
  for (let r = 0; r < rings.length - 1; r++) {
    for (let j = 0; j < n; j++) {
      const a = at(j, rings[r]);
      const b = at(j + 1, rings[r]);
      const c = at(j + 1, rings[r + 1]);
      const d = at(j, rings[r + 1]);
      pos.push(...a, ...b, ...c, ...a, ...c, ...d);
    }
  }
  const top = rings[rings.length - 1];
  for (let j = 0; j < n; j++) pos.push(0, top[0], 0, ...at(j + 1, top), ...at(j, top));
  const geo = new BufferGeometry();
  geo.setAttribute("position", new Float32BufferAttribute(pos, 3));
  geo.computeVertexNormals();
  return geo;
}

// Lathe whose every other edge is pulled in: the ribbed stone disc (amalaka) and bell tops
function ribbed(points, segments, dip) {
  const geo = new LatheGeometry(
    points.map(([r, y]) => new Vector2(r, y)),
    segments,
  );
  const p = geo.attributes.position;
  const perRow = points.length;
  for (let i = 0; i < p.count; i++) {
    if (Math.floor(i / perRow) % 2) {
      p.setX(i, p.getX(i) * (1 - dip));
      p.setZ(i, p.getZ(i) * (1 - dip));
    }
  }
  geo.computeVertexNormals();
  return geo;
}

// --- Temple: Sri Mandir, Puri -----------------------------------------------------------------------
// The tall rekha tower (bada walls, then the gandi curving in hard near the top, cut into storeys),
// the ribbed amalaka disc, the skull cap, the golden pot, the Nila Chakra wheel and the flag.
// In front, three pidha halls (jagamohana, nata mandira, bhoga mandapa): stacked stone tiers in two
// groups, topped with a ribbed bell and a pot, each lower than the one behind.
function makeTemple() {
  const temple = new Group();
  const stone = mat("#efe4d0", { side: DoubleSide });
  const stoneDark = mat("#d9c7a8", { side: DoubleSide });
  const gold = mat("#d4a017", { metalness: 0.45, roughness: 0.35 });
  const door = mat("#7c2d12");

  // Raised ground the temples stand on
  const base = shadowy(new Mesh(new BoxGeometry(3.55, 0.12, 1.45), mat("#c9a27a")));
  base.position.set(0.88, 0.06, -0.05);
  temple.add(base);

  // Main tower
  const W = 0.5;
  const rings = [];
  const add = (y, s) => rings.push([y, s * W]);
  // walls with mouldings at the foot and the top
  add(0.12, 1.05);
  add(0.17, 1.05);
  add(0.17, 0.99);
  add(0.22, 0.99);
  add(0.22, 1.0);
  add(0.58, 1.0);
  add(0.58, 1.05);
  add(0.64, 1.05);
  add(0.64, 0.97);
  add(0.72, 0.97);
  // the curved spire, ten storeys, each marked by a groove
  const G0 = 0.72;
  const GH = 1.64;
  const gs = (u) => 0.97 * (1 - 0.6 * Math.pow(u, 2.2));
  for (let k = 0; k < 10; k++) {
    const u0 = k / 10;
    const u1 = (k + 1) / 10;
    const y0 = G0 + u0 * GH;
    add(y0, gs(u0) * 0.94);
    add(y0 + 0.022, gs(u0) * 0.94);
    add(y0 + 0.022, gs(u0));
    add(G0 + ((u0 + u1) / 2) * GH, gs((u0 + u1) / 2));
    add(G0 + u1 * GH, gs(u1));
  }
  const tower = new Group();
  tower.add(shadowy(new Mesh(loft(rings), stone)));
  const topY = G0 + GH; // 2.36
  // little seated lions at the four corners under the disc
  for (const [x, z] of [
    [1, 1],
    [1, -1],
    [-1, 1],
    [-1, -1],
  ]) {
    const lion = shadowy(new Mesh(new BoxGeometry(0.05, 0.07, 0.05), stoneDark));
    lion.position.set(x * 0.19, topY + 0.02, z * 0.19);
    tower.add(lion);
  }
  const neck = shadowy(new Mesh(new CylinderGeometry(0.14, 0.17, 0.05, 10), stoneDark));
  neck.position.y = topY + 0.025;
  tower.add(neck);
  const amalaka = shadowy(
    new Mesh(
      ribbed(
        [
          [0, 0],
          [0.22, 0],
          [0.29, 0.035],
          [0.3, 0.075],
          [0.24, 0.12],
          [0, 0.12],
        ],
        24,
        0.09,
      ),
      stone,
    ),
  );
  amalaka.position.y = topY + 0.05;
  tower.add(amalaka);
  const cap = shadowy(new Mesh(new SphereGeometry(0.15, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2), stone));
  cap.scale.y = 0.6;
  cap.position.y = topY + 0.17;
  tower.add(cap);
  const pot = shadowy(
    new Mesh(
      new LatheGeometry(
        [
          [0, 0],
          [0.05, 0],
          [0.085, 0.05],
          [0.075, 0.1],
          [0.035, 0.13],
          [0.045, 0.16],
          [0, 0.17],
        ].map(([r, y]) => new Vector2(r, y)),
        12,
      ),
      gold,
    ),
  );
  pot.position.y = topY + 0.25;
  tower.add(pot);
  // Nila Chakra: the blue wheel with eight spokes, facing out
  const chakra = new Group();
  const blue = mat("#5b7fa6", { metalness: 0.5, roughness: 0.4 });
  chakra.add(shadowy(new Mesh(new TorusGeometry(0.12, 0.02, 6, 24), blue)));
  for (let i = 0; i < 4; i++) {
    const spoke = new Mesh(new BoxGeometry(0.24, 0.013, 0.013), blue);
    spoke.rotation.z = (i * Math.PI) / 4;
    chakra.add(spoke);
  }
  chakra.position.y = topY + 0.55;
  tower.add(chakra);
  const pole = shadowy(new Mesh(new CylinderGeometry(0.013, 0.013, 0.6, 6), mat("#6b3a1f")));
  pole.position.y = 3.06;
  tower.add(pole);
  tower.position.set(-0.2, 0, -0.1);
  temple.add(tower);

  // Pidha halls
  const hall = (x, w, wallH, perGroup) => {
    const g = new Group();
    const r = [];
    const a = (y, s) => r.push([y, s * w]);
    a(0.12, 1.05);
    a(0.17, 1.05);
    a(0.17, 1.0);
    a(0.12 + wallH, 1.0);
    a(0.12 + wallH, 1.1);
    let y = 0.12 + wallH;
    let s = 1.1;
    const tiers = perGroup * 2;
    const step = (1.1 - 0.5) / tiers;
    for (let gIdx = 0; gIdx < 2; gIdx++) {
      for (let i = 0; i < perGroup; i++) {
        a(y + 0.04, s); // front of the tier
        a(y + 0.04, s - step - 0.05); // its top, stepping in
        y += 0.04 + (i === perGroup - 1 ? 0.06 : 0.014); // a taller gap between the two groups
        a(y, s - step - 0.05);
        s -= step;
        a(y, s);
      }
    }
    a(y, 0.45);
    a(y + 0.04, 0.45);
    g.add(shadowy(new Mesh(loft(r), stone)));
    // ribbed bell, small disc and pot on top
    const bell = shadowy(
      new Mesh(
        ribbed(
          [
            [0.62 * w, 0],
            [0.64 * w, 0.02],
            [0.56 * w, 0.08],
            [0.42 * w, 0.17],
            [0.24 * w, 0.24],
            [0.08 * w, 0.27],
            [0, 0.272],
          ],
          16,
          0.06,
        ),
        stone,
      ),
    );
    bell.position.y = y + 0.04;
    g.add(bell);
    const disc = shadowy(new Mesh(ribbed([[0, 0], [0.14 * w, 0], [0.2 * w, 0.03], [0.14 * w, 0.06], [0, 0.06]], 16, 0.1), stone));
    disc.position.y = y + 0.31;
    g.add(disc);
    const top = shadowy(new Mesh(new SphereGeometry(0.035, 8, 6), gold));
    top.scale.y = 1.4;
    top.position.y = y + 0.4;
    g.add(top);
    const d = new Mesh(new BoxGeometry(w * 0.3, wallH * 0.62, 0.02), door);
    d.position.set(0, 0.17 + wallH * 0.31, w * 1.12 + 0.012);
    g.add(d);
    g.position.set(x, 0, -0.1);
    temple.add(g);
  };
  hall(0.78, 0.4, 0.4, 4); // jagamohana
  hall(1.6, 0.3, 0.3, 3); // nata mandira
  hall(2.25, 0.26, 0.26, 3); // bhoga mandapa

  // The flag: the same cloth and the same wave as the drawn temple shown on simpler devices
  // (src/components/TempleScene.jsx): saffron fading to amber, with a red stripe inside, the wave
  // growing from the pole to the tip. Sizes below are that drawing's units, scaled to the scene.
  const POLE_X = -0.2 + 0.013;
  const POLE_TOP = 3.36;
  const LEN = 44;
  const FLAG_H = 16;
  const STEPS = 28;
  const S = 1.15 / LEN; // drawing units -> scene units

  const makeCloth = (inner, colors, z) => {
    const geo = new BufferGeometry();
    const verts = new Float32Array((STEPS + 1) * 2 * 3);
    const cols = new Float32Array((STEPS + 1) * 2 * 3);
    const index = [];
    const a = new Color(colors[0]);
    const b = new Color(colors[1]);
    for (let i = 0; i <= STEPS; i++) {
      const c = a.clone().lerp(b, i / STEPS);
      cols.set([c.r, c.g, c.b, c.r, c.g, c.b], i * 6);
      if (i < STEPS) {
        const k = i * 2;
        index.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
      }
    }
    geo.setAttribute("position", new Float32BufferAttribute(verts, 3));
    geo.setAttribute("color", new Float32BufferAttribute(cols, 3));
    geo.setIndex(index);
    const mesh = new Mesh(geo, new MeshLambertMaterial({ vertexColors: true, side: DoubleSide }));
    mesh.castShadow = true;
    mesh.position.set(POLE_X, 0, -0.1 + z);
    mesh.rotation.y = Math.PI / 4; // the temple is turned 45°; the flag still flies with the wind, to the right
    temple.add(mesh);
    return { geo, inner };
  };
  const cloths = [makeCloth(0, ["#ea580c", "#f59e0b"], 0.01), makeCloth(5, ["#b91c1c", "#c2410c"], 0.016)];

  const waveFlag = (time) => {
    for (const { geo, inner } of cloths) {
      const pos = geo.attributes.position;
      for (let i = 0; i <= STEPS; i++) {
        const f = i / STEPS;
        const phase = f * 5.2 - time * 5.5;
        const sway = Math.sin(phase) * 2.6 * f + Math.sin(f * 2.3 - time * 3.1) * 1.2 * f;
        // the cloth bunches up a little where the wave folds back
        const x = (f * LEN - Math.abs(Math.cos(phase)) * 0.9 * f) * S;
        const height = (FLAG_H - inner * 2.2) * (1 - f * 0.92) * S;
        const top = POLE_TOP - (inner + sway + f * 2.2) * S;
        const z = Math.sin(phase) * 0.035 * f; // a little depth so the light catches the folds
        pos.setXYZ(i * 2, x, top, z);
        pos.setXYZ(i * 2 + 1, x, top - height, z);
      }
      pos.needsUpdate = true;
      geo.computeVertexNormals();
      geo.computeBoundingSphere();
    }
  };
  waveFlag(0);
  return { temple, waveFlag };
}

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
const MEADOW_TREES = [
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

// --- A spotted deer (chital), bow towards +x; legs swing from the hips; a fawn is smaller, no antlers
function makeDeer(fawn) {
  const deer = new Group();
  const coat = mat("#b5713a");
  const pale = mat("#f3e6d2");
  const body = new Group();
  const trunk = shadowy(new Mesh(new BoxGeometry(0.34, 0.13, 0.12), coat));
  trunk.position.y = 0.3;
  body.add(trunk);
  const belly = new Mesh(new BoxGeometry(0.28, 0.03, 0.1), pale);
  belly.position.y = 0.235;
  body.add(belly);
  for (let i = 0; i < 8; i++) {
    for (const z of [0.061, -0.061]) {
      const spot = new Mesh(new BoxGeometry(0.022, 0.022, 0.004), pale);
      spot.position.set(-0.13 + i * 0.035, 0.31 + (i % 2) * 0.03, z);
      body.add(spot);
    }
  }
  const tail = new Mesh(new BoxGeometry(0.04, 0.05, 0.03), pale);
  tail.position.set(-0.18, 0.33, 0);
  tail.rotation.z = 0.5;
  body.add(tail);
  const neck = shadowy(new Mesh(new CylinderGeometry(0.028, 0.035, 0.16, 5), coat));
  neck.position.set(0.17, 0.39, 0);
  neck.rotation.z = -0.55;
  body.add(neck);
  const head = new Group();
  head.position.set(0.22, 0.46, 0);
  const face = shadowy(new Mesh(new BoxGeometry(0.11, 0.055, 0.055), coat));
  face.position.x = 0.04;
  head.add(face);
  const nose = new Mesh(new BoxGeometry(0.02, 0.03, 0.04), mat("#3a2a1e"));
  nose.position.x = 0.1;
  head.add(nose);
  for (const z of [0.03, -0.03]) {
    const ear = new Mesh(new ConeGeometry(0.018, 0.06, 4), coat);
    ear.position.set(-0.01, 0.04, z * 1.4);
    ear.rotation.x = z > 0 ? 0.6 : -0.6;
    head.add(ear);
    if (!fawn) {
      const beam = new Mesh(new CylinderGeometry(0.005, 0.007, 0.16, 4), mat("#d8c7a0"));
      beam.position.set(-0.02, 0.1, z);
      beam.rotation.set(z > 0 ? 0.3 : -0.3, 0, 0.35);
      const tine = new Mesh(new CylinderGeometry(0.004, 0.005, 0.06, 4), mat("#d8c7a0"));
      tine.position.set(0.02, 0.07, z * 1.2);
      tine.rotation.z = -0.5;
      head.add(beam, tine);
    }
  }
  body.add(head);
  deer.add(body);
  const legs = [
    [0.13, 0.04, 1],
    [0.13, -0.04, 1],
    [-0.13, 0.04, -1],
    [-0.13, -0.04, -1],
  ].map(([x, z, front]) => {
    const hip = new Group();
    const leg = shadowy(new Mesh(new CylinderGeometry(0.014, 0.011, 0.24, 4), coat));
    leg.position.y = -0.12;
    hip.add(leg);
    hip.position.set(x, 0.25, z);
    body.add(hip);
    return { hip, front };
  });
  if (fawn) deer.scale.setScalar(0.7);
  return { deer, body, head, legs };
}

// --- A peacock, bow towards +x: a blue body and neck, a crest, and a long train that opens into
// a fan of eyed feathers
function makePeacock() {
  const bird = new Group();
  const blue = mat("#1e4fa8");
  const body = shadowy(new Mesh(new SphereGeometry(0.065, 8, 6), blue));
  body.scale.set(1.4, 1, 1);
  body.position.y = 0.16;
  bird.add(body);
  const neck = shadowy(new Mesh(new CylinderGeometry(0.02, 0.03, 0.13, 6), blue));
  neck.position.set(0.07, 0.24, 0);
  neck.rotation.z = -0.35;
  bird.add(neck);
  const head = new Group();
  head.position.set(0.1, 0.31, 0);
  head.add(new Mesh(new SphereGeometry(0.028, 7, 5), blue));
  const beak = new Mesh(new ConeGeometry(0.008, 0.03, 4), mat("#c9b08a"));
  beak.position.x = 0.035;
  beak.rotation.z = -Math.PI / 2;
  head.add(beak);
  for (let i = 0; i < 3; i++) {
    const quill = new Mesh(new CylinderGeometry(0.002, 0.002, 0.045, 3), blue);
    quill.position.set(-0.005, 0.045, (i - 1) * 0.008);
    quill.rotation.z = 0.2;
    const tip = new Mesh(new SphereGeometry(0.007, 4, 3), blue);
    tip.position.set(-0.01, 0.07, (i - 1) * 0.008);
    head.add(quill, tip);
  }
  bird.add(head);
  const legs = [0.025, -0.025].map((z, i) => {
    const hip = new Group();
    const leg = new Mesh(new CylinderGeometry(0.006, 0.006, 0.11, 4), mat("#9a8a74"));
    leg.position.y = -0.055;
    hip.add(leg);
    hip.position.set(0, 0.11, z);
    bird.add(hip);
    return { hip, phase: i * Math.PI };
  });
  const fan = new Group();
  fan.position.set(-0.08, 0.17, 0);
  const featherMat = mat("#2f7d4a");
  const eyeMat = mat("#1d3f8f");
  const ringMat = mat("#d4a017");
  const feathers = [];
  for (let i = 0; i < 13; i++) {
    const pivot = new Group();
    const vane = new Mesh(new BoxGeometry(0.03, 0.36, 0.004), featherMat);
    vane.position.y = 0.18;
    const ring = new Mesh(new SphereGeometry(0.03, 6, 4), ringMat);
    ring.scale.z = 0.25;
    ring.position.y = 0.34;
    const eye = new Mesh(new SphereGeometry(0.018, 6, 4), eyeMat);
    eye.scale.z = 0.3;
    eye.position.set(0, 0.34, 0.006);
    pivot.add(vane, ring, eye);
    fan.add(pivot);
    feathers.push({ pivot, a: -1.35 + (i / 12) * 2.7 });
  }
  bird.add(fan);
  return { bird, head, legs, feathers };
}

// --- Life on the water ------------------------------------------------------------------------------
// An egret: white, long legs, an S-shaped neck and a yellow bill; bow towards +x. Its wings fold
// down along its sides and open to fly.
function makeEgret() {
  const bird = new Group();
  const white = mat("#f8f8f4");
  const body = shadowy(new Mesh(new SphereGeometry(0.05, 8, 6), white));
  body.scale.set(1.6, 0.9, 0.85);
  body.position.y = 0.2;
  body.rotation.z = 0.25;
  bird.add(body);
  const neck = new Group();
  neck.position.set(0.06, 0.22, 0);
  const lower = shadowy(new Mesh(new CylinderGeometry(0.012, 0.016, 0.1, 5), white));
  lower.position.set(0.012, 0.05, 0);
  lower.rotation.z = -0.3;
  const upper = shadowy(new Mesh(new CylinderGeometry(0.011, 0.012, 0.08, 5), white));
  upper.position.set(0.008, 0.12, 0);
  upper.rotation.z = 0.35;
  const head = new Group();
  head.position.set(0.0, 0.165, 0);
  head.add(new Mesh(new SphereGeometry(0.02, 7, 5), white));
  const bill = new Mesh(new ConeGeometry(0.006, 0.07, 4), mat("#e8b923"));
  bill.position.x = 0.045;
  bill.rotation.z = -Math.PI / 2;
  head.add(bill);
  neck.add(lower, upper, head);
  bird.add(neck);
  const legs = new Group();
  for (const z of [0.015, -0.015]) {
    const leg = new Mesh(new CylinderGeometry(0.005, 0.005, 0.17, 4), mat("#2a2a2a"));
    leg.position.set(-0.01, 0.085, z);
    legs.add(leg);
  }
  bird.add(legs);
  const wings = [1, -1].map((side) => {
    const pivot = new Group();
    pivot.position.set(0, 0.225, side * 0.035);
    const wing = shadowy(new Mesh(new BoxGeometry(0.13, 0.006, 0.12), white));
    wing.position.set(-0.01, 0, side * 0.06);
    pivot.add(wing);
    bird.add(pivot);
    return { pivot, side };
  });
  return { bird, neck, legs, wings };
}

// A duck swimming, bow towards +x; a duckling is smaller and yellow
function makeDuck(duckling) {
  const duck = new Group();
  const body = shadowy(new Mesh(new SphereGeometry(0.035, 8, 6), mat(duckling ? "#e3c85a" : "#7a6650")));
  body.scale.set(1.6, 0.75, 1);
  body.position.y = 0.02;
  duck.add(body);
  const tail = new Mesh(new ConeGeometry(0.018, 0.04, 5), mat(duckling ? "#e3c85a" : "#5f4d3a"));
  tail.position.set(-0.055, 0.035, 0);
  tail.rotation.z = 2.0;
  duck.add(tail);
  const head = shadowy(new Mesh(new SphereGeometry(0.021, 7, 5), mat(duckling ? "#ecd56c" : "#3f5a3a")));
  head.position.set(0.045, 0.058, 0);
  duck.add(head);
  const bill = new Mesh(new BoxGeometry(0.026, 0.008, 0.015), mat("#e08a2a"));
  bill.position.set(0.069, 0.052, 0);
  duck.add(bill);
  duck.scale.setScalar(duckling ? 0.8 : 1.35);
  return duck;
}

// A small clay lamp (diya) floating on a leaf, its flame glowing
function makeDiya(glowMat) {
  const diya = new Group();
  const plate = new Mesh(new CircleGeometry(0.045, 8), mat("#3f7a34", { side: DoubleSide }));
  plate.rotation.x = -Math.PI / 2;
  plate.position.y = 0.003;
  diya.add(plate);
  const bowl = new Mesh(new CylinderGeometry(0.026, 0.017, 0.016, 8), mat("#b5532a"));
  bowl.position.y = 0.011;
  diya.add(bowl);
  const flame = new Mesh(new ConeGeometry(0.007, 0.024, 5), new MeshBasicMaterial({ color: "#ffd27a" }));
  flame.position.y = 0.03;
  diya.add(flame);
  const glow = new Sprite(glowMat);
  glow.position.y = 0.032;
  glow.scale.setScalar(0.16);
  diya.add(glow);
  return { diya, flame, glow };
}

// Lotus leaves (flat, with a notch) and lotus flowers (petals and a golden heart), many drawn at once
const PAD_GEO = new CircleGeometry(0.075, 12, 0.35, Math.PI * 2 - 0.35).rotateX(-Math.PI / 2);
const PETAL_GEO = new SphereGeometry(0.028, 6, 4).scale(0.5, 1.5, 0.25).translate(0, 0.038, 0);

function makeTulsi() {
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

// --- Cows: the simple blocky ones, a white and a brown; they walk, stop to graze, walk on ------------
function makeCow(color) {
  const cow = new Group();
  const hide = mat(color);
  const body = new Group(); // everything above the legs
  const trunk = shadowy(new Mesh(new BoxGeometry(0.46, 0.22, 0.2), hide));
  trunk.position.y = 0.27;
  body.add(trunk);
  const hump = shadowy(new Mesh(new BoxGeometry(0.1, 0.07, 0.12), hide));
  hump.position.set(0.15, 0.4, 0);
  body.add(hump);
  const head = new Group();
  const face = shadowy(new Mesh(new BoxGeometry(0.15, 0.12, 0.12), hide));
  face.position.set(0.06, 0, 0);
  head.add(face);
  for (const z of [0.045, -0.045]) {
    const horn = new Mesh(new ConeGeometry(0.015, 0.08, 5), mat("#e7d8b8"));
    horn.position.set(0.02, 0.09, z);
    horn.rotation.z = -0.3;
    head.add(horn);
  }
  head.position.set(0.27, 0.32, 0);
  body.add(head);
  const tail = new Mesh(new CylinderGeometry(0.008, 0.008, 0.2, 4), hide);
  tail.position.set(-0.24, 0.24, 0);
  tail.rotation.z = 0.35;
  body.add(tail);
  cow.add(body);
  // legs swing from the top; front-left with back-right, front-right with back-left
  const legs = [
    [0.17, 0.07, 0],
    [0.17, -0.07, Math.PI],
    [-0.17, 0.07, Math.PI],
    [-0.17, -0.07, 0],
  ].map(([x, z, phase]) => {
    const hip = new Group();
    const leg = shadowy(new Mesh(new CylinderGeometry(0.025, 0.022, 0.18, 5), hide));
    leg.position.y = -0.09;
    hip.add(leg);
    hip.position.set(x, 0.18, z);
    cow.add(hip);
    return { hip, phase };
  });
  return { cow, body, head, tail, legs };
}

// --- The boat: an old wooden country boat with a straw canopy; one man rows it ---------------------
// Bow towards +x. Oars and the rower's arms swing on pivots; the rowing is done in rowBoat.
function makeBoat() {
  const boat = new Group();
  const L = 0.62;
  const H = 0.08;
  const W = 0.2;
  const geo = new BoxGeometry(L, H, W, 10, 2, 2);
  const pos = geo.attributes.position;
  const colors = [];
  const dark = new Color("#5b3a22");
  const rim = new Color("#9a6b3f");
  const c = new Color();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const u = x / (L / 2);
    const narrow = 1 - 0.88 * u * u; // pointed at both ends
    const up = y > 0 ? 0.07 * u ** 4 : 0.035 * u ** 4; // bow and stern rise
    pos.setXYZ(i, x, y + up, z * narrow * (y < 0 ? 0.62 : 1));
    c.copy(dark).lerp(rim, y > 0 ? 1 : 0);
    colors.push(c.r, c.g, c.b);
  }
  geo.setAttribute("color", new Float32BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  const hull = shadowy(new Mesh(geo, mat("#ffffff", { vertexColors: true })));
  hull.position.y = 0.025;
  boat.add(hull);

  // curved straw canopy in the middle
  const canopy = new Mesh(new CylinderGeometry(0.075, 0.075, 0.17, 10, 1, true, 0, Math.PI), mat("#c9a25e", { side: DoubleSide }));
  canopy.rotation.z = Math.PI / 2;
  canopy.position.set(0.06, 0.07, 0);
  canopy.castShadow = true;
  boat.add(canopy);

  // the boatman at the back: white kurta, a red cloth tied round his head
  const man = new Group();
  const kurta = shadowy(new Mesh(new CylinderGeometry(0.032, 0.042, 0.11, 6), mat("#f3efe6")));
  kurta.position.y = 0.04;
  const head = shadowy(new Mesh(new SphereGeometry(0.028, 8, 6), mat("#7a4a2a")));
  head.position.y = 0.12;
  const gamcha = new Mesh(new TorusGeometry(0.026, 0.009, 4, 10), mat("#b91c1c"));
  gamcha.rotation.x = Math.PI / 2;
  gamcha.position.y = 0.133;
  man.add(kurta, head, gamcha);
  man.position.set(-0.2, 0.07, 0);
  boat.add(man);

  // two long oars resting in the rowlocks, and the arms that pull them
  const shaft = new CylinderGeometry(0.006, 0.006, 0.42, 4);
  shaft.rotateX(Math.PI / 2);
  shaft.translate(0, 0, 0.15);
  const blade = new BoxGeometry(0.035, 0.005, 0.08);
  blade.translate(0, 0, 0.34);
  const wood = mat("#8a6136");
  const oars = [1, -1].map((side) => {
    const pivot = new Group();
    const oar = new Group();
    oar.add(new Mesh(shaft, wood), new Mesh(blade, wood));
    oar.scale.z = side; // the right oar points the other way
    oar.children.forEach((m) => (m.castShadow = true));
    pivot.add(oar);
    pivot.position.set(-0.09, 0.085, side * 0.085);
    boat.add(pivot);
    return { pivot, side };
  });
  const arms = [1, -1].map((side) => {
    const arm = new Group();
    const m = new Mesh(new CylinderGeometry(0.01, 0.009, 0.1, 4), mat("#7a4a2a"));
    m.rotation.x = Math.PI / 2;
    m.position.z = side * 0.05;
    arm.add(m);
    arm.position.set(0, 0.08, side * 0.025);
    man.add(arm);
    return arm;
  });
  // the tip of each oar, for the ripples
  const tips = oars.map(({ pivot, side }) => {
    const tip = new Object3D();
    tip.position.set(0, 0, side * 0.34);
    pivot.add(tip);
    return tip;
  });
  return { boat, man, oars, arms, tips };
}

// --- Devotees in gerua (saffron) cloth: a dhoti, a chaddar over the shoulder, shaved head, shikha ---
// kind: "arms" (arms raised in kirtan), "drum" (a mridanga across the waist), "kartal" (small
// cymbals), "aarti" (a lamp in the right hand). Faces +z.
function makeDevotee(kind, shade) {
  const person = new Group();
  const body = new Group();
  person.add(body);
  const robe = mat(shade);
  const skin = mat("#a86b45");
  const dhoti = shadowy(new Mesh(new CylinderGeometry(0.048, 0.064, 0.2, 7), robe));
  dhoti.position.y = 0.1;
  const chaddar = shadowy(new Mesh(new CylinderGeometry(0.04, 0.05, 0.13, 7), mat(new Color(shade).offsetHSL(0, 0, 0.06))));
  chaddar.position.y = 0.265;
  const head = shadowy(new Mesh(new SphereGeometry(0.04, 8, 6), skin));
  head.position.y = 0.375;
  const shikha = new Mesh(new ConeGeometry(0.01, 0.035, 4), mat("#2b1d14"));
  shikha.position.set(0, 0.42, -0.028);
  shikha.rotation.x = -0.5;
  const tilak = new Mesh(new BoxGeometry(0.01, 0.024, 0.004), mat("#fff7e0"));
  tilak.position.set(0, 0.385, 0.039);
  body.add(dhoti, chaddar, head, shikha, tilak);
  const arms = [1, -1].map((side) => {
    const arm = new Group();
    const m = shadowy(new Mesh(new CylinderGeometry(0.014, 0.012, 0.13, 5), skin));
    m.position.y = -0.065;
    arm.add(m);
    arm.position.set(side * 0.056, 0.315, 0);
    body.add(arm);
    return arm;
  });
  const gold = mat("#d4a017", { metalness: 0.45, roughness: 0.35 });
  if (kind === "drum") {
    const drum = shadowy(new Mesh(new CylinderGeometry(0.034, 0.042, 0.14, 8), mat("#7c3f1d")));
    drum.rotation.z = Math.PI / 2;
    drum.position.set(0, 0.2, 0.065);
    body.add(drum);
  }
  if (kind === "kartal") {
    arms.forEach((arm) => {
      const cymbal = new Mesh(new CylinderGeometry(0.016, 0.016, 0.004, 8), gold);
      cymbal.position.y = -0.13;
      arm.add(cymbal);
    });
  }
  if (kind === "aarti") {
    const lamp = new Mesh(new SphereGeometry(0.018, 6, 5), new MeshBasicMaterial({ color: "#ffcf6b" }));
    lamp.position.y = -0.14;
    arms[0].add(lamp);
  }
  person.scale.setScalar(1.1);
  return { person, body, arms, kind };
}

// "♪ ♫" and "हरे कृष्ण" floating up from the kirtan
function chantTexture(text) {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 64;
  const g = c.getContext("2d");
  g.font = '600 38px "Nirmala UI", "Noto Sans Devanagari", "Mangal", serif';
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.shadowColor = "rgba(120, 50, 0, 0.6)";
  g.shadowBlur = 6;
  g.fillStyle = "#fff4d6";
  g.fillText(text, 128, 34);
  const tex = new CanvasTexture(c);
  tex.colorSpace = SRGBColorSpace;
  return tex;
}

// --- Grass: three thin blades from one spot ------------------------------------------------------
function grassGeometry() {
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
function leafGeometry(len, wid) {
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
function makeLeafClump(seed) {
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

// --- Far mountains, mist and clouds ------------------------------------------------------------------
// One mountain range: a jagged ridge line that sinks into mist at its foot. Colours are worked out
// in paintRange, so they can follow the mood.
const RANGE_W = 96;
function makeRange({ z, foot, top, step, seed, peaks }) {
  const baseY = yAt(foot, z);
  const height = (top - foot) / Math.cos(CAM_TILT);
  const xs = [];
  const ys = [];
  for (let x = -RANGE_W / 2; x <= RANGE_W / 2 + 0.01; x += step) {
    const roll = 0.5 + 0.26 * Math.sin(x * 0.21 + seed) + 0.16 * Math.sin(x * 0.53 + seed * 2.3) + 0.08 * Math.sin(x * 1.37 + seed * 4.1);
    const peak = Math.pow(Math.abs(Math.sin(x * 0.29 + seed * 1.7)), 4) * (0.7 + 0.3 * Math.sin(x * 0.07 + seed));
    xs.push(x);
    ys.push(baseY + height * Math.min(1, roll * (1 - peaks) + peak * peaks + roll * peaks * 0.35));
  }
  const pos = [];
  const index = [];
  const n = xs.length;
  for (let i = 0; i < n; i++) pos.push(xs[i], ys[i], z, xs[i], baseY, z, xs[i], baseY - 4, z);
  for (let i = 0; i < n - 1; i++) {
    const a = i * 3;
    const b = (i + 1) * 3;
    index.push(a, a + 1, b, b, a + 1, b + 1, a + 1, a + 2, b + 1, b + 1, a + 2, b + 2);
  }
  const geo = new BufferGeometry();
  geo.setAttribute("position", new Float32BufferAttribute(pos, 3));
  geo.setAttribute("color", new Float32BufferAttribute(new Float32Array(pos.length), 3));
  geo.setIndex(index);
  const mesh = new Mesh(geo, new MeshBasicMaterial({ vertexColors: true }));
  // how lit each top point is: slopes facing the sun (to the right) are lighter
  const light = ys.map((y, i) => {
    const slope = ((ys[Math.min(n - 1, i + 1)] - ys[Math.max(0, i - 1)]) / (2 * step)) * -1;
    return 1 + 0.14 * Math.max(-1, Math.min(1, slope));
  });
  return { mesh, ys, baseY, height, light };
}

function paintRange(range, color, mist, haze) {
  const col = range.mesh.geometry.attributes.color;
  const c = new Color();
  range.ys.forEach((y, i) => {
    const t = (y - range.baseY) / range.height; // 0 at the foot, 1 at the highest peak
    const fog = Math.min(1, haze + 0.75 * Math.pow(1 - t, 2));
    c.copy(color).multiplyScalar(range.light[i]).lerp(mist, fog);
    col.setXYZ(i * 3, c.r, c.g, c.b);
    c.copy(color).lerp(mist, 0.92);
    col.setXYZ(i * 3 + 1, c.r, c.g, c.b);
    col.setXYZ(i * 3 + 2, mist.r, mist.g, mist.b);
  });
  col.needsUpdate = true;
}

// Soft band of mist: clear at the top, thick at the bottom
function mistTexture() {
  const c = document.createElement("canvas");
  c.width = 4;
  c.height = 128;
  const g = c.getContext("2d");
  const grad = g.createLinearGradient(0, 0, 0, 128);
  grad.addColorStop(0, "rgba(255,255,255,0)");
  grad.addColorStop(0.55, "rgba(255,255,255,0.7)");
  grad.addColorStop(1, "rgba(255,255,255,0.95)");
  g.fillStyle = grad;
  g.fillRect(0, 0, 4, 128);
  const tex = new CanvasTexture(c);
  tex.colorSpace = SRGBColorSpace;
  return tex;
}

// A puffy cloud drawn from soft circles
function cloudTexture(seed) {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 112;
  const g = c.getContext("2d");
  const puffs = 6 + (seed % 3);
  for (let i = 0; i < puffs; i++) {
    const x = 40 + (i / (puffs - 1)) * 176 + Math.sin(seed * 5 + i * 2.3) * 10;
    const r = 26 + Math.abs(Math.sin(seed * 3 + i * 1.7)) * 22 * Math.sin((Math.PI * (i + 0.5)) / puffs);
    const y = 78 - r * 0.55;
    const grad = g.createRadialGradient(x, y, r * 0.2, x, y, r);
    grad.addColorStop(0, "rgba(255,255,255,0.95)");
    grad.addColorStop(0.7, "rgba(255,255,255,0.75)");
    grad.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = grad;
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();
  }
  const tex = new CanvasTexture(c);
  tex.colorSpace = SRGBColorSpace;
  return tex;
}

// --- Birds --------------------------------------------------------------------------------------
function makeBird() {
  const bird = new Group();
  const wingGeo = new BufferGeometry();
  wingGeo.setAttribute("position", new Float32BufferAttribute([0, 0, 0, 0.09, 0, 0.03, 0, 0, 0.11], 3));
  wingGeo.computeVertexNormals();
  const wingMat = new MeshLambertMaterial({ color: "#5b3a29", side: DoubleSide });
  const left = new Mesh(wingGeo, wingMat);
  const right = new Mesh(wingGeo, wingMat);
  right.scale.z = -1;
  bird.add(left, right);
  return { bird, left, right };
}

// Soft round glow for the sun (drawn once onto a small canvas)
function glowTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d");
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, "rgba(255,255,255,1)");
  grad.addColorStop(0.22, "rgba(255,255,255,0.9)");
  grad.addColorStop(0.5, "rgba(255,255,255,0.25)");
  grad.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  const tex = new CanvasTexture(c);
  tex.colorSpace = SRGBColorSpace;
  return tex;
}

const readMood = () => {
  const css = getComputedStyle(document.documentElement);
  const v = (name, fallback) => css.getPropertyValue(name).trim() || fallback;
  return {
    sky: v("--sky-2", "#fcd9a4"),
    horizon: v("--sky-3", "#fbd0b0"),
    sun: v("--sun-mid", "#fde68a"),
    night: Number(v("--stars", "0")) > 0.5,
  };
};

// --- The ghat: a raised stone platform under the temple, with broad steps down into the river -----
const GHAT_H = 0.15; // the platform's height; the temple stands on it
const GHAT_STEPS = 6;
const GHAT_TREAD = 0.1;
const RIVER_W = 0.62; // the river's usual width; it swells and narrows a little along the way
const RIVER_NEAR = -0.45; // its bends swing between here (nearest us; the kirtan walks in front of it)
const RIVER_FAR = -2.55; // … and here, far back: its far bank stays on the land, short of the hills' foot
// s: the temple's scale. Built in the temple's own directions (it is turned), in scene units.
function makeGhat(s) {
  const ghat = new Group();
  const stone = mat("#e3cfa8");
  const stoneDark = mat("#c9b089");
  const len = (3.55 + 0.45) * s;
  const wid = (1.45 + 0.45) * s;
  const cx = 0.88 * s;
  const cz = -0.05 * s;
  const platform = shadowy(new Mesh(new BoxGeometry(len, GHAT_H, wid), stone));
  platform.position.set(cx, GHAT_H / 2, cz);
  ghat.add(platform);
  const rim = shadowy(new Mesh(new BoxGeometry(len + 0.04, 0.035, wid + 0.04), stoneDark));
  rim.position.set(cx, GHAT_H - 0.0175, cz);
  ghat.add(rim);

  // broad steps from the temple's entrance end down into the water, light and dark in turn
  const xEnd = cx + len / 2;
  const stepW = wid * 0.9;
  const drop = (GHAT_H + 0.05) / GHAT_STEPS;
  for (let i = 0; i < GHAT_STEPS; i++) {
    const top = GHAT_H - (i + 1) * drop;
    const h = top + 0.06;
    const step = shadowy(new Mesh(new BoxGeometry(GHAT_TREAD + 0.002, h, stepW), i % 2 ? stoneDark : stone));
    step.position.set(xEnd + i * GHAT_TREAD + GHAT_TREAD / 2, top - h / 2, cz);
    ghat.add(step);
  }

  // a small shrine on each side of the top step: a base and a little curved tower with a gold top
  const towerGeo = new ConeGeometry(0.07, 0.17, 4);
  const gold = mat("#d4a017", { metalness: 0.45, roughness: 0.35 });
  for (const side of [-1, 1]) {
    const z = cz + side * (stepW / 2 + 0.05);
    const base = shadowy(new Mesh(new BoxGeometry(0.12, 0.11, 0.12), stone));
    base.position.set(xEnd - 0.04, GHAT_H + 0.055, z);
    const tower = shadowy(new Mesh(towerGeo, stoneDark));
    tower.position.set(xEnd - 0.04, GHAT_H + 0.11 + 0.085, z);
    tower.rotation.y = Math.PI / 4;
    const top = new Mesh(new SphereGeometry(0.022, 6, 5), gold);
    top.position.set(xEnd - 0.04, GHAT_H + 0.3, z);
    ghat.add(base, tower, top);
  }

  // small oil lamps along the side that faces us (one shape drawn many times), glowing warm
  const LAMPS = 7;
  const posts = new InstancedMesh(new CylinderGeometry(0.01, 0.014, 0.07, 5), mat("#8a6a3a"), LAMPS);
  const flames = new InstancedMesh(new SphereGeometry(0.016, 6, 5), new MeshBasicMaterial({ color: "#ffcf6b" }), LAMPS);
  const dummy = new Object3D();
  for (let i = 0; i < LAMPS; i++) {
    const x = cx - len / 2 + 0.12 + (i / (LAMPS - 1)) * (len - 0.24);
    const z = cz + wid / 2 - 0.035;
    dummy.position.set(x, GHAT_H + 0.035, z);
    dummy.updateMatrix();
    posts.setMatrixAt(i, dummy.matrix);
    dummy.position.set(x, GHAT_H + 0.08, z);
    dummy.updateMatrix();
    flames.setMatrixAt(i, dummy.matrix);
  }
  posts.castShadow = true;
  ghat.add(posts, flames);

  // a wooden post at the water's edge, where the boat ties up (just upstream of the walkway)
  const landingX = xEnd + GHAT_STEPS * GHAT_TREAD;
  const moor = shadowy(new Mesh(new CylinderGeometry(0.018, 0.022, 0.2, 6), mat("#6b4a2c")));
  moor.position.set(landingX - 0.02, 0.08, cz - 0.26);
  ghat.add(moor);

  // a bamboo walkway, low over the water, straight on from the middle of the steps (the temple's
  // way) to the far bank: poles laid side by side across it, with gaps where the river shows
  // through, on two long poles, posts in the water and a light handrail
  const wz = cz; // its middle line
  const x0 = xEnd + 2 * GHAT_TREAD; // it rests on the third step from the top
  const x1 = landingX + RIVER_W / 2 + 0.14 + 0.42; // and on the far bank
  const DECK_Y = 0.075;
  const bamboo = new Color("#cfae62");
  const bambooDark = new Color("#a9873f");
  const slats = [];
  for (let x = x0 + 0.02, i = 0; x < x1; x += 0.05, i++) if (i % 9 !== 4 && i % 13 !== 8) slats.push(x); // a few missing
  const deck = new InstancedMesh(new CylinderGeometry(0.019, 0.019, 0.34, 6), mat("#ffffff"), slats.length);
  slats.forEach((x, i) => {
    dummy.position.set(x, DECK_Y, wz);
    dummy.rotation.set(Math.PI / 2, 0, 0);
    dummy.updateMatrix();
    deck.setMatrixAt(i, dummy.matrix);
    deck.setColorAt(i, i % 3 ? bamboo : bambooDark);
  });
  deck.castShadow = true;
  deck.receiveShadow = true;
  ghat.add(deck);
  const pole = mat("#b8954c");
  const longPole = (len, r) => shadowy(new Mesh(new CylinderGeometry(r, r, len, 6), pole));
  for (const side of [-1, 1]) {
    const under = longPole(x1 - x0, 0.02); // the long poles under the deck
    under.rotation.z = Math.PI / 2;
    under.position.set((x0 + x1) / 2, DECK_Y - 0.035, wz + side * 0.12);
    const rail = longPole(x1 - x0 - 0.2, 0.012); // the handrail
    rail.rotation.z = Math.PI / 2;
    rail.position.set((x0 + x1) / 2 + 0.05, 0.3, wz + side * 0.16);
    ghat.add(under, rail);
    for (const px of [x0 + 0.15, landingX - 0.05, landingX + 0.3, x1 - 0.1]) {
      const post = longPole(0.36, 0.014); // posts, standing in the water or on the bank
      post.position.set(px, 0.14, wz + side * 0.16);
      ghat.add(post);
    }
  }
  return { ghat, landing: new Vector3(landingX, 0, cz) };
}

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

// A small flower facing up: five petals round a centre. The petals take each flower's own colour;
// the centre stays warm yellow.
function flowerGeometry() {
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

// A butterfly: a thin body along x and two wings that flap about it
function makeButterfly(color) {
  const fly = new Group();
  const wingMat = new MeshLambertMaterial({ color, side: DoubleSide });
  const body = new Mesh(new BoxGeometry(0.07, 0.014, 0.014), mat("#3b2a1a"));
  fly.add(body);
  const wings = [1, -1].map((side) => {
    const shape = new BufferGeometry();
    // a rounded-ish wing: a fan of triangles from the body out
    const pts = [
      [0.03, 0.012],
      [0.05, 0.06],
      [0.01, 0.085],
      [-0.03, 0.07],
      [-0.045, 0.035],
      [-0.03, 0.01],
    ];
    const v = [];
    for (let i = 0; i < pts.length - 1; i++) {
      v.push(0, 0, 0, pts[i][0], 0, pts[i][1] * side, pts[i + 1][0], 0, pts[i + 1][1] * side);
    }
    shape.setAttribute("position", new Float32BufferAttribute(v, 3));
    shape.computeVertexNormals();
    const pivot = new Group();
    pivot.add(new Mesh(shape, wingMat));
    fly.add(pivot);
    return pivot;
  });
  fly.scale.setScalar(2);
  return { fly, wings };
}

// The temple is big and stands well forward; turned fairly side-on so its tower (flag under the top
// edge) and its ghat steps (above the bottom edge) both fit in the strip
const TEMPLE_SCALE = 0.84;
const TEMPLE_Z = -0.45;
const TEMPLE_TURN = -0.3; // seen from its front-left side, halls and entrance towards the right
const SUN_Z = -17.5; // behind every cloud, so clouds pass in front of the sun

// Far to near. foot/top are screen heights (-1.8 … 1.8) with the camera straight on.
const RANGES = [
  { z: -15, foot: 0.0, top: 1.45, step: 0.5, seed: 1.3, peaks: 0.75, color: "#8391b8", haze: 0.2 },
  { z: -11.5, foot: 0.0, top: 0.95, step: 0.42, seed: 4.1, peaks: 0.45, color: "#6a86a0", haze: 0.1 },
  { z: -8, foot: 0.0, top: 0.6, step: 0.36, seed: 7.7, peaks: 0.15, color: "#5f8a6c", haze: 0.04 },
];

// lite: phones and older devices – 30 frames a second, no edge smoothing, normal pixel sharpness,
// smaller shadows, less grass and fewer leaves. onSlow: called if even that is too much, so the
// header can show the drawn temple instead.
export function createVrindavan(canvas, { animate = true, templeAt = 0.06, lite = false, onSlow } = {}) {
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: !lite, powerPreference: "low-power" });
  const pixelRatio = () => Math.min(window.devicePixelRatio || 1, lite ? 1 : 1.5);
  renderer.setPixelRatio(pixelRatio());
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFSoftShadowMap;
  renderer.outputColorSpace = SRGBColorSpace;

  const scene = new Scene();
  const camera = new OrthographicCamera(-1, 1, 1, -1, 0.1, 100);

  // Light: soft sky light plus the sun, which casts the shadows
  const hemi = new HemisphereLight("#fff1d6", "#5b7f3a", 1.4);
  scene.add(hemi);
  const sunLight = new DirectionalLight("#fff4d6", 2.4);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(lite ? 512 : 1024, lite ? 512 : 1024);
  sunLight.shadow.bias = -0.0008;
  sunLight.shadow.normalBias = 0.02;
  scene.add(sunLight, sunLight.target);

  // Ground and river
  const ground = shadowy(new Mesh(new PlaneGeometry(96, 6), mat("#86b55a")), false, true);
  ground.rotation.x = -Math.PI / 2;
  ground.position.z = -0.2;
  scene.add(ground);
  // the river: in from the right far back, then it bends round towards us past the temple's ghat
  // (its shape is made in layout, as it depends on the width)
  const river = new Mesh(new BufferGeometry(), mat("#5aa7c8", { roughness: 0.25, metalness: 0.15, flatShading: false, side: DoubleSide }));
  river.receiveShadow = true;
  scene.add(river);
  const sand = new Mesh(new BufferGeometry(), mat("#e6d2a8", { flatShading: false }));
  sand.receiveShadow = true;
  scene.add(sand);

  // Mountains with mist between them, and clouds: some low, in front of the far peaks so those
  // rise above them, some high in the sky
  const ranges = RANGES.map((spec) => {
    const r = makeRange(spec);
    scene.add(r.mesh);
    return { ...r, spec, color: new Color(spec.color) };
  });
  const mistMat = new MeshBasicMaterial({ map: mistTexture(), transparent: true, depthWrite: false });
  [
    [-13.2, 0.1, 0.8],
    [-9.8, 0.1, 0.55],
  ].forEach(([z, from, to]) => {
    const h = (to - from) / Math.cos(CAM_TILT);
    const m = new Mesh(new PlaneGeometry(RANGE_W, h), mistMat);
    m.position.set(0, yAt((from + to) / 2, z), z);
    scene.add(m);
  });
  const clouds = [];
  for (let i = 0; i < 9; i++) {
    const low = i % 3 !== 2;
    const material = new SpriteMaterial({ map: cloudTexture(i), transparent: true, depthWrite: false });
    const sprite = new Sprite(material);
    const z = low ? -13.6 : -16;
    clouds.push({
      sprite,
      z,
      sy: low ? 0.6 + ((i * 7) % 5) * 0.07 : 1.3 + (i % 2) * 0.25,
      x: 0,
      start: (i * 0.618) % 1,
      speed: 0.05 + ((i * 3) % 5) * 0.015,
      size: 2.2 + ((i * 5) % 4) * 0.5,
    });
    scene.add(sprite);
  }

  // Sun in the sky (a sphere and a glow), placed far behind everything
  const sunGroup = new Group();
  const sunBall = new Mesh(new SphereGeometry(0.28, 20, 14), new MeshLambertMaterial({ color: "#fff7d6", emissive: "#fff2c0" }));
  const glow = new Sprite(new SpriteMaterial({ map: glowTexture(), color: "#fde68a", blending: AdditiveBlending, depthWrite: false, transparent: true }));
  glow.scale.setScalar(2);
  sunGroup.add(glow, sunBall);
  scene.add(sunGroup);

  const { temple, waveFlag } = makeTemple();
  temple.scale.setScalar(TEMPLE_SCALE);
  scene.add(temple);
  const { ghat, landing } = makeGhat(TEMPLE_SCALE);
  scene.add(ghat);
  let riverLine = []; // the river's middle line (Vector2 x, z), from the right edge
  let toGhat = 0; // how many of its points lead from the right edge to the ghat
  let riverW = []; // its width at each of those points
  let riverShift = []; // and how far its middle is pushed sideways there (towards the outside of a bend)
  let sandSpots = []; // round spots covering the sandbanks
  const inSand = (x, z) => sandSpots.some((q) => Math.hypot(x - q.x, z - q.z) < q.r);
  // is (x, z) in the water? (or within `margin` of it)
  const inRiver = (x, z, margin = 0.06) => {
    for (let i = 1; i < riverLine.length; i++) {
      const a = riverLine[i - 1];
      const b = riverLine[i];
      const off = Math.max(Math.abs(riverShift[i - 1]), Math.abs(riverShift[i]));
      const dx = b.x - a.x;
      const dz = b.y - a.y;
      const t = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.y) * dz) / (dx * dx + dz * dz || 1)));
      const r = (riverW[i - 1] + t * (riverW[i] - riverW[i - 1])) / 2 + off + margin;
      if (Math.hypot(x - a.x - t * dx, z - a.y - t * dz) < r) return true;
    }
    return false;
  };

  const trees = [];
  const birds = [];
  // the meadow's trees, of many kinds and sizes (fewer in lite mode)
  MEADOW_TREES.slice(0, lite ? 14 : MEADOW_TREES.length).forEach(([kind, size], i) => {
    const t = TREE_MAKERS[kind](size, i);
    scene.add(t.tree);
    trees.push({ ...t, kind, slot: i });
  });
  // a few small trees on the temple's side of the river, low and to the sides (half in lite mode)
  const grove = [];
  for (let i = 0; i < (lite ? 2 : 4); i++) {
    const t = [makeBanana, makeTree, makeBanana, makeBush][i](i % 2 ? 0.6 : 0.95, i + 3);
    scene.add(t.tree);
    grove.push({ ...t, slot: 14 + i });
  }
  const tulsis = [];
  for (let i = 0; i < 3; i++) {
    const t = makeTulsi();
    scene.add(t);
    tulsis.push(t);
  }
  // the white cow in front, the brown one behind, on dry land between the river's bends
  const cows = [
    ["#f5efe2", 0.45],
    ["#d9b38c", -0.55],
  ].map(([color, z], i) => {
    const c = makeCow(color);
    scene.add(c.cow);
    return { ...c, z, x: 0, target: 0, wait: 1 + i * 3, step: 0, walking: 0, yaw: -0.35, min: 0, max: 1, placed: false };
  });
  // spotted deer that graze, then bound off across the meadow, now and then with a big leap; and
  // peacocks that walk and peck, and now and then turn to us and open their fans
  const herd = [false, false, true].slice(0, lite ? 2 : 3).map((fawn, i) => {
    const d = makeDeer(fawn);
    scene.add(d.deer);
    const z = [-1.2, -1.75, -1.45][i];
    return { ...d, z, x: 0, target: 0, wait: 2 + i * 2.5, step: 0, run: 0, hop: 0.06, stride: 0, yaw: -0.35, min: 0, max: 1, placed: false };
  });
  const peacocks = [0, 1].slice(0, lite ? 1 : 2).map((i) => {
    const p = makePeacock();
    p.bird.scale.setScalar(1.35);
    scene.add(p.bird);
    return { ...p, z: 0.76 - i * 0.04, x: 0, target: 0, wait: 1.5 + i * 3, step: 0, walking: 0, open: 0, show: 0, yaw: -0.35, min: 0, max: 1, placed: false };
  });

  // Life on the water: egrets fishing in the shallows (now and then one flies to a new spot),
  // ducks paddling along the banks, beds of lotus by the banks, and small lamps (diyas) floating
  // slowly downstream, glowing (brighter at night)
  const egrets = [0, 1, 2].slice(0, lite ? 2 : 3).map((i) => {
    const e = makeEgret();
    scene.add(e.bird);
    return { ...e, d: 0, side: i % 2 ? 1 : -1, x: 0, z: 0, yaw: 0, wait: 8 + i * 7, flying: false, u: 0, from: null, to: null, placed: false };
  });
  const flocks = [
    [false, true, true],
    [false, false],
  ]
    .slice(0, lite ? 1 : 2)
    .map((kinds, i) => {
      const ducks = kinds.map((duckling) => {
        const duck = makeDuck(duckling);
        scene.add(duck);
        return duck;
      });
      return { ducks, d: 0, dir: i ? -1 : 1, min: 0, max: 1, off: 0, placed: false };
    });
  const PADS = lite ? 40 : 80;
  const BLOOMS = lite ? 12 : 24;
  const lotusPads = new InstancedMesh(PAD_GEO, mat("#ffffff", { side: DoubleSide }), PADS);
  const lotusPetals = new InstancedMesh(PETAL_GEO, mat("#f6a3c0"), BLOOMS * 8);
  const lotusHearts = new InstancedMesh(new SphereGeometry(0.017, 6, 4), mat("#f5c518"), BLOOMS);
  lotusPads.receiveShadow = true;
  scene.add(lotusPads, lotusPetals, lotusHearts);
  const padColors = ["#4f9a42", "#3f8a3a", "#5aa64a"].map((c) => new Color(c));
  const diyaGlow = new SpriteMaterial({ map: glowTexture(), color: "#ffb347", blending: AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.6 });
  const diyas = Array.from({ length: lite ? 8 : 16 }, (_, i) => {
    const d = makeDiya(diyaGlow);
    scene.add(d.diya);
    return { ...d, d: 0, off: (((i * 0.618) % 1) - 0.5) * 0.36, spin: (i % 2 ? 1 : -1) * (0.2 + (i % 3) * 0.1) };
  });
  const waterDummy = new Object3D();
  let riverLens = [0]; // distance along the river at each point of its middle line
  // a spot on the river: distance d along it, off to its left (+) or right (−) of its middle;
  // also its direction there and half its width
  const riverAt = (d, off) => {
    const last = riverLens.length - 1;
    const dd = Math.min(riverLens[last], Math.max(0, d));
    let lo = 0;
    let hi = last;
    while (hi - lo > 1) {
      const m = (lo + hi) >> 1;
      if (riverLens[m] <= dd) lo = m;
      else hi = m;
    }
    const t = (dd - riverLens[lo]) / (riverLens[hi] - riverLens[lo] || 1);
    const a = riverLine[lo];
    const b = riverLine[hi];
    const n = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    const dx = (b.x - a.x) / n;
    const dz = (b.y - a.y) / n;
    const sh = riverShift[lo] + t * (riverShift[hi] - riverShift[lo]) + off;
    return { x: a.x + (b.x - a.x) * t - dz * sh, z: a.y + (b.y - a.y) * t + dx * sh, dx, dz, half: (riverW[lo] + t * (riverW[hi] - riverW[lo])) / 2 };
  };
  for (let i = 0; i < 5; i++) {
    const b = makeBird();
    scene.add(b.bird);
    birds.push({ ...b, offset: i * 0.37, speed: 0.06 + (i % 3) * 0.015, sy: 0.95 + (i % 3) * 0.18 });
  }


  // The boat on the river: where it is follows how far the reader is through the Gita (0 … 1)
  const { boat, man, oars, arms: rowArms, tips } = makeBoat();
  scene.add(boat);
  const voyage = { p: null, target: 0, speed: 0, row: 0, idle: 5, phase: 0, dir: 1, yaw: Math.PI, path: [], lens: [0], total: 1, wasIn: false };
  const ripples = [0, 1, 2, 3, 4, 5].map(() => {
    const m = new Mesh(new RingGeometry(0.03, 0.042, 16), new MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0, depthWrite: false }));
    m.rotation.x = -Math.PI / 2;
    m.visible = false;
    scene.add(m);
    return { m, age: 9 };
  });
  let nextRipple = 0;
  const tipAt = new Vector3();
  // the spot (x, z) and the way along (dx, dz) at fraction p of the boat's path
  const along = (p) => {
    const d = Math.min(1, Math.max(0, p)) * voyage.total;
    const { path, lens } = voyage;
    let i = 1;
    while (i < path.length - 1 && lens[i] < d) i++;
    const a = path[i - 1];
    const b = path[i];
    const f = Math.min(1, Math.max(0, (d - lens[i - 1]) / (lens[i] - lens[i - 1] || 1)));
    return { x: a.x + (b.x - a.x) * f, z: a.y + (b.y - a.y) * f, dx: b.x - a.x, dz: b.y - a.y };
  };
  const rowBoat = (dt, t) => {
    if (voyage.p === null || voyage.path.length < 2) return;
    let rowing = voyage.row > 0;
    if (voyage.p !== voyage.target) {
      const step = (voyage.speed * dt) / voyage.total;
      const left = voyage.target - voyage.p;
      voyage.dir = Math.sign(left);
      voyage.p = Math.abs(left) <= step ? voyage.target : voyage.p + voyage.dir * step;
      rowing = true;
    } else if (voyage.p < 0.999) {
      voyage.idle -= dt; // now and then a slow stroke, to hold the boat against the current
      if (voyage.idle <= 0) {
        voyage.row = 1.5;
        voyage.idle = 6 + Math.random() * 4;
      }
    }
    voyage.row = Math.max(0, voyage.row - dt);
    const at = along(voyage.p);
    const back = voyage.dir < 0 && voyage.p !== voyage.target;
    const want = back ? Math.atan2(at.dz, -at.dx) : Math.atan2(-at.dz, at.dx);
    let turn = want - voyage.yaw;
    turn = Math.atan2(Math.sin(turn), Math.cos(turn));
    voyage.yaw += turn * Math.min(1, dt * 3);
    boat.position.set(at.x, 0.004 * Math.sin(t * 1.7), at.z);
    boat.rotation.set(0, voyage.yaw, 0.03 * Math.sin(t * 1.3));
    // the stroke: oars swing forward out of the water, dip in and pull back; he leans with them
    if (rowing) voyage.phase += dt * 4.2;
    const ph = voyage.phase;
    const pull = rowing ? Math.sin(ph) : -0.6;
    const sweep = rowing ? 0.55 * Math.cos(ph) : 0.1;
    const dip = 0.3 + 0.12 * pull;
    oars.forEach(({ pivot, side }) => {
      pivot.rotation.set(side * dip, side * sweep, 0);
    });
    rowArms.forEach((arm, i) => (arm.rotation.y = (i ? -1 : 1) * sweep * 0.8));
    man.rotation.z = rowing ? -0.22 * Math.cos(ph) : 0;
    // a ripple from each blade as it goes in
    const isIn = rowing && pull > 0.2;
    if (isIn && !voyage.wasIn) {
      tips.forEach((tip) => {
        tip.getWorldPosition(tipAt);
        const r = ripples[nextRipple++ % ripples.length];
        r.m.position.set(tipAt.x, 0.016, tipAt.z);
        r.age = 0;
        r.m.visible = true;
      });
    }
    voyage.wasIn = isIn;
    ripples.forEach((r) => {
      if (!r.m.visible) return;
      r.age += dt;
      r.m.scale.setScalar(1 + r.age * 2.2);
      r.m.material.opacity = Math.max(0, 0.55 * (1 - r.age / 1.4));
      if (r.age > 1.4) r.m.visible = false;
    });
  };
  const setJourney = (p) => {
    p = Math.min(1, Math.max(0, p));
    if (voyage.p === null) {
      voyage.p = p;
      voyage.target = p;
      return;
    }
    if (p === voyage.target) return;
    const dist = Math.abs(p - voyage.p) * voyage.total;
    voyage.target = p;
    voyage.speed = dist / Math.max(2.5, dist / 0.35); // at least a few strokes, never in a hurry
    voyage.row = Math.max(voyage.row, 2.5);
  };

  // Devotees in gerua cloth doing sankirtan in the meadow: they walk slowly as a group, singing
  const SHADES = ["#d9661f", "#c75b12", "#e0803a", "#cf6a1a"];
  const party = ["drum", "arms", "kartal", "arms"].map((kind, i) => {
    const d = makeDevotee(kind, SHADES[i]);
    scene.add(d.person);
    return { ...d, i };
  });
  const SPOTS = [
    [0, 0],
    [0.46, 0.16],
    [-0.44, 0.12],
    [0.2, -0.22],
  ];
  const walk = { x: 0, dir: 1, wait: 0, yaw: 0.85, min: 0, max: 1, placed: false };
  const chants = ["♪ ♫", "हरे कृष्ण"].map((text, i) => {
    const s = new Sprite(new SpriteMaterial({ map: chantTexture(text), transparent: true, opacity: 0, depthWrite: false }));
    s.scale.set(i ? 0.8 : 0.42, i ? 0.2 : 0.105, 1);
    scene.add(s);
    return { s, age: 9 };
  });
  let chantWait = 2;
  let chantNext = 0;
  const PARTY_Z = 0.42;
  // and one at the ghat, doing aarti to the river
  const aarti = makeDevotee("aarti", "#d9661f");
  aarti.person.position.set(landing.x - GHAT_STEPS * GHAT_TREAD - 0.1, GHAT_H, landing.z - 0.12);
  aarti.person.rotation.y = Math.PI / 2;
  ghat.add(aarti.person);
  const sing = (dt, t) => {
    if (walk.wait > 0) walk.wait -= dt;
    else {
      walk.x += walk.dir * 0.07 * dt;
      if (walk.x > walk.max || walk.x < walk.min) {
        walk.x = Math.min(walk.max, Math.max(walk.min, walk.x));
        walk.dir *= -1;
        walk.wait = 5; // sing in one place a while, then walk back
      }
    }
    const want = walk.dir > 0 ? 0.85 : -0.85;
    walk.yaw += (want - walk.yaw) * Math.min(1, dt * 2);
    party.forEach(({ person, body, arms, kind, i }) => {
      if (!person.visible) return;
      const [ox, oz] = SPOTS[i];
      person.position.set(walk.x + ox * walk.dir, 0.012 * Math.abs(Math.sin(t * 4.8 + i)), PARTY_Z + oz);
      person.rotation.y = walk.yaw;
      body.rotation.z = 0.1 * Math.sin(t * 2.4 + i);
      arms.forEach((arm, k) => {
        const side = k ? -1 : 1;
        if (kind === "arms") {
          arm.rotation.set(0, 0, side * (2.2 + 0.6 * Math.max(0, Math.sin(t * 2.4 + i + k * 1.6))));
        } else if (kind === "drum") {
          arm.rotation.set(-0.9 + 0.25 * Math.sin(t * 9 + k * 1.6), 0, side * 0.35);
        } else {
          arm.rotation.set(-1.1, 0, side * (0.12 + 0.22 * Math.max(0, Math.sin(t * 7))));
        }
      });
    });
    // aarti: the lamp goes round in slow circles
    aarti.arms[0].rotation.set(-1.25 + 0.3 * Math.sin(t * 1.4), 0, 0.3 * Math.cos(t * 1.4));
    aarti.arms[1].rotation.set(-0.3, 0, -0.15);
    // the singing, rising and fading over the group
    chantWait -= dt;
    if (chantWait <= 0 && party[0].person.visible) {
      const c = chants[chantNext++ % chants.length];
      c.age = 0;
      c.x = walk.x + (Math.random() - 0.5) * 0.3;
      chantWait = 3 + Math.random() * 2;
    }
    chants.forEach((c) => {
      c.age += dt;
      const life = c.age / 3.2;
      c.s.visible = life < 1;
      if (!c.s.visible) return;
      c.s.material.opacity = 0.9 * Math.min(1, life * 4) * Math.min(1, (1 - life) * 3);
      c.s.position.set(c.x, 0.62 + life * 0.35, PARTY_Z);
    });
  };

  // Leafy plants along the bottom edge
  const clumps = [0, 1, 2, 3, 4, 5].map((i) => {
    const c = makeLeafClump(i);
    c.clump.position.set(0, yAt(-1.95, 2.1), 2.1);
    scene.add(c.clump);
    return c;
  });

  // Leaves drifting down on the wind (one shape drawn many times)
  const FALLING = 30;
  const falling = new InstancedMesh(leafGeometry(0.08, 0.032), new MeshLambertMaterial({ side: DoubleSide }), FALLING);
  const leafColors = ["#6ea845", "#c9a227", "#d97706", "#4f8f3f", "#a3b84a"];
  const drift = [];
  for (let i = 0; i < FALLING; i++) {
    falling.setColorAt(i, new Color(leafColors[i % leafColors.length]));
    drift.push({ x: 0, y: 0, z: 1.1 + ((i * 7) % 9) / 10, fall: 0.22 + ((i * 5) % 7) / 40, phase: i * 1.37, spin: 0.8 + (i % 4) * 0.5, fresh: true });
  }
  falling.instanceColor.needsUpdate = true;
  scene.add(falling);

  // Grass tufts that bend in the wind, in waves that roll across the field (one shape drawn many times)
  const GRASS = 320;
  const grass = new InstancedMesh(grassGeometry(), new MeshLambertMaterial({ side: DoubleSide }), GRASS);
  const tufts = [];
  for (let i = 0; i < GRASS; i++) {
    const f = (i * 0.6180339 + 0.31) % 1;
    const z = -1.9 + ((i * 37) % 100) / 100 * 3.7;
    tufts.push({ f, x: 0, z, size: 0.75 + ((i * 13) % 10) / 20, turn: (i * 2.39) % Math.PI });
    grass.setColorAt(i, new Color(["#5f9a3c", "#6fae45", "#4e8a34", "#7cb84f"][i % 4]));
  }
  grass.instanceColor.needsUpdate = true;
  grass.receiveShadow = true;
  scene.add(grass);
  const tuftDummy = new Object3D();
  const sway = (t) => {
    for (let i = 0; i < grass.count; i++) {
      const g = tufts[i];
      tuftDummy.position.set(g.x, 0, g.z);
      tuftDummy.rotation.set(0, 0, -wind * 0.3 - Math.sin(t * 2.4 - g.x * 0.7) * 0.2 * wind);
      tuftDummy.scale.setScalar(g.wet ? 0 : g.size);
      tuftDummy.updateMatrix();
      grass.setMatrixAt(i, tuftDummy.matrix);
    }
    grass.instanceMatrix.needsUpdate = true;
  };
  let wind = 0.5;
  let flagTime = 0;

  // A meadow of flowers in the grass (one shape drawn many times); they nod in the wind
  const FLOWERS = 170;
  const flowers = new InstancedMesh(flowerGeometry(), new MeshLambertMaterial({ vertexColors: true, side: DoubleSide }), FLOWERS);
  const blooms = [];
  const bloomColors = ["#fb923c", "#f472b6", "#ffffff", "#fde047", "#c084fc", "#f43f5e", "#fbbf24"];
  for (let i = 0; i < FLOWERS; i++) {
    flowers.setColorAt(i, new Color(bloomColors[i % bloomColors.length]));
    blooms.push({ x: 0, y: 0, z: 0, size: 1.25 + ((i * 7) % 10) / 12, phase: i * 2.1, turn: i * 1.7 });
  }
  flowers.instanceColor.needsUpdate = true;
  scene.add(flowers);
  const bloomDummy = new Object3D();
  const nod = (t) => {
    for (let i = 0; i < flowers.count; i++) {
      const b = blooms[i];
      bloomDummy.position.set(b.x, b.y, b.z);
      // tipped a little towards us so the faces show, and swaying with the wind
      bloomDummy.rotation.set(0.45 + Math.sin(t * 1.9 + b.phase) * 0.08 * wind, b.turn, -wind * 0.25 + Math.sin(t * 2.3 + b.phase) * 0.1 * wind);
      bloomDummy.scale.setScalar(b.wet ? 0 : b.size);
      bloomDummy.updateMatrix();
      flowers.setMatrixAt(i, bloomDummy.matrix);
    }
    flowers.instanceMatrix.needsUpdate = true;
  };

  // Butterflies wandering over the meadow
  const butterflies = ["#f59e0b", "#f472b6", "#60a5fa", "#fde047", "#fb923c", "#a78bfa"].map((color, i) => {
    const b = makeButterfly(color);
    scene.add(b.fly);
    return { ...b, home: 0, z0: 0.35 + ((i * 3) % 5) * 0.28, y0: 0.18 + (i % 3) * 0.09, speed: 0.8 + (i % 4) * 0.15, phase: i * 1.9, last: null };
  });
  const flutter = (t) => {
    butterflies.forEach((b) => {
      if (!b.fly.visible) return;
      const s = b.speed;
      const p = b.phase;
      const x = b.home + 0.9 * Math.sin(t * 0.21 * s + p) + 0.35 * Math.sin(t * 0.67 * s + p * 2);
      const z = b.z0 + 0.32 * Math.sin(t * 0.33 * s + p * 3);
      const y = b.y0 + 0.1 * Math.sin(t * 0.9 * s + p) + 0.025 * Math.sin(t * 11 + p);
      if (b.last) {
        const dx = x - b.last.x;
        const dz = z - b.last.z;
        if (Math.abs(dx) + Math.abs(dz) > 1e-5) b.fly.rotation.y = Math.atan2(-dz, dx);
      }
      b.last = { x, z };
      b.fly.position.set(x, y, z);
      const flap = 0.25 + 1.0 * Math.abs(Math.sin(t * 12 * s + p));
      b.wings[0].rotation.x = -flap;
      b.wings[1].rotation.x = flap;
    });
  };

  let width = 1;
  let height = 1;
  let viewW = 1;
  let templeFrac = templeAt; // where the temple stands, 0–1 across the header
  let templeX = 0; // the same, in scene units

  // Lay things out across whatever width the header has
  const layout = () => {
    const aspect = width / height;
    viewW = VIEW_H * aspect;
    camera.left = -viewW / 2;
    camera.right = viewW / 2;
    camera.top = VIEW_H / 2;
    camera.bottom = -VIEW_H / 2;
    camera.updateProjectionMatrix();
    const xAt = (f) => -viewW / 2 + f * viewW;

    templeX = xAt(templeFrac);
    temple.position.set(templeX, GHAT_H, TEMPLE_Z);
    temple.rotation.y = TEMPLE_TURN;
    ghat.position.set(templeX, 0, TEMPLE_Z);
    ghat.rotation.y = TEMPLE_TURN;
    ghat.updateMatrixWorld(true);

    // the river: in from the right edge, it winds across the whole meadow in a few long, slow
    // S-bends (a "sine-generated" curve, the shape real rivers wind in: the heading swings to and
    // fro along the water, so the bends are round and even), then from B one last curve round to
    // the ghat's steps at G (with the bend before it, an S), then on towards us and out at the
    // bottom. The bends swing between RIVER_NEAR and RIVER_FAR; wide screens get longer bends.
    const land = ghat.localToWorld(landing.clone());
    const across = new Vector2(Math.cos(TEMPLE_TURN), -Math.sin(TEMPLE_TURN)); // from the steps into the water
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
    riverLine = up.reverse();
    const meanderEnd = riverLine.length - 1; // B
    const outOfB = new Vector2(B.x - up[up.length - 2].x, B.y - up[up.length - 2].y).normalize();
    const c1 = B.clone().addScaledVector(outOfB, 1.0);
    const c2 = G.clone().addScaledVector(flow, -1.0);
    for (let i = 1; i <= 40; i++) {
      const u = i / 40;
      const v = 1 - u;
      riverLine.push(
        new Vector2(
          v * v * v * B.x + 3 * v * v * u * c1.x + 3 * v * u * u * c2.x + u * u * u * G.x,
          v * v * v * B.y + 3 * v * v * u * c1.y + 3 * v * u * u * c2.y + u * u * u * G.y,
        ),
      );
    }
    toGhat = riverLine.length;
    for (let d = 0.3; G.y + flow.y * d < 2.2; d += 0.3) riverLine.push(G.clone().addScaledVector(flow, d));
    const bends = riverBends(riverLine);
    ({ widths: riverW, shift: riverShift } = riverShape(riverLine, toGhat - 1, bends));
    river.geometry.dispose();
    river.geometry = riverGeometry(riverLine, riverW, riverShift);
    const banks = sandGeometry(riverLine, riverW, riverShift, bends, 0, meanderEnd + 8);
    sand.geometry.dispose();
    sand.geometry = banks.geo;
    sandSpots = banks.spots;
    const templeEnd = B.x + 0.45; // trees, cows and the rest start past the river's last bend

    // the kirtan walks across the meadow past the river's bend; fewer singers in lite mode
    walk.min = templeEnd + 0.6;
    walk.max = Math.max(walk.min + 0.5, Math.min(viewW / 2 - 1, walk.min + 5));
    if (!walk.placed || walk.x < walk.min || walk.x > walk.max) {
      walk.x = walk.min + (walk.max - walk.min) * 0.3;
      walk.placed = true;
    }
    party.forEach(({ person, i }) => (person.visible = i < (lite ? 2 : 4)));
    aarti.person.visible = !lite;
    sing(0, 0);

    // where the animals go: each walks to and fro along its own depth z, on the longest stretch of
    // dry land it finds there between the river's last bend and the right edge
    const dryStretch = (z, lo, hi) => {
      let best = [lo, lo];
      let run = null;
      for (let x = lo; x <= hi + 1e-9; x += 0.1) {
        const ok = !inRiver(x, z, 0.35) && !inSand(x, z);
        if (ok && run === null) run = x;
        if (run !== null && (!ok || x + 0.1 > hi)) {
          const end = ok ? x : x - 0.1;
          if (end - run > best[1] - best[0]) best = [run, end];
          run = null;
        }
      }
      return best;
    };
    const lanes = []; // { z, min, max }, kept clear of trees
    const meadowFrom = templeEnd + 0.5;
    const meadowTo = viewW / 2 - 0.4;
    const fit = (a, i, z, lo, hi) => {
      [a.min, a.max] = dryStretch(z, lo, hi);
      if (!a.placed || a.x < a.min || a.x > a.max) {
        a.x = a.min + (a.max - a.min) * (0.25 + ((i * 0.37) % 0.5));
        a.target = a.x;
        a.placed = true;
      }
      lanes.push({ z, min: a.min, max: a.max });
    };
    // cows: the white one in front, past where the kirtan walks; the brown one between the bends
    cows.forEach((c, i) => fit(c, i, c.z, i ? meadowFrom : Math.min(walk.max + 0.9, meadowTo - 1.5), meadowTo));
    herd.forEach((d, i) => fit(d, i, d.z, meadowFrom, meadowTo));
    const pfrom = walk.max + 0.6 < meadowTo - 1.5 ? walk.max + 0.6 : meadowFrom;
    peacocks.forEach((p, i) => fit(p, i, p.z, pfrom, meadowTo));

    // trees: many, of all kinds and sizes, spread across the meadow from past the river's last bend
    // (so none stands under the sun). Most stand behind, each on whichever bank is nearest its
    // spot, never in the water, on the sand or on an animal's way; a few bushes and banana plants
    // stand in front, out of the kirtan's way.
    const shown = Math.min(trees.length, Math.max(7, Math.round(aspect * (lite ? 0.9 : 1.8))));
    const from = Math.max(0.24, (templeEnd + viewW / 2) / viewW + 0.03);
    const onLane = (x, z) => lanes.some((l) => x > l.min - 0.35 && x < l.max + 0.35 && Math.abs(z - l.z) < 0.3);
    const dry = (x, z) => z >= -3.05 && z <= -0.95 && !inRiver(x, z, 0.25) && !inSand(x, z) && !onLane(x, z);
    const order = trees.map((t, i) => i).sort((p, q) => ((p * 0.618) % 1) - ((q * 0.618) % 1)); // kinds mixed along the way
    trees.forEach(({ tree, slot, kind }) => {
      tree.visible = slot < shown;
      const at = order.filter((i) => i < shown).indexOf(slot);
      const f = from + (Math.max(0, at) / Math.max(1, shown - 1)) * (0.98 - from) + ((slot * 13) % 7) / 160;
      const x = xAt(f);
      const small = kind === "bush" || kind === "banana";
      const front = small && slot % 3 === 0 && (x < walk.min - 0.8 || x > walk.max + 0.8);
      let z = 0.6;
      if (!front) {
        const home = -1.0 - ((slot * 0.618) % 1) * 2.0;
        z = -3.05; // past the river's farthest bend: always dry
        for (let d = 0; d <= 2.1; d += 0.05) {
          if (dry(x, home - d)) z = home - d;
          else if (dry(x, home + d)) z = home + d;
          else continue;
          break;
        }
      }
      tree.position.set(x, 0, z);
      tree.rotation.y = slot;
    });
    // the grove: a few small trees on the temple's side of the river (cut off by the bend), low
    // down and off to the sides: none behind the tower or under the sun. Kept clear of the water,
    // of the temple and its ghat, and of the ground in front of them. Spots come from an even
    // scatter, so they spread out but never line up.
    const meadow = [...riverLine, new Vector2(viewW / 2 + 1, 3), new Vector2(viewW / 2 + 1, -3.5), new Vector2(riverLine[0].x, -3.5)];
    const onMeadow = (x, z) => {
      let inside = false;
      for (let i = 0, j = meadow.length - 1; i < meadow.length; j = i++) {
        const a = meadow[i];
        const b = meadow[j];
        if (a.y > z !== b.y > z && x < ((b.x - a.x) * (z - a.y)) / (b.y - a.y) + a.x) inside = !inside;
      }
      return inside;
    };
    const turnC = Math.cos(TEMPLE_TURN);
    const turnS = Math.sin(TEMPLE_TURN);
    const nearTemple = (x, z) => {
      // in the ghat's own directions: lx along the temple towards the steps, lz towards its front
      const dx = x - templeX;
      const dz = z - TEMPLE_Z;
      const lx = dx * turnC - dz * turnS;
      const lz = dx * turnS + dz * turnC;
      return lx > -1.12 * TEMPLE_SCALE - 0.4 && lx < landing.x + 0.7 && lz > -0.95 * TEMPLE_SCALE - 0.35;
    };
    const groveX0 = -viewW / 2 + 0.1;
    const groveX1 = templeEnd - 0.3;
    const spotsTaken = [];
    for (let k = 0; k < 400 && spotsTaken.length < grove.length; k++) {
      const x = groveX0 + ((k * 0.7548777 + 0.31) % 1) * (groveX1 - groveX0);
      const z = -1.9 + ((k * 0.5698403 + 0.17) % 1) * 2.4;
      if (x > templeX - 0.9 && x < templeX + 3.0) continue; // the tower, and the sun just right of it
      if (onMeadow(x, z) || inRiver(x, z, 0.25) || inSand(x, z) || nearTemple(x, z)) continue;
      if (spotsTaken.some((q) => Math.hypot(q.x - x, q.y - z) < 0.55)) continue;
      spotsTaken.push(new Vector2(x, z));
    }
    grove.forEach(({ tree, slot }, i) => {
      tree.visible = i < spotsTaken.length;
      if (tree.visible) tree.position.set(spotsTaken[i].x, 0, spotsTaken[i].y);
      tree.rotation.y = slot * 1.7;
    });

    // tulsi pots on the meadow just past the bend, stepping right if the water is near
    tulsis.forEach((t, i) => {
      let x = templeEnd + 0.1 + i * 0.3;
      while (inRiver(x, 0.95, 0.2)) x += 0.3;
      t.position.set(x, 0, 0.95);
      t.rotation.y = Math.PI / 4;
    });

    // the boat's way: from just inside the right edge along the river to the ghat's steps
    // (it ties up a little upstream of G, by the post, clear of the bamboo walkway)
    let stop = toGhat - 1;
    for (let d = 0; stop > 1 && d < 0.68; stop--) d += riverLine[stop].distanceTo(riverLine[stop - 1]);
    voyage.path = riverLine.slice(0, stop + 1).filter((q) => q.x < viewW / 2 - 0.4);
    voyage.lens = [0];
    for (let i = 1; i < voyage.path.length; i++) voyage.lens.push(voyage.lens[i - 1] + voyage.path[i].distanceTo(voyage.path[i - 1]));
    voyage.total = voyage.lens[voyage.lens.length - 1] || 1;
    rowBoat(0, 0);

    // life on the water (see moveWater): lotus beds by the banks, off the boat's way and clear
    // of the ghat; the egrets' and ducks' spots; the lamps spread along the whole river
    riverLens = [0];
    for (let i = 1; i < riverLine.length; i++) riverLens.push(riverLens[i - 1] + riverLine[i].distanceTo(riverLine[i - 1]));
    const toSteps = riverLens[toGhat - 1];
    let pads = 0;
    let lotuses = 0;
    const beds = Math.min(16, Math.max(4, Math.round(toSteps / 2.6)));
    for (let k = 0; k < beds; k++) {
      const d = 0.6 + ((k * 0.618 + 0.13) % 1) * Math.max(0.5, toSteps - 2.0);
      const side = k % 2 ? 1 : -1;
      for (let j = 0; j < 5 && pads < PADS; j++) {
        const along = d + (j - 2) * 0.1 + (((j * 37) % 5) - 2) * 0.012;
        const off = side * (riverAt(along, 0).half - 0.095 - ((j * 0.37 + k * 0.11) % 1) * 0.06);
        const q = riverAt(along, off);
        waterDummy.position.set(q.x, 0.0135 + j * 0.0003, q.z);
        waterDummy.rotation.set(0, k * 1.7 + j * 2.3, 0);
        waterDummy.scale.setScalar(0.75 + ((j * 0.29 + k * 0.13) % 1) * 0.5);
        waterDummy.updateMatrix();
        lotusPads.setMatrixAt(pads, waterDummy.matrix);
        lotusPads.setColorAt(pads, padColors[(j + k) % 3]);
        pads++;
        if ((j === 1 || (j === 3 && k % 2 === 0)) && lotuses < BLOOMS) {
          waterDummy.scale.setScalar(1);
          waterDummy.position.set(q.x, 0.026, q.z);
          waterDummy.rotation.set(0, 0, 0);
          waterDummy.updateMatrix();
          lotusHearts.setMatrixAt(lotuses, waterDummy.matrix);
          for (let r = 0; r < 8; r++) {
            const inner = r >= 5;
            waterDummy.position.set(q.x, 0.015, q.z);
            waterDummy.rotation.set(inner ? 0.35 : 1.0, (inner ? (r - 5) / 3 + 0.5 : r / 5) * Math.PI * 2 + k, 0, "YXZ");
            waterDummy.scale.setScalar(inner ? 0.8 : 1);
            waterDummy.updateMatrix();
            lotusPetals.setMatrixAt(lotuses * 8 + r, waterDummy.matrix);
          }
          lotuses++;
        }
      }
    }
    lotusPads.count = pads;
    lotusHearts.count = lotuses;
    lotusPetals.count = lotuses * 8;
    [lotusPads, lotusHearts, lotusPetals].forEach((m) => (m.instanceMatrix.needsUpdate = true));
    if (lotusPads.instanceColor) lotusPads.instanceColor.needsUpdate = true;
    egrets.forEach((e, i) => {
      if (e.placed && !e.flying && e.d < toSteps - 1.2) return;
      e.d = toSteps * [0.22, 0.52, 0.8][i];
      e.flying = false;
      e.placed = true;
    });
    flocks.forEach((f, i) => {
      f.min = toSteps * (i ? 0.62 : 0.3);
      f.max = Math.min(toSteps - 1.4, f.min + 3.5);
      f.off = (i ? 1 : -1) * 0.13;
      if (!f.placed || f.d < f.min || f.d > f.max) {
        f.d = (f.min + f.max) / 2;
        f.placed = true;
      }
    });
    diyas.forEach((y, i) => (y.d = (Math.floor(i / 2) / Math.ceil(diyas.length / 2) + (i % 2) * 0.006 + ((i * 0.37) % 1) * 0.02) * riverLens[riverLens.length - 1]));
    moveWater(0, 0);

    // leaf clumps: the corners, and a few in between on wide screens
    const spots = aspect > 5 ? [0.0, 0.33, 0.57, 0.8, 1.0] : [0.0, 0.62, 1.0];
    clumps.forEach(({ clump }, i) => {
      clump.visible = i < spots.length;
      if (clump.visible) clump.position.x = xAt(spots[i]) + (i % 2 ? 0.2 : -0.1);
    });

    // clouds: fewer on narrow screens, smaller too
    const cloudScale = Math.min(1, Math.max(0.5, viewW / 24));
    const cloudCount = Math.min(clouds.length, Math.max(3, Math.round(aspect * (lite ? 0.5 : 0.8))));
    clouds.forEach((c, i) => {
      c.sprite.visible = i < cloudCount;
      c.sprite.scale.set(c.size * cloudScale, c.size * cloudScale * 0.44, 1);
      if (!c.x) c.x = -viewW / 2 - 2 + c.start * (viewW + 4);
    });

    falling.count = Math.min(FALLING, Math.max(6, Math.round(aspect * (lite ? 1.3 : 2.6))));
    grass.count = Math.min(GRASS, Math.max(40, Math.round(aspect * (lite ? 15 : 30))));
    tufts.forEach((g) => {
      g.x = xAt(g.f);
      g.wet = inRiver(g.x, g.z) || inSand(g.x, g.z);
    });
    sway(0);

    // flowers across the meadow in front, none in the water
    flowers.count = Math.min(FLOWERS, Math.max(30, Math.round(aspect * (lite ? 8 : 18))));
    blooms.forEach((b, i) => {
      b.x = xAt((i * 0.6180339 + 0.13) % 1);
      b.z = 0.2 + ((i * 7) % 18) / 10.5 - (i % 4 === 3 ? 1.3 : 0);
      b.y = 0.03;
      b.wet = inRiver(b.x, b.z) || inSand(b.x, b.z);
    });
    nod(0);

    // butterflies: spread over the meadow, fewer on small screens and in lite mode
    const flying = Math.min(lite ? 3 : 6, Math.max(2, Math.round(aspect * 0.6)));
    butterflies.forEach((b, i) => {
      b.fly.visible = i < flying;
      b.home = xAt(0.12 + ((i + 0.5) / flying) * 0.86);
      b.last = null;
    });
    flutter(0);

    // shadow box covers the whole strip
    const cam = sunLight.shadow.camera;
    cam.left = -viewW / 2 - 2;
    cam.right = viewW / 2 + 2;
    cam.top = 6;
    cam.bottom = -6;
    cam.near = 0.5;
    cam.far = 60;
    cam.updateProjectionMatrix();
  };

  // The camera never moves. The mouse (lookNow is -0.5…0.5 each way, from the middle of the screen)
  // only nudges the sun, which turns the light and so the shadows, and slides the clouds a little.
  // It eases there slowly, so nothing swings around.
  const lookWanted = { x: 0, y: 0 };
  const lookNow = { x: 0, y: 0 };
  const placeView = () => {
    camera.position.set(TARGET.x, TARGET.y + CAM_DIST * Math.sin(CAM_TILT), TARGET.z + CAM_DIST * Math.cos(CAM_TILT));
    camera.lookAt(TARGET);
    sunGroup.position.set(templeX + 1.3 + lookNow.x * 0.8, yAt(1.2 + lookNow.y * 0.15, SUN_Z), SUN_Z);
    // Light from the upper right and in front; it turns only a few degrees as the sun moves
    sunLight.position.set(4 + lookNow.x * 1.6, 9 + lookNow.y * 0.8, 7);
    sunLight.target.position.set(0, 0, 0);
  };

  // clouds slide gently with the mouse
  const cloudShift = () => lookNow.x * 0.9;

  const applyMood = () => {
    const m = readMood();
    const night = m.night;
    hemi.color.set(m.sky);
    sunBall.material.emissive.set(night ? "#e0e7ff" : "#fff2c0");
    glow.material.color.set(night ? "#c7d2fe" : m.sun);
    sunLight.color.set(night ? "#c7d2fe" : "#fff1d0");
    sunLight.intensity = night ? 0.9 : 2.4;
    hemi.intensity = night ? 0.7 : 1.4;
    sunBall.scale.setScalar(night ? 0.75 : 1);
    // mountains and mist take the colour of the sky near the horizon
    const mist = new Color(m.horizon).lerp(new Color(m.sky), 0.3);
    if (!night) mist.lerp(new Color("#ffffff"), 0.18);
    ranges.forEach((r) => {
      const color = r.color.clone();
      if (night) color.multiplyScalar(0.42);
      paintRange(r, color, mist, r.spec.haze);
    });
    mistMat.color.copy(mist);
    mistMat.opacity = night ? 0.6 : 1;
    diyaGlow.opacity = night ? 1 : 0.6;
    const cloud = night ? new Color("#94a3b8") : new Color("#ffffff").lerp(new Color(m.sky), 0.12);
    clouds.forEach((c) => {
      c.sprite.material.color.copy(cloud);
      c.sprite.material.opacity = night ? 0.4 : 0.92;
    });
  };

  const dummy = new Object3D();
  const placeLeaf = (d, i, t) => {
    dummy.position.set(d.x, d.y, d.z);
    dummy.rotation.set(t * d.spin + d.phase, t * d.spin * 0.7 + d.phase * 2, Math.sin(t * 1.5 + d.phase) * 1.2);
    dummy.updateMatrix();
    falling.setMatrixAt(i, dummy.matrix);
  };
  const resetLeaf = (d, anywhere) => {
    d.y = anywhere ? yAt(-1.8 + Math.random() * 3.6, d.z) : yAt(1.9 + Math.random() * 0.4, d.z);
    d.x = -viewW / 2 - 0.8 + Math.random() * (viewW + 0.8);
  };

  let visible = true;
  let frameId = 0;
  let last = performance.now();
  const start = last;
  const render = () => renderer.render(scene, camera);

  const moveCows = (dt, t) => {
    cows.forEach((c, i) => {
      if (c.wait > 0) {
        c.wait -= dt;
        c.walking = Math.max(0, c.walking - dt * 2.5);
        if (c.wait <= 0) {
          // pick somewhere new to walk to
          const span = c.max - c.min;
          c.target = c.min + Math.random() * span;
          if (Math.abs(c.target - c.x) < 0.5) c.target = c.x < c.min + span / 2 ? c.x + 0.8 : c.x - 0.8;
          c.target = Math.min(c.max, Math.max(c.min, c.target));
        }
      } else {
        const dx = c.target - c.x;
        const want = dx >= 0 ? -0.35 : -Math.PI + 0.35; // three-quarter view, turning through facing us
        c.yaw += (want - c.yaw) * Math.min(1, dt * 2.5);
        if (Math.abs(dx) < 0.03) {
          c.wait = 4 + Math.random() * 6; // stop and graze a while
        } else if (Math.abs(want - c.yaw) < 0.25) {
          const speed = 0.16;
          c.x += Math.sign(dx) * Math.min(Math.abs(dx), speed * dt);
          c.step += speed * dt * 26;
          c.walking = Math.min(1, c.walking + dt * 2.5);
        }
      }
      c.cow.position.set(c.x, 0, c.z);
      c.cow.rotation.y = c.yaw;
      const swing = Math.sin(c.step) * 0.35 * c.walking;
      c.legs.forEach(({ hip, phase }) => (hip.rotation.z = phase ? -swing : swing));
      const graze = (1 - c.walking) * Math.max(0, Math.sin(t * 0.6 + i * 2));
      c.head.rotation.z = -0.5 - graze * 0.5 + c.walking * 0.35; // head down to graze, up to walk
      c.tail.rotation.x = Math.sin(t * 2 + i) * 0.4;
    });
  };

  // turn smoothly towards a heading (the shortest way round)
  const turnTo = (from, to, k) => {
    let d = to - from;
    while (d > Math.PI) d -= 2 * Math.PI;
    while (d < -Math.PI) d += 2 * Math.PI;
    return from + d * Math.min(1, k);
  };
  // pick a new spot along an animal's stretch, at least `far` away when there is room
  const newTarget = (a, far) => {
    const span = a.max - a.min;
    let x = a.min + Math.random() * span;
    if (Math.abs(x - a.x) < far) x = a.x < a.min + span / 2 ? a.x + far : a.x - far;
    return Math.min(a.max, Math.max(a.min, x));
  };

  // Deer: graze a while, then bound off to somewhere new, in springy strides with now and then a
  // big leap, legs reaching out in the air and gathered on landing
  const moveDeer = (dt, t) => {
    herd.forEach((d, i) => {
      const dx = d.target - d.x;
      if (d.wait > 0) {
        d.wait -= dt;
        d.run = Math.max(0, d.run - dt * 3);
        if (d.wait <= 0) d.target = newTarget(d, 1.5);
      } else {
        const want = dx >= 0 ? -0.35 : -Math.PI + 0.35;
        d.yaw = turnTo(d.yaw, want, dt * 5);
        if (Math.abs(dx) < 0.05) {
          d.wait = 3 + Math.random() * 6;
        } else if (Math.abs(want - d.yaw) < 0.3) {
          const speed = 0.95 * d.run + 0.1;
          d.x += Math.sign(dx) * Math.min(Math.abs(dx), speed * dt);
          d.step += dt * 10;
          d.run = Math.min(1, d.run + dt * 2.5);
        }
      }
      const stride = Math.floor(d.step / Math.PI);
      if (stride !== d.stride) {
        d.stride = stride;
        d.hop = Math.random() < 0.18 ? 0.26 : 0.07; // now and then a big leap
      }
      const air = Math.sin(d.step % Math.PI); // 0 on the ground, 1 at the top of a stride
      d.deer.position.set(d.x, air * d.hop * d.run, d.z);
      d.deer.rotation.y = d.yaw;
      d.body.rotation.z = Math.cos(d.step % Math.PI) * (d.hop > 0.1 ? 0.22 : 0.1) * d.run;
      const reach = d.run * (-0.3 + 1.05 * air);
      d.legs.forEach(({ hip, front }) => (hip.rotation.z = front * reach));
      const graze = (1 - d.run) * Math.max(0, Math.sin(t * 0.5 + i * 2.3));
      d.head.rotation.z = -graze * 1.1 + d.run * 0.15;
    });
  };

  // Peacocks: walk a little, peck, and now and then turn to face us and open the fan, with a
  // shiver of the feathers, then fold it and walk on
  const movePeacocks = (dt, t) => {
    peacocks.forEach((p, i) => {
      const dx = p.target - p.x;
      let want = dx >= 0 ? -0.35 : -Math.PI + 0.35;
      if (p.wait > 0) {
        p.wait -= dt;
        p.walking = Math.max(0, p.walking - dt * 3);
        if (p.show > 0) {
          p.show -= dt;
          want = -Math.PI / 2; // face us to show the fan
        }
        if (p.wait <= 0) p.target = newTarget(p, 0.4);
      } else if (Math.abs(dx) < 0.02) {
        p.wait = 3 + Math.random() * 5;
        if (Math.random() < 0.45) p.show = p.wait - 0.8;
      } else if (Math.abs(want - p.yaw) < 0.3) {
        p.x += Math.sign(dx) * Math.min(Math.abs(dx), 0.07 * dt);
        p.step += dt * 9;
        p.walking = Math.min(1, p.walking + dt * 3);
      }
      p.yaw = turnTo(p.yaw, want, dt * 3);
      p.open += ((p.show > 0 ? 1 : 0) - p.open) * Math.min(1, dt * 2.5);
      p.bird.position.set(p.x, 0, p.z);
      p.bird.rotation.y = p.yaw;
      const shiver = p.open > 0.9 ? Math.sin(t * 40) * 0.02 : 0;
      p.feathers.forEach(({ pivot, a }) => {
        pivot.rotation.z = Math.PI / 2 + 0.15 + (0.3 - Math.PI / 2 - 0.15) * p.open;
        pivot.rotation.x = a * p.open + shiver;
      });
      const swing = Math.sin(p.step) * 0.5 * p.walking;
      p.legs.forEach(({ hip, phase }) => (hip.rotation.z = phase ? -swing : swing));
      const peck = (1 - p.walking) * (1 - p.open) * Math.max(0, Math.sin(t * 2.2 + i * 3)) ** 3;
      p.head.position.y = 0.31 - peck * 0.12;
      p.head.position.x = 0.1 + peck * 0.05;
    });
  };

  // Life on the water: egrets fish and now and then fly off to a new spot; ducks paddle to and fro
  // along a bank, the ducklings in a line behind; the lamps drift downstream, flames flickering
  const egretSpot = (e) => {
    const q = riverAt(e.d, e.side * (riverAt(e.d, 0).half - 0.03));
    return { x: q.x, z: q.z, yaw: Math.atan2(-q.dz, q.dx) + e.side * 0.6 };
  };
  const moveWater = (dt, t) => {
    if (riverLens.length < 2) return;
    const total = riverLens[riverLens.length - 1];
    const toSteps = riverLens[Math.max(0, toGhat - 1)];
    egrets.forEach((e, i) => {
      e.wait -= dt;
      if (e.flying) {
        e.u = Math.min(1, e.u + dt / 2.8);
        const u = e.u * e.u * (3 - 2 * e.u);
        e.bird.position.set(e.from.x + (e.to.x - e.from.x) * u, Math.sin(Math.PI * e.u) * 0.5, e.from.z + (e.to.z - e.from.z) * u);
        e.bird.rotation.y = Math.atan2(-(e.to.z - e.from.z), e.to.x - e.from.x);
        const flap = Math.sin(t * 11 + i);
        e.wings.forEach(({ pivot, side }) => (pivot.rotation.x = side * (0.3 - 0.9 * flap) * (e.u < 0.96 ? 1 : 0)));
        e.legs.rotation.z = 1.2 * Math.sin(Math.PI * e.u);
        e.neck.rotation.z = 0.5 * Math.sin(Math.PI * e.u);
        if (e.u >= 1) {
          e.flying = false;
          e.wait = 12 + Math.random() * 16;
        }
        return;
      }
      const at = egretSpot(e);
      e.bird.position.set(at.x, 0, at.z);
      e.bird.rotation.y = at.yaw;
      e.wings.forEach(({ pivot, side }) => (pivot.rotation.x = side * 1.3));
      e.legs.rotation.z = 0;
      const strike = Math.max(0, Math.sin(t * 0.7 + i * 2.1)) ** 6; // now and then a stab at a fish
      e.neck.rotation.z = -1.1 * strike;
      if (e.wait <= 0 && dt > 0) {
        e.from = at;
        e.d = 0.8 + Math.random() * Math.max(0.5, toSteps - 2.2);
        e.side = Math.random() < 0.5 ? 1 : -1;
        e.to = egretSpot(e);
        e.u = 0;
        e.flying = true;
      }
    });
    flocks.forEach((f) => {
      f.d += f.dir * 0.05 * dt;
      if (f.d > f.max || f.d < f.min) {
        f.dir = -f.dir;
        f.d = Math.min(f.max, Math.max(f.min, f.d));
      }
      f.ducks.forEach((duck, k) => {
        const q = riverAt(f.d - f.dir * k * 0.1, f.off);
        duck.position.set(q.x, 0.006 + Math.sin(t * 3 + k * 1.3) * 0.003, q.z);
        duck.rotation.y = Math.atan2(-q.dz * f.dir, q.dx * f.dir);
      });
    });
    diyas.forEach((y, i) => {
      y.d = (y.d + 0.04 * dt) % total;
      const q = riverAt(y.d, y.off * (riverAt(y.d, 0).half / 0.31));
      y.diya.position.set(q.x, 0.01 + Math.sin(t * 1.6 + i) * 0.003, q.z);
      y.diya.rotation.y = t * y.spin;
      y.flame.scale.set(1, 1 + 0.25 * Math.sin(t * 17 + i * 3) * Math.sin(t * 5.3 + i), 1);
      y.glow.scale.setScalar(0.16 * (1 + 0.1 * Math.sin(t * 13 + i * 2)));
    });
  };

  // Frame rate: 60, or 30 in lite mode. A speed check after loading has settled steps down to lite
  // mode only if the device is clearly too slow, and to the drawn temple only if even that is.
  // It uses the middle (median) frame time, so one busy moment (opening search, starting audio,
  // changing language) is not mistaken for a slow device.
  let fps = lite ? 30 : 60;
  const check = { gaps: [], from: performance.now() + 5000, slow: 0 };
  const goLite = () => {
    lite = true;
    fps = 30;
    renderer.setPixelRatio(pixelRatio());
    renderer.setSize(width, height, false);
    layout();
  };
  const watch = (now, gap) => {
    if (now < check.from || gap > 250) return; // skip loading time and tab switches
    check.gaps.push(gap);
    if (check.gaps.length < 120) return;
    const sorted = check.gaps.sort((a, b) => a - b);
    const middle = sorted[sorted.length >> 1];
    check.gaps = [];
    if (middle < (1000 / fps) * 1.6) {
      check.from = Infinity; // fine: stop checking
      return;
    }
    check.slow += 1;
    if (check.slow < 2) return; // must be slow twice in a row
    check.slow = 0;
    if (!lite) {
      goLite();
      check.from = now + 1000;
    } else {
      check.from = Infinity;
      onSlow?.();
    }
  };

  const frame = (now) => {
    frameId = requestAnimationFrame(frame);
    if (!visible || document.hidden) {
      last = now;
      return;
    }
    if (now - last < 1000 / fps - 2) return;
    const gap = now - last;
    const dt = Math.min(0.1, gap / 1000);
    last = now;
    watch(now, gap);
    const t = (now - start) / 1000;
    const ease = 1 - Math.pow(0.97, dt * 60); // same feel at any frame rate
    lookNow.x += (lookWanted.x - lookNow.x) * ease;
    lookNow.y += (lookWanted.y - lookNow.y) * ease;
    placeView();
    if (animate) {
      // Wind: a steady breeze from the left with slow gusts; everything leans and moves with it
      wind = Math.min(1, Math.max(0.15, 0.55 + 0.25 * Math.sin(t * 0.23) + 0.2 * Math.sin(t * 0.61 + 1.3)));
      flagTime += dt * (0.6 + 0.7 * wind);
      waveFlag(flagTime);
      const lean = ({ crown, slot }) => {
        crown.rotation.z = -wind * 0.07 + Math.sin(t * 2.3 + slot) * 0.02 * (0.3 + wind);
        crown.rotation.x = Math.sin(t * 1.7 + slot * 2) * 0.012 * wind;
      };
      trees.forEach(lean);
      grove.forEach(lean);
      sway(t);
      nod(t);
      flutter(t);
      moveCows(dt, t);
      moveDeer(dt, t);
      movePeacocks(dt, t);
      moveWater(dt, t);
      rowBoat(dt, t);
      sing(dt, t);
      birds.forEach((b) => {
        const p = ((t * b.speed + b.offset) % 1.2) - 0.1;
        b.bird.position.set(-viewW / 2 + p * viewW, yAt(b.sy, -3) + Math.sin(t * 1.3 + b.offset * 9) * 0.12, -3);
        const flap = Math.sin(t * 9 + b.offset * 20) * 0.7;
        b.left.rotation.x = flap;
        b.right.rotation.x = -flap;
      });
      clumps.forEach(({ leaves }) =>
        leaves.forEach(({ leaf, tilt, phase }) => (leaf.rotation.z = tilt - wind * 0.14 + Math.sin(t * 2.1 + phase) * 0.06 * wind)),
      );
      clouds.forEach((c) => {
        c.x += c.speed * (0.5 + wind) * dt;
        const half = c.sprite.scale.x / 2;
        if (c.x - half > viewW / 2 + 1) c.x = -viewW / 2 - half - 1;
        c.sprite.position.set(c.x + cloudShift(), yAt(c.sy, c.z), c.z);
      });
      for (let i = 0; i < falling.count; i++) {
        const d = drift[i];
        if (d.fresh) {
          resetLeaf(d, true);
          d.fresh = false;
        }
        d.y -= d.fall * dt;
        d.x += (0.1 + wind * 0.5 + Math.sin(t * 0.8 + d.phase) * 0.15) * dt;
        if (d.y < yAt(-1.9, d.z) || d.x > viewW / 2 + 0.6) resetLeaf(d, false);
        placeLeaf(d, i, t);
      }
      falling.instanceMatrix.needsUpdate = true;
    }
    render();
  };

  const placeStill = () => {
    // without animation: cows, clouds and leaves where they would be at the start
    moveCows(0, 0);
    moveDeer(0, 0);
    movePeacocks(0, 0);
    moveWater(0, 0);
    clouds.forEach((c) => c.sprite.position.set(c.x + cloudShift(), yAt(c.sy, c.z), c.z));
    for (let i = 0; i < falling.count; i++) {
      if (drift[i].fresh) {
        resetLeaf(drift[i], true);
        drift[i].fresh = false;
      }
      placeLeaf(drift[i], i, 0);
    }
    falling.instanceMatrix.needsUpdate = true;
  };

  // at: where the temple stands, 0–1 across the header
  const resize = (w, h, at = templeFrac) => {
    width = Math.max(1, w);
    height = Math.max(1, h);
    templeFrac = at;
    const ratio = pixelRatio(); // browser zoom changes it
    if (renderer.getPixelRatio() !== ratio) renderer.setPixelRatio(ratio);
    renderer.setSize(width, height, false);
    layout();
    placeView();
    if (!animate) placeStill();
    render();
  };

  applyMood();
  placeView();
  if (animate) frameId = requestAnimationFrame(frame);

  return {
    resize,
    setVisible: (v) => (visible = v),
    setSun: (x, y) => {
      // x, y are 0–1 across the screen; keep only a small share of the movement
      lookWanted.x = Math.min(0.5, Math.max(-0.5, x - 0.5));
      lookWanted.y = Math.min(0.5, Math.max(-0.5, y - 0.5));
      if (!animate) {
        lookNow.x = lookWanted.x;
        lookNow.y = lookWanted.y;
        placeView();
        placeStill();
        render();
      }
    },
    setJourney: (p) => {
      setJourney(p);
      rowBoat(0, 0);
      if (!animate) render();
    },
    setMood: () => {
      applyMood();
      if (!animate) render();
    },
    dispose: () => {
      cancelAnimationFrame(frameId);
      scene.traverse((o) => {
        o.geometry?.dispose();
        const m = o.material;
        (Array.isArray(m) ? m : m ? [m] : []).forEach((x) => {
          x.map?.dispose();
          x.dispose();
        });
      });
      renderer.dispose();
    },
  };
}
