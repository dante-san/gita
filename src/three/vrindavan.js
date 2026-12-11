// A small low-poly Vrindavan behind the header: Sri Mandir of Puri (the Odisha-style curved tower
// and stepped halls) with its saffron flag, kadamba trees, tulsi and flowers, cows that walk and
// graze, birds, the Yamuna, hills and far mountains rising out of the mist and above the clouds,
// leafy plants along the bottom and leaves drifting in the wind.
// Seen from above at 30°, like an isometric game, with the temple turned to its corner. A breeze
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

// --- The hill the temple stands on ----------------------------------------------------------------
const HILL_H = 0.95; // height of its flat top
const HILL_TOP = 1.5; // radius of the flat top (the temple's base fits on it)
const HILL_FOOT = 2.75; // radius at the ground
// its side, from the foot up to the top edge (radius, height)
const HILL_SIDE = [
  [HILL_FOOT, 0],
  [2.5, 0.16],
  [2.2, 0.44],
  [1.92, 0.7],
  [1.68, 0.88],
  [HILL_TOP, HILL_H],
];
// height of the hill's side at a distance r from its middle
const hillHeightAt = (r) => {
  if (r <= HILL_TOP) return HILL_H;
  for (let i = 1; i < HILL_SIDE.length; i++) {
    const [r0, y0] = HILL_SIDE[i - 1];
    const [r1, y1] = HILL_SIDE[i];
    if (r <= r0 && r >= r1) return y0 + ((r0 - r) / (r0 - r1)) * (y1 - y0);
  }
  return 0;
};

function makeHill() {
  const hill = new Group();
  const points = [...HILL_SIDE, [0, HILL_H]].map(([r, y]) => new Vector2(r, y));
  const geo = new LatheGeometry(points, 30);
  // a little uneven, darker green low down and lighter at the top
  const pos = geo.attributes.position;
  const colors = [];
  const low = new Color("#5e9640");
  const high = new Color("#8cc063");
  const c = new Color();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    if (y < HILL_H - 0.001 && y > 0.001) {
      const a = Math.atan2(x, z);
      const k = 1 + 0.05 * Math.sin(a * 5 + 1.3) + 0.03 * Math.sin(a * 11);
      pos.setXYZ(i, x * k, y + 0.03 * Math.sin(a * 7), z * k);
    }
    c.copy(low).lerp(high, Math.min(1, y / HILL_H) * 0.9 + 0.05 * Math.sin(i));
    colors.push(c.r, c.g, c.b);
  }
  geo.setAttribute("color", new Float32BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  hill.add(shadowy(new Mesh(geo, mat("#ffffff", { vertexColors: true }))));

  // grey rocks on the slopes, towards us
  const rock = mat("#9a9488");
  [
    [-0.9, 2.15, 0.11],
    [-0.35, 2.4, 0.07],
    [0.95, 2.05, 0.09],
    [1.35, 2.5, 0.06],
    [-1.4, 1.85, 0.08],
  ].forEach(([a, r, size], i) => {
    const m = shadowy(new Mesh(new IcosahedronGeometry(size, 0), rock));
    m.position.set(Math.sin(a) * r, hillHeightAt(r) + size * 0.3, Math.cos(a) * r);
    m.rotation.set(i, i * 2, 0);
    m.scale.y = 0.7;
    hill.add(m);
  });

  // stone steps from the temple down to the meadow
  const step = new BoxGeometry(0.34, 0.05, 0.13);
  const stoneStep = mat("#d6c4a4");
  const PATH = 0.55; // the way down, turned a little to the right
  for (let i = 0; i < 7; i++) {
    const r = HILL_TOP - 0.05 + (i / 6) * (HILL_FOOT - HILL_TOP + 0.05);
    const m = shadowy(new Mesh(step, stoneStep));
    m.position.set(Math.sin(PATH) * r, hillHeightAt(r) + 0.012, Math.cos(PATH) * r);
    m.rotation.y = PATH;
    hill.add(m);
  }
  return hill;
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

const TEMPLE_SCALE = 0.6;
const TEMPLE_RIGHT = 1.95; // right edge of the (turned) temple on screen, from the main tower, before scaling
const TEMPLE_Z = -0.55;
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
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, lite ? 1 : 1.5));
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
  const river = new Mesh(new PlaneGeometry(96, 0.7), mat("#5aa7c8", { roughness: 0.25, metalness: 0.15, flatShading: false }));
  river.rotation.x = -Math.PI / 2;
  river.position.set(0, 0.01, -2.4);
  river.receiveShadow = true;
  scene.add(river);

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
  const hill = makeHill();
  scene.add(hill);
  // the middle of the temple's base, from the temple's own position (it is turned 45°)
  const BASE_X = 0.657 * TEMPLE_SCALE;
  const BASE_Z = 0.587 * TEMPLE_SCALE;

  const trees = [];
  const tulsis = [];
  const birds = [];
  for (let i = 0; i < 14; i++) {
    const t = makeTree(0.8 + ((i * 37) % 10) / 22, i);
    scene.add(t.tree);
    trees.push({ ...t, slot: i });
  }
  for (let i = 0; i < 3; i++) {
    const t = makeTulsi();
    scene.add(t);
    tulsis.push(t);
  }
  const cows = [
    ["#f5efe2", 0.45],
    ["#d9b38c", -0.55],
  ].map(([color, z], i) => {
    const c = makeCow(color);
    scene.add(c.cow);
    return { ...c, z, x: 0, target: 0, wait: 1 + i * 3, step: 0, walking: 0, yaw: -0.35, min: 0, max: 1, placed: false };
  });
  for (let i = 0; i < 5; i++) {
    const b = makeBird();
    scene.add(b.bird);
    birds.push({ ...b, offset: i * 0.37, speed: 0.06 + (i % 3) * 0.015, sy: 0.95 + (i % 3) * 0.18 });
  }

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
      tuftDummy.scale.setScalar(g.size);
      tuftDummy.updateMatrix();
      grass.setMatrixAt(i, tuftDummy.matrix);
    }
    grass.instanceMatrix.needsUpdate = true;
  };
  let wind = 0.5;
  let flagTime = 0;

  // A meadow of flowers in the grass and up the hill (one shape drawn many times); they nod in the wind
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
      bloomDummy.scale.setScalar(b.size);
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
    temple.position.set(templeX, HILL_H, TEMPLE_Z);
    temple.rotation.y = -Math.PI / 4; // seen from its front-left corner, halls coming towards us
    // the hill sits under the middle of the temple's base
    const hillX = templeX + BASE_X;
    const hillZ = TEMPLE_Z + BASE_Z;
    hill.position.set(hillX, 0, hillZ);
    const templeEnd = hillX + HILL_FOOT; // everything else starts past the foot of the hill

    // trees: a row behind, with gaps, plus a few in front, starting past the temple and the title
    // fewer trees on narrow screens so the strip doesn't look crowded
    const shown = Math.min(trees.length, Math.max(4, Math.round(aspect * 1.15)));
    const from = Math.max(0.24, (templeEnd + viewW / 2) / viewW + 0.03);
    trees.forEach(({ tree, slot }) => {
      tree.visible = slot < shown;
      const f = from + (slot / Math.max(1, shown - 1)) * (0.98 - from) + ((slot * 13) % 7) / 140;
      const front = slot % 4 === 1;
      tree.position.set(xAt(f), 0, front ? 0.6 : -1.3 - (slot % 3) * 0.35);
      tree.rotation.y = slot;
    });
    tulsis.forEach((t, i) => {
      t.position.set(templeEnd + 0.1 + i * 0.3, 0, 0.95);
      t.rotation.y = Math.PI / 4;
    });

    // cows wander between the temple and the right edge
    cows.forEach((c, i) => {
      c.min = templeEnd + 0.6;
      c.max = Math.max(c.min + 0.5, viewW / 2 - 0.4);
      if (!c.placed || c.x < c.min || c.x > c.max) {
        c.x = c.min + (c.max - c.min) * (i ? 0.62 : 0.28);
        c.target = c.x;
        c.placed = true;
      }
    });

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
    tufts.forEach((g) => (g.x = xAt(g.f)));
    sway(0);

    // flowers: most across the meadow in front, some up the front of the hill
    flowers.count = Math.min(FLOWERS, Math.max(30, Math.round(aspect * (lite ? 8 : 18))));
    blooms.forEach((b, i) => {
      if (i % 4 === 3) {
        const a = -1.3 + ((i * 0.618) % 1) * 2.6;
        const r = 1.7 + ((i * 0.37) % 1) * 0.95;
        b.x = hillX + Math.sin(a) * r;
        b.z = hillZ + Math.cos(a) * r;
        b.y = hillHeightAt(r) + 0.02;
      } else {
        b.x = xAt((i * 0.6180339 + 0.13) % 1);
        b.z = 0.2 + ((i * 7) % 18) / 10.5;
        b.y = 0.03;
      }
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

  // Frame rate: 60, or 30 in lite mode. A speed check after loading has settled steps down to lite
  // mode only if the device is clearly too slow, and to the drawn temple only if even that is.
  // It uses the middle (median) frame time, so one busy moment (opening search, starting audio,
  // changing language) is not mistaken for a slow device.
  let fps = lite ? 30 : 60;
  const check = { gaps: [], from: performance.now() + 5000, slow: 0 };
  const goLite = () => {
    lite = true;
    fps = 30;
    renderer.setPixelRatio(1);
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
      trees.forEach(({ crown, slot }) => {
        crown.rotation.z = -wind * 0.07 + Math.sin(t * 2.3 + slot) * 0.02 * (0.3 + wind);
        crown.rotation.x = Math.sin(t * 1.7 + slot * 2) * 0.012 * wind;
      });
      sway(t);
      nod(t);
      flutter(t);
      moveCows(dt, t);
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

  const resize = (w, h) => {
    width = Math.max(1, w);
    height = Math.max(1, h);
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
    setTempleAt: (f) => {
      templeFrac = f;
      layout();
      placeView();
      render();
    },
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
