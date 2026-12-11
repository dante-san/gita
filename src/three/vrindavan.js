// A small low-poly Vrindavan behind the header: a temple after Puri's Jagannath temple with two
// flags flying, kadamba trees, tulsi and flowers, grazing cows, birds, the Yamuna and Govardhan hill.
// The sun rests behind the temple and leans gently towards the mouse; the shadows follow it.
// Colours come from the verse's mood (CSS variables on <html>).
//
// Kept light: one directional light with one shadow map, simple shapes, at most 1.5× pixels,
// and drawing stops while the header is off screen or the tab is hidden.
import {
  AdditiveBlending,
  BoxGeometry,
  BufferGeometry,
  CanvasTexture,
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
  MeshLambertMaterial,
  MeshStandardMaterial,
  Object3D,
  OctahedronGeometry,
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

const mat = (color, extra = {}) => new MeshStandardMaterial({ color, roughness: 0.85, flatShading: true, ...extra });
const shadowy = (mesh, cast = true, receive = true) => {
  mesh.castShadow = cast;
  mesh.receiveShadow = receive;
  return mesh;
};

// --- Temple, after the Jagannath temple at Puri ---------------------------------------------------
// From the back: the tall curved main tower (deula) with ribbed faces, a big ribbed stone disc,
// the golden pot, the blue Nila Chakra wheel and two flags; then the halls in front, each one
// lower: the stepped-pyramid jagamohana, the nata mandapa and the bhoga mandapa.
function makeTemple() {
  const temple = new Group();
  const white = mat("#f4ede0");
  const shade = mat("#ddd0bb");
  const band = mat("#c9b79c");
  const red = mat("#b3261e");

  // Wall around the temple
  const base = shadowy(new Mesh(new BoxGeometry(2.3, 0.12, 1.5), mat("#c9a27a")));
  base.position.set(0.35, 0.06, 0.05);
  temple.add(base);

  // Main tower
  const tower = new Group();
  const plinth = shadowy(new Mesh(new BoxGeometry(0.9, 0.5, 0.9), white));
  plinth.position.y = 0.37;
  tower.add(plinth);
  const curve = (r0, r1) => {
    const pts = [];
    for (let i = 0; i <= 12; i++) {
      const t = i / 12;
      pts.push(new Vector2(r0 - (r0 - r1) * t * t, 0.62 + t * 1.55));
    }
    return pts;
  };
  // square body, plus a narrower one turned 45° so the middle of each face juts out (the ribs)
  const body = shadowy(new Mesh(new LatheGeometry(curve(0.64, 0.3), 4), white));
  body.rotation.y = Math.PI / 4;
  tower.add(body);
  const ribs = shadowy(new Mesh(new LatheGeometry(curve(0.56, 0.24), 4), shade));
  tower.add(ribs);
  for (let i = 1; i <= 6; i++) {
    const t = i / 7;
    const r = (0.64 - 0.34 * t * t) * 1.42;
    const ring = shadowy(new Mesh(new BoxGeometry(r, 0.03, r), band), false);
    ring.position.y = 0.62 + t * 1.55;
    tower.add(ring);
  }
  const neck = shadowy(new Mesh(new CylinderGeometry(0.2, 0.24, 0.1, 12), shade));
  neck.position.y = 2.22;
  tower.add(neck);
  const amalaka = shadowy(new Mesh(new CylinderGeometry(0.36, 0.36, 0.14, 20), white));
  amalaka.position.y = 2.33;
  tower.add(amalaka);
  const cap = shadowy(new Mesh(new CylinderGeometry(0.12, 0.3, 0.08, 16), shade));
  cap.position.y = 2.44;
  tower.add(cap);
  const pot = shadowy(new Mesh(new SphereGeometry(0.1, 12, 8), mat("#d4a017", { metalness: 0.45, roughness: 0.35 })));
  pot.position.y = 2.56;
  tower.add(pot);
  // Nila Chakra: a blue-grey wheel with eight spokes, facing out
  const chakra = new Group();
  chakra.add(shadowy(new Mesh(new TorusGeometry(0.14, 0.022, 6, 24), mat("#5b7fa6", { metalness: 0.5, roughness: 0.4 }))));
  for (let i = 0; i < 4; i++) {
    const spoke = new Mesh(new BoxGeometry(0.28, 0.014, 0.014), mat("#5b7fa6", { metalness: 0.5 }));
    spoke.rotation.z = (i * Math.PI) / 4;
    chakra.add(spoke);
  }
  chakra.position.y = 2.82;
  tower.add(chakra);
  const pole = shadowy(new Mesh(new CylinderGeometry(0.013, 0.013, 0.62, 6), mat("#6b3a1f")));
  pole.position.y = 3.05;
  tower.add(pole);
  tower.position.set(-0.2, 0, -0.15);
  temple.add(tower);

  // Halls in front, stepping down: stepped pyramid roofs topped with a small bell shape and pot
  const hall = (x, size, wallH, tiers) => {
    const g = new Group();
    const wall = shadowy(new Mesh(new BoxGeometry(size, wallH, size * 0.9), white));
    wall.position.y = 0.12 + wallH / 2;
    g.add(wall);
    const door = new Mesh(new BoxGeometry(size * 0.22, wallH * 0.6, 0.02), red);
    door.position.set(0, 0.12 + wallH * 0.3, (size * 0.9) / 2 + 0.005);
    g.add(door);
    let y = 0.12 + wallH;
    for (let i = 0; i < tiers; i++) {
      const w = size * (1.08 - i * (0.7 / tiers));
      const tier = shadowy(new Mesh(new BoxGeometry(w, 0.07, w * 0.9), i % 2 ? shade : white));
      tier.position.y = y + 0.035;
      g.add(tier);
      y += 0.075;
    }
    const bell = shadowy(new Mesh(new SphereGeometry(size * 0.2, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), white));
    bell.position.y = y;
    g.add(bell);
    const top = shadowy(new Mesh(new SphereGeometry(0.045, 8, 6), mat("#d4a017", { metalness: 0.4 })));
    top.position.y = y + size * 0.2 + 0.03;
    g.add(top);
    g.position.set(x, 0, 0.25);
    return g;
  };
  temple.add(hall(0.55, 0.78, 0.42, 6)); // jagamohana
  temple.add(hall(1.15, 0.5, 0.3, 4)); // nata mandapa
  temple.add(hall(1.55, 0.38, 0.24, 3)); // bhoga mandapa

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
    mesh.position.set(POLE_X, 0, -0.15 + z);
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

// --- Cows ---------------------------------------------------------------------------------------
function makeCow(color) {
  const cow = new Group();
  const hide = mat(color);
  const body = shadowy(new Mesh(new BoxGeometry(0.46, 0.22, 0.2), hide));
  body.position.y = 0.27;
  cow.add(body);
  const hump = shadowy(new Mesh(new BoxGeometry(0.1, 0.07, 0.12), hide));
  hump.position.set(0.15, 0.4, 0);
  cow.add(hump);
  for (const [x, z] of [
    [0.17, 0.07],
    [0.17, -0.07],
    [-0.17, 0.07],
    [-0.17, -0.07],
  ]) {
    const leg = shadowy(new Mesh(new CylinderGeometry(0.025, 0.022, 0.18, 5), hide));
    leg.position.set(x, 0.09, z);
    cow.add(leg);
  }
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
  cow.add(head);
  const tail = new Mesh(new CylinderGeometry(0.008, 0.008, 0.2, 4), hide);
  tail.position.set(-0.24, 0.24, 0);
  tail.rotation.z = 0.35;
  cow.add(tail);
  return { cow, head, tail };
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
    sun: v("--sun-mid", "#fde68a"),
    night: Number(v("--stars", "0")) > 0.5,
  };
};

export function createVrindavan(canvas, { animate = true, templeAt = 0.06 } = {}) {
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "low-power" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFSoftShadowMap;
  renderer.outputColorSpace = SRGBColorSpace;

  const scene = new Scene();
  const camera = new OrthographicCamera(-1, 1, 1, -1, 0.1, 100);
  camera.position.set(0, 6, 20);
  camera.lookAt(TARGET);

  // Light: soft sky light plus the sun, which casts the shadows
  const hemi = new HemisphereLight("#fff1d6", "#5b7f3a", 1.4);
  scene.add(hemi);
  const sunLight = new DirectionalLight("#fff4d6", 2.4);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(1024, 1024);
  sunLight.shadow.bias = -0.0008;
  sunLight.shadow.normalBias = 0.02;
  scene.add(sunLight, sunLight.target);

  // Ground, river and Govardhan hill
  const ground = shadowy(new Mesh(new PlaneGeometry(80, 6), mat("#86b55a")), false, true);
  ground.rotation.x = -Math.PI / 2;
  ground.position.z = -0.2;
  scene.add(ground);
  const river = new Mesh(new PlaneGeometry(80, 0.7), mat("#5aa7c8", { roughness: 0.25, metalness: 0.15, flatShading: false }));
  river.rotation.x = -Math.PI / 2;
  river.position.set(0, 0.01, -2.4);
  river.receiveShadow = true;
  scene.add(river);
  const hill = shadowy(new Mesh(new IcosahedronGeometry(2.2, 1), mat("#6f9a64")), false, true);
  hill.scale.set(2.4, 0.55, 0.8);
  scene.add(hill);

  // Sun in the sky (a sphere and a glow), placed far behind everything
  const sunGroup = new Group();
  const sunBall = new Mesh(new SphereGeometry(0.28, 20, 14), new MeshLambertMaterial({ color: "#fff7d6", emissive: "#fff2c0" }));
  const glow = new Sprite(new SpriteMaterial({ map: glowTexture(), color: "#fde68a", blending: AdditiveBlending, depthWrite: false, transparent: true }));
  glow.scale.setScalar(2);
  sunGroup.add(glow, sunBall);
  scene.add(sunGroup);

  const { temple, waveFlag } = makeTemple();
  scene.add(temple);

  const trees = [];
  const tulsis = [];
  const cows = [];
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
  ["#f5efe2", "#d9b38c"].forEach((c) => {
    const cw = makeCow(c);
    scene.add(cw.cow);
    cows.push(cw);
  });
  for (let i = 0; i < 5; i++) {
    const b = makeBird();
    scene.add(b.bird);
    birds.push({ ...b, offset: i * 0.37, speed: 0.06 + (i % 3) * 0.015, height: 2.2 + (i % 3) * 0.25 });
  }

  // Flowers scattered in the grass (one shape drawn many times)
  const FLOWERS = 90;
  const flowers = new InstancedMesh(new OctahedronGeometry(0.035, 0), mat("#ffffff"), FLOWERS);
  scene.add(flowers);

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
    temple.position.set(templeX, 0, 0);
    temple.scale.setScalar(0.9);
    hill.position.set(xAt(0.78), -0.35, -5);

    // trees: a row behind, with gaps, plus a few in front at the sides
    // fewer trees on narrow screens so the strip doesn't look crowded
    const shown = Math.min(trees.length, Math.max(4, Math.round(aspect * 1.15)));
    trees.forEach(({ tree, slot }) => {
      tree.visible = slot < shown;
      const f = 0.2 + (slot / Math.max(1, shown - 1)) * 0.78 + ((slot * 13) % 7) / 140;
      const front = slot % 4 === 1;
      tree.position.set(xAt(f), 0, front ? 0.6 : -1.3 - (slot % 3) * 0.35);
      tree.rotation.y = slot;
    });
    tulsis.forEach((t, i) => t.position.set(xAt(templeFrac) + 2.0 + i * 0.32, 0, 0.95));
    cows[0].cow.position.set(xAt(0.42), 0, 0.5);
    cows[0].cow.rotation.y = 0.3;
    cows[1].cow.position.set(xAt(0.6), 0, -0.4);
    cows[1].cow.rotation.y = Math.PI - 0.5;

    const dummy = new Object3D();
    const colors = ["#f9a8d4", "#fde047", "#ffffff", "#fb923c"];
    for (let i = 0; i < FLOWERS; i++) {
      const f = (i * 0.6180339) % 1;
      dummy.position.set(xAt(f), 0.03, 1.4 - ((i * 7) % 11) / 4);
      dummy.updateMatrix();
      flowers.setMatrixAt(i, dummy.matrix);
      flowers.setColorAt(i, new Color(colors[i % colors.length]));
    }
    flowers.instanceMatrix.needsUpdate = true;
    if (flowers.instanceColor) flowers.instanceColor.needsUpdate = true;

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

  // The sun rests just behind and above the temple. The mouse only nudges it a little
  // (sunNow is -0.5…0.5 each way, from the middle of the screen), and it eases there slowly,
  // so the shadows drift gently instead of swinging around.
  const sunWanted = { x: 0, y: 0 };
  const sunNow = { x: 0, y: 0 };
  const placeSun = () => {
    const x = templeX + 1.1 + sunNow.x * 0.8;
    const y = 1.42 + sunNow.y * 0.18;
    sunGroup.position.set(x, y, -6);
    // Light from the upper right and in front; it turns only a few degrees as the sun moves
    sunLight.position.set(4 + sunNow.x * 1.6, 9 + sunNow.y * 0.8, 7);
    sunLight.target.position.set(0, 0, 0);
  };

  const applyMood = () => {
    const m = readMood();
    hemi.color.set(m.sky);
    sunBall.material.emissive.set(m.night ? "#e0e7ff" : "#fff2c0");
    glow.material.color.set(m.night ? "#c7d2fe" : m.sun);
    sunLight.color.set(m.night ? "#c7d2fe" : "#fff1d0");
    sunLight.intensity = m.night ? 0.9 : 2.4;
    hemi.intensity = m.night ? 0.7 : 1.4;
    sunBall.scale.setScalar(m.night ? 0.75 : 1);
  };

  let visible = true;
  let frameId = 0;
  const start = performance.now();
  const render = () => renderer.render(scene, camera);

  const frame = (now) => {
    frameId = requestAnimationFrame(frame);
    if (!visible || document.hidden) return;
    const t = (now - start) / 1000;
    sunNow.x += (sunWanted.x - sunNow.x) * 0.02;
    sunNow.y += (sunWanted.y - sunNow.y) * 0.02;
    placeSun();
    if (animate) {
      waveFlag(t);
      trees.forEach(({ crown, slot }) => (crown.rotation.z = Math.sin(t * 0.8 + slot) * 0.03));
      cows.forEach(({ head, tail }, i) => {
        head.rotation.z = -0.5 - Math.max(0, Math.sin(t * 0.6 + i * 2)) * 0.5; // grazing
        tail.rotation.x = Math.sin(t * 2 + i) * 0.4;
      });
      birds.forEach((b) => {
        const p = ((t * b.speed + b.offset) % 1.2) - 0.1;
        b.bird.position.set(-viewW / 2 + p * viewW, b.height + Math.sin(t * 1.3 + b.offset * 9) * 0.12, -3);
        const flap = Math.sin(t * 9 + b.offset * 20) * 0.7;
        b.left.rotation.x = flap;
        b.right.rotation.x = -flap;
      });
    }
    render();
  };

  const resize = (w, h) => {
    width = Math.max(1, w);
    height = Math.max(1, h);
    renderer.setSize(width, height, false);
    layout();
    placeSun();
    render();
  };

  applyMood();
  if (animate) frameId = requestAnimationFrame(frame);

  return {
    resize,
    setVisible: (v) => (visible = v),
    setTempleAt: (f) => {
      templeFrac = f;
      layout();
      render();
    },
    setSun: (x, y) => {
      // x, y are 0–1 across the screen; keep only a small share of the movement
      sunWanted.x = Math.min(0.5, Math.max(-0.5, x - 0.5));
      sunWanted.y = Math.min(0.5, Math.max(-0.5, y - 0.5));
      if (!animate) {
        sunNow.x = sunWanted.x;
        sunNow.y = sunWanted.y;
        placeSun();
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
