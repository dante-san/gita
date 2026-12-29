// The boat on the river, and the man who rows it.
import { BoxGeometry, Color, CylinderGeometry, DoubleSide, Float32BufferAttribute, Group, Mesh, MeshBasicMaterial, Object3D, RingGeometry, SphereGeometry, TorusGeometry, Vector3 } from "three";
import { mat, shadowy } from "./base";
import { mergeParts } from "./merge";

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

export function createVoyage(scene) {
  // The boat on the river: where it is follows how far the reader is through the Gita (0 … 1)
  const { boat, man, oars, arms: rowArms, tips } = mergeParts(makeBoat(), "boat");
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

  // The boat's way: from just inside the right edge along the river to the ghat's steps (it ties up
  // a little upstream of them, by the post, clear of the bamboo walkway)
  const lay = (river, viewW) => {
    const line = river.line();
    let stop = river.toGhat() - 1;
    for (let d = 0; stop > 1 && d < 0.68; stop--) d += line[stop].distanceTo(line[stop - 1]);
    voyage.path = line.slice(0, stop + 1).filter((q) => q.x < viewW / 2 - 0.4);
    voyage.lens = [0];
    for (let i = 1; i < voyage.path.length; i++) voyage.lens.push(voyage.lens[i - 1] + voyage.path[i].distanceTo(voyage.path[i - 1]));
    voyage.total = voyage.lens[voyage.lens.length - 1] || 1;
    rowBoat(0, 0);
  };
  return { lay, row: rowBoat, setJourney };
}
