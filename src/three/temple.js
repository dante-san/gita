// Sri Mandir of Puri, and the stone ghat it stands on.
import { BoxGeometry, BufferGeometry, Color, ConeGeometry, CylinderGeometry, DoubleSide, Float32BufferAttribute, Group, InstancedMesh, LatheGeometry, Mesh, MeshBasicMaterial, MeshLambertMaterial, Object3D, SphereGeometry, TorusGeometry, Vector2, Vector3 } from "three";
import { mat, shadowy } from "./base";
import { RIVER_W } from "./river";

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
export function makeTemple() {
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

// --- The ghat: a raised stone platform under the temple, with broad steps down into the river -----
export const GHAT_H = 0.15; // the platform's height; the temple stands on it
export const GHAT_STEPS = 6;
export const GHAT_TREAD = 0.1;
// s: the temple's scale. Built in the temple's own directions (it is turned), in scene units.
export function makeGhat(s) {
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
