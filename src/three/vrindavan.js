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
const RIVER_FAR = -2.7; // … and here, near the mist
const GROUND_FAR = -3.15; // the far edge of the ground, where the river comes out of the haze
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

  // a wooden post at the water's edge, where the boat ties up
  const landingX = xEnd + GHAT_STEPS * GHAT_TREAD;
  const moor = shadowy(new Mesh(new CylinderGeometry(0.018, 0.022, 0.2, 6), mat("#6b4a2c")));
  moor.position.set(landingX - 0.02, 0.08, cz + stepW / 2 - 0.03);
  ghat.add(moor);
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
    if (k < 0.55 || k < Math.abs(bends[m - 1]) || k < Math.abs(bends[m + 1]) || m - last < half * 2) continue;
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

// A small old stone bridge with one arch, built across its own x axis (length about 1.3, the river
// at most 0.7 wide under it). The arch stands 0.28 above the water, so the boat passes under it.
const BRIDGE_L = 1.3;
function makeBridge() {
  const L = BRIDGE_L;
  const A = 0.4; // half the arch's span
  const W = 0.3; // the deck's width
  const RISE = 0.4;
  const top = (x) => 0.03 + (RISE - 0.03) * Math.pow(Math.max(0, Math.cos((x / (L / 2)) * (Math.PI / 2))), 0.8);
  const arch = (x) => (Math.abs(x) < A ? 0.28 * Math.sqrt(1 - (x / A) ** 2) : -0.02);
  const xs = [];
  for (let i = 0; i <= 26; i++) xs.push(-L / 2 + (i * L) / 26);
  const quad = (arr, a, b, c, d) => arr.push(...a, ...b, ...c, ...a, ...c, ...d);
  const toMesh = (arr, material) => {
    const geo = new BufferGeometry();
    geo.setAttribute("position", new Float32BufferAttribute(arr, 3));
    geo.computeVertexNormals();
    return shadowy(new Mesh(geo, material));
  };
  const stone = [];
  const trim = [];
  const shade = [];
  for (let i = 0; i < xs.length - 1; i++) {
    const [x0, x1] = [xs[i], xs[i + 1]];
    const [t0, t1] = [top(x0), top(x1)];
    const [b0, b1] = [arch(x0), arch(x1)];
    for (const z of [W / 2, -W / 2]) {
      quad(stone, [x0, b0, z], [x1, b1, z], [x1, t1, z], [x0, t0, z]); // the side walls
      const pz = z * 0.92;
      quad(trim, [x0, t0, pz], [x1, t1, pz], [x1, t1 + 0.07, pz], [x0, t0 + 0.07, pz]); // low parapets
      quad(trim, [x0, t0 + 0.07, pz - 0.012], [x1, t1 + 0.07, pz - 0.012], [x1, t1 + 0.07, pz + 0.012], [x0, t0 + 0.07, pz + 0.012]);
      if (Math.abs(x0) < A - 0.001) {
        const ez = z * 1.01;
        quad(trim, [x0, b0, ez], [x1, b1, ez], [x1, b1 + 0.035, ez], [x0, b0 + 0.035, ez]); // the arch's ring
      }
    }
    quad(stone, [x0, t0, -W / 2], [x1, t1, -W / 2], [x1, t1, W / 2], [x0, t0, W / 2]); // the deck
    if (Math.abs(x0) < A - 0.001) {
      quad(shade, [x0, b0, W / 2], [x1, b1, W / 2], [x1, b1, -W / 2], [x0, b0, -W / 2]); // under the arch
      shade.push(x0, 0.012, 0, x1, 0.012, 0, x1, b1, 0, x0, 0.012, 0, x1, b1, 0, x0, b0, 0); // dark inside
    }
  }
  const bridge = new Group();
  bridge.add(
    toMesh(stone, mat("#e3cfa8", { side: DoubleSide })),
    toMesh(trim, mat("#c9b089", { side: DoubleSide })),
    toMesh(shade, mat("#4a3b2c", { side: DoubleSide })),
  );
  return bridge;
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
  // the river: in from the right far back, then it bends round towards us past the temple's ghat
  // (its shape is made in layout, as it depends on the width)
  const river = new Mesh(new BufferGeometry(), mat("#5aa7c8", { roughness: 0.25, metalness: 0.15, flatShading: false, side: DoubleSide }));
  river.receiveShadow = true;
  scene.add(river);
  const sand = new Mesh(new BufferGeometry(), mat("#e6d2a8", { flatShading: false }));
  sand.receiveShadow = true;
  scene.add(sand);
  const bridge = makeBridge();
  scene.add(bridge);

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
  for (let i = 0; i < 14; i++) {
    const t = makeTree(0.8 + ((i * 37) % 10) / 22, i);
    scene.add(t.tree);
    trees.push({ ...t, slot: i });
  }
  // a few small trees on the temple's side of the river, low and to the sides (half in lite mode)
  const grove = [];
  for (let i = 0; i < (lite ? 2 : 4); i++) {
    const t = makeTree(0.55 + ((i * 29) % 10) / 50, i + 3);
    scene.add(t.tree);
    grove.push({ ...t, slot: 14 + i });
  }
  const tulsis = [];
  for (let i = 0; i < 3; i++) {
    const t = makeTulsi();
    scene.add(t);
    tulsis.push(t);
  }
  // the white cow in front, the brown one behind (its back stays clear of the river's nearest bend)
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

    // the river: it comes out of the haze far back, winds towards us in a few big bends (a
    // "sine-generated" curve, the shape real rivers wind in: the heading swings to and fro along
    // the water), then from B one last curve round to the ghat's steps at G (with the bend before
    // it, an S), then on towards us and out at the bottom. Its bends swing between RIVER_NEAR and
    // RIVER_FAR; that depth sets their size, so wide screens get more of them (up to 3), not bigger.
    const land = ghat.localToWorld(landing.clone());
    const across = new Vector2(Math.cos(TEMPLE_TURN), -Math.sin(TEMPLE_TURN)); // from the steps into the water
    const flow = new Vector2(-across.y, across.x); // past the steps: towards us, to the left
    const G = new Vector2(land.x, land.z).addScaledVector(across, RIVER_W / 2 - 0.16);
    const SWING = 1.3; // how far the heading swings either way (about 75°)
    const heading = (u) => SWING * (Math.sin(2 * Math.PI * u) + 0.18 * Math.sin(4 * Math.PI * u + 0.9)); // u: bends along
    // walk the curve upstream from B for one bend's length (unit steps), to measure it
    const walkBends = (bends, step) => {
      const pts = [new Vector2(0, 0)];
      let x = 0;
      let z = 0;
      for (let u = step; u <= bends + 1e-9; u += step) {
        const th = heading(u);
        x += Math.cos(th) * step;
        z -= Math.sin(th) * step; // > 0: turning away from us
        pts.push(new Vector2(x, z));
      }
      return pts;
    };
    const unit = walkBends(1, 0.01);
    const unitDepth = Math.max(...unit.map((q) => q.y)) - Math.min(...unit.map((q) => q.y));
    const bendLen = (RIVER_NEAR - RIVER_FAR) / unitDepth; // one bend's length along the water
    const bendWide = unit[unit.length - 1].x * bendLen; // … and how far it gets across
    const bx = G.x + 1.6;
    const loops = Math.max(1, Math.min(3, Math.floor((viewW / 2 - 1.5 - bx) / bendWide - 0.3)));
    const up = walkBends(loops + 0.25, 0.2 / bendLen).map((q) => q.multiplyScalar(bendLen));
    const top = Math.max(...up.map((q) => q.y));
    const B = new Vector2(bx, RIVER_NEAR - top);
    up.forEach((q) => q.add(B));
    // then up and away into the haze, turning to head straight back
    let th = heading(loops + 0.25);
    const tail = up[up.length - 1].clone();
    while (tail.y > GROUND_FAR) {
      th += (Math.PI / 2 - th) * 0.15;
      tail.add(new Vector2(Math.cos(th) * 0.2, -Math.sin(th) * 0.2));
      up.push(tail.clone());
    }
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
    const riverRight = Math.max(...riverLine.slice(0, meanderEnd + 1).map((q) => q.x)); // where the river comes out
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

    // trees: a handful, well apart, most in a row behind and one or two in front, starting past
    // the river's last bend (so none stands under the sun). Each tree in the back row stands on
    // whichever bank is nearest its spot, never in the water or on the sand; a front tree that
    // would stand in the kirtan's way joins the back row.
    const shown = Math.min(7, Math.max(3, Math.round(aspect * 0.45)));
    const from = Math.max(0.24, (templeEnd + viewW / 2) / viewW + 0.03);
    const dry = (x, z) => z >= -3.05 && z <= -0.95 && !inRiver(x, z, 0.25) && !inSand(x, z);
    trees.forEach(({ tree, slot }) => {
      tree.visible = slot < shown;
      const f = from + (slot / Math.max(1, shown - 1)) * (0.98 - from) + ((slot * 13) % 7) / 140;
      const x = xAt(f);
      const front = slot % 4 === 1 && (x < walk.min - 0.8 || x > walk.max + 0.8);
      let z = 0.6;
      if (!front) {
        const home = -1.3 - (slot % 3) * 0.35;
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

    // the bridge: just upstream of the ghat's steps, straight across the water, its ends on both
    // banks and clear of the ghat
    const inGhat = (x, z) => {
      const dx = x - templeX;
      const dz = z - TEMPLE_Z;
      const lx = dx * turnC - dz * turnS;
      const lz = dx * turnS + dz * turnC;
      return lx > -1.12 * TEMPLE_SCALE - 0.1 && lx < landing.x + 0.15 && Math.abs(lz) < 0.95 * TEMPLE_SCALE + 0.15;
    };
    let at = toGhat - 1;
    for (let d = 0; at > meanderEnd + 1; at--) {
      d += riverLine[at].distanceTo(riverLine[at - 1]);
      if (d < 0.75) continue;
      const n = lineNormal(riverLine, at);
      const ends = [1, -1].map((side) => riverLine[at].clone().addScaledVector(n, (side * BRIDGE_L) / 2));
      if (!ends.some((e) => inGhat(e.x, e.y))) break;
    }
    const across0 = lineNormal(riverLine, at);
    bridge.position.set(riverLine[at].x + across0.x * riverShift[at], 0, riverLine[at].y + across0.y * riverShift[at]);
    bridge.rotation.y = Math.atan2(-across0.y, across0.x);

    // tulsi pots on the meadow just past the bend, stepping right if the water is near
    tulsis.forEach((t, i) => {
      let x = templeEnd + 0.1 + i * 0.3;
      while (inRiver(x, 0.95, 0.2)) x += 0.3;
      t.position.set(x, 0, 0.95);
      t.rotation.y = Math.PI / 4;
    });

    // cows wander between the temple and the right edge: the brown one behind, near the river
    // but clear of its nearest bend; the white one in front, past where the kirtan walks
    cows.forEach((c, i) => {
      // (the brown one walks right of where the river comes out, clear of its bends)
      c.min = Math.min(viewW / 2 - 1.5, i ? Math.max(templeEnd + 0.6, riverRight + 0.9) : walk.max + 0.9);
      c.max = Math.max(c.min + 0.5, viewW / 2 - 0.4);
      if (!c.placed || c.x < c.min || c.x > c.max) {
        c.x = c.min + (c.max - c.min) * (i ? 0.62 : 0.28);
        c.target = c.x;
        c.placed = true;
      }
    });

    // the boat's way: from where the river comes out of the haze along it to the ghat's steps
    voyage.path = riverLine.slice(2, toGhat);
    voyage.lens = [0];
    for (let i = 1; i < voyage.path.length; i++) voyage.lens.push(voyage.lens[i - 1] + voyage.path[i].distanceTo(voyage.path[i - 1]));
    voyage.total = voyage.lens[voyage.lens.length - 1] || 1;
    rowBoat(0, 0);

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
