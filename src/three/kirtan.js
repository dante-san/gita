// Devotees doing sankirtan in the meadow, and one doing aarti at the ghat.
import { BoxGeometry, CanvasTexture, Color, ConeGeometry, CylinderGeometry, Group, Mesh, MeshBasicMaterial, SphereGeometry, Sprite, SpriteMaterial, SRGBColorSpace } from "three";
import { mat, shadowy } from "./base";
import { mergeParts } from "./merge";
import { GHAT_H, GHAT_STEPS, GHAT_TREAD } from "./temple";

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

export function createKirtan(scene, ghat, landing) {
  // Devotees in gerua cloth doing sankirtan in the meadow: they walk slowly as a group, singing
  const SHADES = ["#d9661f", "#c75b12", "#e0803a", "#cf6a1a"];
  const party = ["drum", "arms", "kartal", "arms"].map((kind, i) => {
    const d = mergeParts(makeDevotee(kind, SHADES[i]), "person");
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
  const aarti = mergeParts(makeDevotee("aarti", "#d9661f"), "person");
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

  // they walk across the meadow past the river's bend; fewer singers in lite mode
  const lay = (templeEnd, viewW, lite) => {
    walk.min = templeEnd + 0.6;
    walk.max = Math.max(walk.min + 0.5, Math.min(viewW / 2 - 1, walk.min + 5));
    if (!walk.placed || walk.x < walk.min || walk.x > walk.max) {
      walk.x = walk.min + (walk.max - walk.min) * 0.3;
      walk.placed = true;
    }
    party.forEach(({ person, i }) => (person.visible = i < (lite ? 2 : 4)));
    aarti.person.visible = !lite;
    sing(0, 0);
    return walk;
  };
  return { lay, sing };
}
