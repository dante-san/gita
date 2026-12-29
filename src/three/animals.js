// Cows, deer, peacocks, butterflies and birds: how they look, and how they move about.
import { BoxGeometry, BufferGeometry, ConeGeometry, CylinderGeometry, DoubleSide, Float32BufferAttribute, Group, Mesh, MeshLambertMaterial, SphereGeometry } from "three";
import { mat, shadowy } from "./base";

// --- A spotted deer (chital), bow towards +x; legs swing from the hips; a fawn is smaller, no antlers
export function makeDeer(fawn) {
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
export function makePeacock() {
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

// --- Cows: the simple blocky ones, a white and a brown; they walk, stop to graze, walk on ------------
export function makeCow(color) {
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

// --- Birds --------------------------------------------------------------------------------------
export function makeBird() {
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

// A butterfly: a thin body along x and two wings that flap about it
export function makeButterfly(color) {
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

// --- How they move -----------------------------------------------------------------------------------
// dt: seconds since the last frame; t: seconds since the start
export const moveCows = (cows, dt, t) => {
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
export const moveDeer = (herd, dt, t) => {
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
export const movePeacocks = (peacocks, dt, t) => {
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
