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
// Kept light: one directional light with one shadow map, simple shapes joined into few (merge.js),
// and drawing stops while the header is off screen or the tab is hidden. It is built in small steps
// with a rest between them, so taps and scrolling never wait for it.
//
// This file puts the scene together, lays it out and draws it. Each subject has its own file here.
import { AdditiveBlending, Color, DirectionalLight, DoubleSide, Group, HemisphereLight, InstancedMesh, Mesh, MeshBasicMaterial, MeshLambertMaterial, Object3D, OrthographicCamera, PCFSoftShadowMap, PlaneGeometry, Scene, SphereGeometry, Sprite, SpriteMaterial, SRGBColorSpace, Vector2, WebGLRenderer } from "three";
import { CAM_DIST, CAM_TILT, mat, shadowy, TARGET, VIEW_H, yAt } from "./base";
import { makeBird, makeButterfly, makeCow, makeDeer, makePeacock, moveCows, moveDeer, movePeacocks } from "./animals";
import { createVoyage } from "./boat";
import { createKirtan } from "./kirtan";
import { flowerGeometry, grassGeometry, leafGeometry, makeLeafClump, makeTulsi } from "./meadow";
import { mergeParts } from "./merge";
import { createRiver } from "./river";
import { cloudTexture, glowTexture, makeRange, mistTexture, paintRange, RANGE_W, RANGES, readMood } from "./sky";
import { GHAT_H, makeGhat, makeTemple } from "./temple";
import { MEADOW_TREES, plantTree } from "./trees";
import { createWaterLife } from "./water";

// The temple is big and stands well forward; turned fairly side-on so its tower (flag under the top
// edge) and its ghat steps (above the bottom edge) both fit in the strip
const TEMPLE_SCALE = 0.84;
const TEMPLE_Z = -0.45;
const TEMPLE_TURN = -0.3; // seen from its front-left side, halls and entrance towards the right
const SUN_Z = -17.5; // behind every cloud, so clouds pass in front of the sun

// Let the browser do anything it is waiting to do (a tap, scrolling) before the next step
const rest = () => new Promise((go) => (window.requestIdleCallback ? requestIdleCallback(go, { timeout: 120 }) : setTimeout(go, 16)));

const SMALL = 110_000; // a strip this small (in CSS pixels) can afford to be drawn sharply

// lite: phones and older devices – 30 frames a second, no edge smoothing, smaller shadows drawn less
// often, less grass and fewer leaves. onSlow: called if even that is too much, so the header can show
// the drawn temple instead. width, height, templeAt: the header's size and where the temple stands
// (0–1 across). signal: stops the building. Resolves once the first picture is on the canvas.
export async function createVrindavan(canvas, { width, height, templeAt = 0.06, animate = true, lite = false, onSlow, signal }) {
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: !lite, powerPreference: "low-power" });
  let sharp = true;
  const pixelRatio = () => Math.min(window.devicePixelRatio || 1, sharp && width * height < SMALL ? 2 : lite ? 1 : 1.5);
  renderer.setPixelRatio(pixelRatio());
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.type = PCFSoftShadowMap;
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.debug.checkShaderErrors = false; // these checks make the page wait for the graphics chip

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

  // Rest between steps; stop if the header no longer wants the scene
  const step = async () => {
    await rest();
    if (!signal?.aborted) return;
    dispose();
    throw new DOMException("Not needed any more", "AbortError");
  };
  const dispose = () => {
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
  };
  let frameId = 0;
  await step();

  // Ground and river
  const ground = shadowy(new Mesh(new PlaneGeometry(96, 6), mat("#86b55a")), false, true);
  ground.rotation.x = -Math.PI / 2;
  ground.position.z = -0.2;
  scene.add(ground);
  const river = createRiver(scene);
  const { inRiver, inSand } = river;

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

  await step();

  // Sun in the sky (a sphere and a glow), placed far behind everything
  const sunGroup = new Group();
  const sunBall = new Mesh(new SphereGeometry(0.28, 20, 14), new MeshLambertMaterial({ color: "#fff7d6", emissive: "#fff2c0" }));
  const glow = new Sprite(new SpriteMaterial({ map: glowTexture(), color: "#fde68a", blending: AdditiveBlending, depthWrite: false, transparent: true }));
  glow.scale.setScalar(2);
  sunGroup.add(glow, sunBall);
  scene.add(sunGroup);

  const { temple, waveFlag } = mergeParts(makeTemple(), "temple");
  temple.scale.setScalar(TEMPLE_SCALE);
  scene.add(temple);
  await step();
  const { ghat, landing } = mergeParts(makeGhat(TEMPLE_SCALE), "ghat");
  scene.add(ghat);
  await step();

  const trees = [];
  const birds = [];
  // the meadow's trees, of many kinds and sizes (fewer in lite mode), grown as the width needs them
  const treesFor = () => Math.min(MEADOW_TREES.length, Math.max(7, Math.round((width / height) * (lite ? 0.9 : 1.8))));
  const growTree = () => {
    const slot = trees.length;
    const [kind, size] = MEADOW_TREES[slot];
    const t = plantTree(kind, size, slot);
    scene.add(t.tree);
    trees.push({ ...t, kind, slot });
  };
  while (trees.length < treesFor()) {
    growTree();
    await step();
  }
  // a few small trees on the temple's side of the river, low and to the sides (half in lite mode)
  const grove = [];
  for (let i = 0; i < (lite ? 2 : 4); i++) {
    const t = plantTree(["banana", "kadamba", "banana", "bush"][i], i % 2 ? 0.6 : 0.95, i + 3);
    scene.add(t.tree);
    grove.push({ ...t, slot: 14 + i });
  }
  const tulsis = [];
  for (let i = 0; i < 3; i++) {
    const { t } = mergeParts({ t: makeTulsi() }, "t");
    scene.add(t);
    tulsis.push(t);
  }
  await step();
  // the white cow in front, the brown one behind, on dry land between the river's bends
  const cows = [
    ["#f5efe2", 0.45],
    ["#d9b38c", -0.55],
  ].map(([color, z], i) => {
    const c = mergeParts(makeCow(color), "cow");
    scene.add(c.cow);
    return { ...c, z, x: 0, target: 0, wait: 1 + i * 3, step: 0, walking: 0, yaw: -0.35, min: 0, max: 1, placed: false };
  });
  // spotted deer that graze, then bound off across the meadow, now and then with a big leap; and
  // peacocks that walk and peck, and now and then turn to us and open their fans
  const herd = [false, false, true].slice(0, lite ? 2 : 3).map((fawn, i) => {
    const d = mergeParts(makeDeer(fawn), "deer");
    scene.add(d.deer);
    const z = [-1.2, -1.75, -1.45][i];
    return { ...d, z, x: 0, target: 0, wait: 2 + i * 2.5, step: 0, run: 0, hop: 0.06, stride: 0, yaw: -0.35, min: 0, max: 1, placed: false };
  });
  const peacocks = [0, 1].slice(0, lite ? 1 : 2).map((i) => {
    const p = mergeParts(makePeacock(), "bird");
    p.bird.scale.setScalar(1.35);
    scene.add(p.bird);
    return { ...p, z: 0.76 - i * 0.04, x: 0, target: 0, wait: 1.5 + i * 3, step: 0, walking: 0, open: 0, show: 0, yaw: -0.35, min: 0, max: 1, placed: false };
  });
  await step();
  const water = createWaterLife(scene, river, lite);
  for (let i = 0; i < 5; i++) {
    const b = makeBird();
    scene.add(b.bird);
    birds.push({ ...b, offset: i * 0.37, speed: 0.06 + (i % 3) * 0.015, sy: 0.95 + (i % 3) * 0.18 });
  }
  await step();
  const voyage = createVoyage(scene);
  const kirtan = createKirtan(scene, ghat, landing);
  await step();

  // Leafy plants along the bottom edge
  const clumps = [0, 1, 2, 3, 4, 5].map((i) => {
    const c = makeLeafClump(i);
    if (lite) {
      // joined into one, which sways as a whole
      mergeParts({ clump: c.clump }, "clump");
      c.leaves = [{ leaf: c.clump, tilt: 0, phase: i }];
    }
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
  await step();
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

    const templeEnd = river.lay(ghat.localToWorld(landing.clone()), TEMPLE_TURN, viewW);
    const walk = kirtan.lay(templeEnd, viewW, lite);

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
    const shown = treesFor();
    while (trees.length < shown) growTree(); // a wider window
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
    const meadow = [...river.line(), new Vector2(viewW / 2 + 1, 3), new Vector2(viewW / 2 + 1, -3.5), new Vector2(river.line()[0].x, -3.5)];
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

    voyage.lay(river, viewW);
    water.lay();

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
    water.setNight(night);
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
  let drawn = 0;
  let last = performance.now();
  const start = last;
  const render = () => renderer.render(scene, camera);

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
    } else if (renderer.getPixelRatio() > 1) {
      sharp = false; // first try fewer pixels
      resize(width, height);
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
      moveCows(cows, dt, t);
      moveDeer(herd, dt, t);
      movePeacocks(peacocks, dt, t);
      water.move(dt, t);
      voyage.row(dt, t);
      kirtan.sing(dt, t);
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
    // in lite mode the shadows are drawn again only every third frame
    renderer.shadowMap.needsUpdate = !lite || ++drawn % 3 === 0;
    render();
  };

  const placeStill = () => {
    // without animation: cows, clouds and leaves where they would be at the start
    moveCows(cows, 0, 0);
    moveDeer(herd, 0, 0);
    movePeacocks(peacocks, 0, 0);
    water.move(0, 0);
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
    renderer.shadowMap.needsUpdate = true;
    render();
  };

  // The first picture, also in steps: work out the shapes and the light, get the drawing programs
  // ready without waiting for them, then hand the shapes to the graphics chip a few at a time
  applyMood();
  await step();
  renderer.setSize(width, height, false);
  layout();
  placeView();
  placeStill();
  await step();
  await renderer.compileAsync(scene, camera);
  await step();
  const parts = scene.children.filter((o) => o.visible && !o.isLight);
  parts.forEach((o) => (o.visible = false));
  const TOGETHER = 3;
  for (let i = 0; i < parts.length; i += TOGETHER) {
    const some = parts.slice(i, i + TOGETHER);
    some.forEach((o) => (o.visible = true));
    renderer.shadowMap.needsUpdate = true;
    render();
    some.forEach((o) => (o.visible = false));
    await step();
  }
  parts.forEach((o) => (o.visible = true));
  resize(width, height, templeFrac);
  last = performance.now();
  check.from = last + 3000;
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
      voyage.setJourney(p);
      voyage.row(0, 0);
      renderer.shadowMap.needsUpdate = true;
      if (!animate) render();
    },
    setMood: () => {
      applyMood();
      renderer.shadowMap.needsUpdate = true;
      if (!animate) render();
    },
    dispose,
  };
}
