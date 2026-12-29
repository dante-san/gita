// Life on the water: egrets, ducks, lotus beds and floating lamps (diyas).
import { AdditiveBlending, BoxGeometry, CircleGeometry, Color, ConeGeometry, CylinderGeometry, DoubleSide, Group, InstancedMesh, Mesh, MeshBasicMaterial, Object3D, SphereGeometry, Sprite, SpriteMaterial } from "three";
import { mat, shadowy } from "./base";
import { mergeParts } from "./merge";
import { glowTexture } from "./sky";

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

// Egrets fishing in the shallows (now and then one flies to a new spot), ducks paddling along the
// banks, beds of lotus by the banks, and small lamps floating slowly downstream, glowing (brighter
// at night: setNight)
export function createWaterLife(scene, river, lite) {
  const egrets = [0, 1, 2].slice(0, lite ? 2 : 3).map((i) => {
    const e = mergeParts(makeEgret(), "bird");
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
        const { duck } = mergeParts({ duck: makeDuck(duckling) }, "duck");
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

  // Life on the water: egrets fish and now and then fly off to a new spot; ducks paddle to and fro
  // along a bank, the ducklings in a line behind; the lamps drift downstream, flames flickering
  const egretSpot = (e) => {
    const q = river.at(e.d, e.side * (river.at(e.d, 0).half - 0.03));
    return { x: q.x, z: q.z, yaw: Math.atan2(-q.dz, q.dx) + e.side * 0.6 };
  };
  const moveWater = (dt, t) => {
    if (!river.length()) return;
    const total = river.length();
    const toSteps = river.toSteps();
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
        const q = river.at(f.d - f.dir * k * 0.1, f.off);
        duck.position.set(q.x, 0.006 + Math.sin(t * 3 + k * 1.3) * 0.003, q.z);
        duck.rotation.y = Math.atan2(-q.dz * f.dir, q.dx * f.dir);
      });
    });
    diyas.forEach((y, i) => {
      y.d = (y.d + 0.04 * dt) % total;
      const q = river.at(y.d, y.off * (river.at(y.d, 0).half / 0.31));
      y.diya.position.set(q.x, 0.01 + Math.sin(t * 1.6 + i) * 0.003, q.z);
      y.diya.rotation.y = t * y.spin;
      y.flame.scale.set(1, 1 + 0.25 * Math.sin(t * 17 + i * 3) * Math.sin(t * 5.3 + i), 1);
      y.glow.scale.setScalar(0.16 * (1 + 0.1 * Math.sin(t * 13 + i * 2)));
    });
  };

  // lotus beds by the banks, off the boat's way and clear of the ghat; the egrets' and ducks'
  // spots; the lamps spread along the whole river
  const lay = () => {
    const toSteps = river.toSteps();
    let pads = 0;
    let lotuses = 0;
    const beds = Math.min(16, Math.max(4, Math.round(toSteps / 2.6)));
    for (let k = 0; k < beds; k++) {
      const d = 0.6 + ((k * 0.618 + 0.13) % 1) * Math.max(0.5, toSteps - 2.0);
      const side = k % 2 ? 1 : -1;
      for (let j = 0; j < 5 && pads < PADS; j++) {
        const along = d + (j - 2) * 0.1 + (((j * 37) % 5) - 2) * 0.012;
        const off = side * (river.at(along, 0).half - 0.095 - ((j * 0.37 + k * 0.11) % 1) * 0.06);
        const q = river.at(along, off);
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
    diyas.forEach((y, i) => (y.d = (Math.floor(i / 2) / Math.ceil(diyas.length / 2) + (i % 2) * 0.006 + ((i * 0.37) % 1) * 0.02) * river.length()));
    moveWater(0, 0);
  };
  return { lay, move: moveWater, setNight: (night) => (diyaGlow.opacity = night ? 1 : 0.6) };
}
